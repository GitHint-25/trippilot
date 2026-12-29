"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { dateRange, formatShort } from "@/lib/dates";
import { fieldsOf, isEntity, parseEntity, type Errors, type ItemName, type Values } from "@/lib/entities";
import { t } from "@/lib/i18n";
import { parseMoney } from "@/lib/money";
import { insertIndex, sortByTime } from "@/lib/order";
import { parseTripFile } from "@/lib/trip-file";
import { db } from "./db";
import { geocode } from "./geocode";
import { createTripFromFile } from "./import";

export type ActionResult = { ok: true; message?: string } | { ok: false; message: string; errors?: Errors };

const OK: ActionResult = { ok: true };
const fail = (message: string, errors?: Errors): ActionResult => ({ ok: false, message, errors });
const isId = (v: unknown): v is string => typeof v === "string" && v.length > 0 && v.length <= 64;

/** Exécute une action et transforme toute panne en message compréhensible. */
async function guard(tripId: string, run: () => Promise<ActionResult>): Promise<ActionResult> {
  try {
    const result = await run();
    if (result.ok) {
      revalidatePath(`/trips/${tripId}`, "layout");
      revalidatePath("/");
    }
    return result;
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error) {
      if (error.code === "P2025" || error.code === "P2003") return fail(t.common.notFound);
      if (error.code === "P2002") return fail(t.common.fixErrors, { name: t.errors.duplicateName });
    }
    console.error(error);
    return fail(t.common.unexpected);
  }
}

type Table = {
  findFirst(args: object): Promise<Values | null>;
  findMany(args: object): Promise<Values[]>;
  create(args: object): Promise<unknown>;
  updateMany(args: object): Promise<{ count: number }>;
  deleteMany(args: object): Promise<{ count: number }>;
};

/**
 * Table Prisma d'un type d'élément. Le typage est volontairement élargi : les
 * données viennent de parseEntity, qui garantit les champs et leurs formats.
 */
function table(entity: ItemName): Table {
  const c = db();
  const tables = {
    participant: c.participant,
    activity: c.activity,
    todo: c.todoItem,
    expense: c.expense,
    shopping: c.shoppingItem,
    flight: c.flight,
    accommodation: c.accommodation,
    restaurant: c.restaurant,
    attraction: c.attraction,
    transport: c.transportSegment,
  };
  return tables[entity] as unknown as Table;
}

const fromForm = (form: FormData) => (field: { name: string }) => {
  const value = form.get(field.name);
  return typeof value === "string" ? value : "";
};

// ---------------------------------------------------------------- Voyages

export async function saveTrip(tripId: string | null, form: FormData): Promise<ActionResult> {
  if (tripId !== null && !isId(tripId)) return fail(t.common.notFound);
  const { data, errors } = parseEntity("trip", fromForm(form));
  if (errors) return fail(t.common.fixErrors, errors);
  const values = data as never as {
    title: string; destinations: string; startDate: string; endDate: string;
    budgetCents: number; currency: string; notes: string | null; coverUrl: string | null;
  };
  const dates = dateRange(values.startDate, values.endDate);

  let newId = "";
  const result = await guard(tripId ?? "", async () => {
    if (!tripId) {
      const trip = await db().trip.create({ data: { ...values, days: { create: dates.map((date) => ({ date })) } } });
      newId = trip.id;
      return OK;
    }
    return db().$transaction(async (tx) => {
      const days = await tx.itineraryDay.findMany({
        where: { tripId },
        select: { id: true, date: true, _count: { select: { activities: true } } },
        orderBy: { date: "asc" },
      });
      const removed = days.filter((d) => !dates.includes(d.date));
      const blocking = removed.filter((d) => d._count.activities > 0);
      if (blocking.length) {
        const message = t.errors.daysNotEmpty(blocking.map((d) => formatShort(d.date)).join(", "));
        return fail(message, { endDate: message });
      }
      await tx.trip.update({ where: { id: tripId }, data: values });
      await tx.itineraryDay.deleteMany({ where: { id: { in: removed.map((d) => d.id) } } });
      const known = new Set(days.map((d) => d.date));
      const added = dates.filter((date) => !known.has(date));
      if (added.length) await tx.itineraryDay.createMany({ data: added.map((date) => ({ tripId, date })) });
      return OK;
    });
  });
  if (newId) redirect(`/trips/${newId}`);
  return result;
}

export async function deleteTrip(tripId: string): Promise<ActionResult> {
  if (!isId(tripId)) return fail(t.common.notFound);
  const result = await guard(tripId, async () => {
    await db().trip.delete({ where: { id: tripId } });
    return OK;
  });
  if (result.ok) redirect("/");
  return result;
}

export async function importTrip(text: string): Promise<ActionResult> {
  if (typeof text !== "string" || text.length > 900_000) return fail(t.trips.importTooBig);
  const parsed = parseTripFile(text);
  if (!parsed.ok) return fail(`${t.trips.importInvalid} ${parsed.reason}`);
  let id = "";
  const result = await guard("", async () => {
    id = await createTripFromFile(parsed.file);
    return OK;
  });
  if (id) redirect(`/trips/${id}`);
  return result;
}

// --------------------------------------------------------------- Éléments

/** Vérifie que les éléments liés appartiennent bien au même voyage. */
async function checkLinks(tripId: string, data: Values): Promise<Errors> {
  const errors: Errors = {};
  for (const key of ["assigneeId", "paidById"]) {
    if (data[key] && !(await db().participant.findFirst({ where: { id: String(data[key]), tripId } })))
      errors[key] = t.errors.choice;
  }
  if (data.dayId && !(await db().itineraryDay.findFirst({ where: { id: String(data.dayId), tripId } })))
    errors.dayId = t.errors.choice;
  return errors;
}

/** Écrit l'ordre des activités d'une journée. */
async function writeOrder(dayId: string, ids: string[]) {
  await db().$transaction(ids.map((id, position) => db().activity.update({ where: { id }, data: { dayId, position } })));
}

const dayActivities = (dayId: string) =>
  db().activity.findMany({
    where: { dayId },
    orderBy: { position: "asc" },
    select: { id: true, startTime: true },
  });

export async function saveItem(
  entity: ItemName, tripId: string, id: string | null, form: FormData,
): Promise<ActionResult> {
  if (!isEntity(entity) || (entity as string) === "trip" || !isId(tripId) || (id !== null && !isId(id)))
    return fail(t.common.notFound);
  const { data, errors } = parseEntity(entity, fromForm(form));
  if (errors) return fail(t.common.fixErrors, errors);

  return guard(tripId, async () => {
    const linkErrors = await checkLinks(tripId, data);
    if (Object.keys(linkErrors).length) return fail(t.common.fixErrors, linkErrors);

    if (entity === "expense") {
      const trip = await db().trip.findUniqueOrThrow({ where: { id: tripId }, select: { currency: true } });
      if (data.currency === trip.currency) data.exchangeRate = 1;
      else if (!data.exchangeRate) return fail(t.common.fixErrors, { exchangeRate: t.budget.rateNeeded });
    }

    const previous = id ? await table(entity).findFirst({ where: { id, tripId } }) : null;
    if (id && !previous) return fail(t.common.notFound);

    if (entity === "participant") {
      // Contrôle explicite : le code d'erreur d'un doublon varie entre SQLite et une base hébergée.
      const twin = await db().participant.findFirst({ where: { tripId, name: String(data.name), NOT: { id: id ?? "" } } });
      if (twin) return fail(t.common.fixErrors, { name: t.errors.duplicateName });
    }

    if ("lat" in data) {
      // Adresse modifiée sans toucher aux coordonnées : les anciennes sont périmées.
      const stale =
        previous !== null && previous.address !== data.address &&
        previous.lat === data.lat && previous.lon === data.lon;
      if (stale) data.lat = data.lon = null;
      if (data.lat === null && data.address) Object.assign(data, await geocode(String(data.address)));
    }

    if (entity === "activity") {
      const dayId = String(data.dayId);
      const mustPlace = !previous || previous.dayId !== dayId || previous.startTime !== data.startTime;
      if (mustPlace) {
        const others = (await dayActivities(dayId)).filter((a) => a.id !== id);
        const at = insertIndex(others, data.startTime as string | null);
        let activityId = id;
        if (activityId) await table(entity).updateMany({ where: { id, tripId }, data });
        else activityId = (await db().activity.create({ data: { ...data, tripId, position: at } as never })).id;
        await writeOrder(dayId, others.map((a) => a.id).toSpliced(at, 0, activityId));
        return OK;
      }
    }

    if (id) await table(entity).updateMany({ where: { id, tripId }, data });
    else await table(entity).create({ data: { ...data, tripId } });
    return OK;
  });
}

export async function deleteItem(entity: ItemName, tripId: string, id: string): Promise<ActionResult> {
  if (!isEntity(entity) || (entity as string) === "trip" || !isId(tripId) || !isId(id)) return fail(t.common.notFound);
  return guard(tripId, async () => {
    const { count } = await table(entity).deleteMany({ where: { id, tripId } });
    return count ? OK : fail(t.common.notFound);
  });
}

/** Champs modifiables directement depuis une liste, sans ouvrir le formulaire. */
const QUICK_FIELDS: Partial<Record<ItemName, string>> = {
  todo: "status",
  activity: "status",
  shopping: "done",
  attraction: "done",
  restaurant: "favorite",
};

export async function quickUpdate(
  entity: ItemName, tripId: string, id: string, value: string | boolean,
): Promise<ActionResult> {
  const name = isEntity(entity) && Object.hasOwn(QUICK_FIELDS, entity) ? QUICK_FIELDS[entity] : undefined;
  if (!name || !isId(tripId) || !isId(id)) return fail(t.common.notFound);
  const field = fieldsOf(entity).find((x) => x.name === name)!;
  const valid =
    field.type === "checkbox" ? typeof value === "boolean" : typeof value === "string" && Object.hasOwn(field.options!, value);
  if (!valid) return fail(t.errors.choice);
  return guard(tripId, async () => {
    const { count } = await table(entity).updateMany({ where: { id, tripId }, data: { [name]: value } });
    return count ? OK : fail(t.common.notFound);
  });
}

// ------------------------------------------------------------- Itinéraire

/** Place une activité dans un jour, à la position demandée. */
export async function moveActivity(tripId: string, id: string, dayId: string, index: number): Promise<ActionResult> {
  if (!isId(tripId) || !isId(id) || !isId(dayId) || !Number.isInteger(index)) return fail(t.common.notFound);
  return guard(tripId, async () => {
    const [activity, day] = await Promise.all([
      db().activity.findFirst({ where: { id, tripId } }),
      db().itineraryDay.findFirst({ where: { id: dayId, tripId } }),
    ]);
    if (!activity || !day) return fail(t.common.notFound);
    const ids = (await dayActivities(dayId)).map((a) => a.id).filter((x) => x !== id);
    await writeOrder(dayId, ids.toSpliced(Math.max(0, index), 0, id));
    return OK;
  });
}

export async function sortDay(tripId: string, dayId: string): Promise<ActionResult> {
  if (!isId(tripId) || !isId(dayId)) return fail(t.common.notFound);
  return guard(tripId, async () => {
    if (!(await db().itineraryDay.findFirst({ where: { id: dayId, tripId } }))) return fail(t.common.notFound);
    await writeOrder(dayId, sortByTime(await dayActivities(dayId)).map((a) => a.id));
    return OK;
  });
}

// ----------------------------------------------------------------- Budget

export async function saveCategoryBudgets(tripId: string, form: FormData): Promise<ActionResult> {
  if (!isId(tripId)) return fail(t.common.notFound);
  const errors: Errors = {};
  const amounts: [string, number][] = [];
  for (const category of Object.keys(t.enums.ExpenseCategory)) {
    const raw = String(form.get(category) ?? "").trim();
    const cents = raw ? parseMoney(raw) : 0;
    if (cents === null) errors[category] = t.errors.money;
    else amounts.push([category, cents]);
  }
  if (Object.keys(errors).length) return fail(t.common.fixErrors, errors);
  return guard(tripId, async () => {
    await db().$transaction([
      db().categoryBudget.deleteMany({ where: { tripId } }),
      db().categoryBudget.createMany({
        data: amounts.filter(([, c]) => c > 0).map(([category, amountCents]) => ({ tripId, category, amountCents }) as never),
      }),
    ]);
    return OK;
  });
}

// ------------------------------------------------------------------ Carte

const PLACES: ItemName[] = ["activity", "accommodation", "restaurant", "attraction"];

/** Cherche la position des lieux qui n'en ont pas (8 secondes par appel ; les adresses déjà connues sont instantanées). */
export async function locateMissing(tripId: string): Promise<ActionResult> {
  if (!isId(tripId)) return fail(t.common.notFound);
  return guard(tripId, async () => {
    let found = 0;
    let missed = 0;
    const started = Date.now();
    for (const entity of PLACES) {
      const items = await table(entity).findMany({ where: { tripId, lat: null, address: { not: null } } });
      for (const item of items) {
        if (Date.now() - started > 8000) break;
        const point = await geocode(String(item.address));
        if (point) {
          await table(entity).updateMany({ where: { id: item.id, tripId }, data: point });
          found++;
        } else missed++;
      }
    }
    return { ok: true, message: t.map.located(found, missed) };
  });
}

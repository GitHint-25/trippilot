import "server-only";
import { dateRange } from "@/lib/dates";
import { fieldsOf, type Values } from "@/lib/entities";
import { FILE_ENTITIES, linkFields, type TripFile } from "@/lib/trip-file";
import { db } from "./db";

/** Crée un voyage complet à partir d'un fichier déjà validé. Tout passe, ou rien n'est créé. */
export function createTripFromFile(file: TripFile): Promise<string> {
  return db().$transaction(
    async (tx) => {
      const { trip } = file;
      const { id: tripId } = await tx.trip.create({
        data: {
          ...(trip as object),
          days: { create: dateRange(String(trip.startDate), String(trip.endDate)).map((date) => ({ date })) },
          participants: { create: file.participants.map((name) => ({ name })) },
          categoryBudgets: {
            create: Object.entries(file.categoryBudgets).map(([category, amountCents]) => ({ category, amountCents })),
          },
        } as never,
      });
      const days = new Map((await tx.itineraryDay.findMany({ where: { tripId } })).map((d) => [d.date, d.id]));
      const people = new Map((await tx.participant.findMany({ where: { tripId } })).map((p) => [p.name, p.id]));

      const tables = {
        activity: tx.activity, todo: tx.todoItem, expense: tx.expense, shopping: tx.shoppingItem,
        flight: tx.flight, accommodation: tx.accommodation, restaurant: tx.restaurant,
        attraction: tx.attraction, transport: tx.transportSegment,
      };
      for (const entity of FILE_ENTITIES) {
        const data = file.items[entity].map((row, position) => {
          const values: Values = { ...row };
          for (const link of linkFields(entity)) {
            const ids = link.type === "day" ? days : people;
            values[link.name] = values[link.name] === null ? null : ids.get(String(values[link.name]))!;
          }
          if (entity === "expense") values.exchangeRate ??= 1;
          // L'ordre du fichier devient l'ordre dans la journée.
          return { ...values, tripId, ...(entity === "activity" ? { position } : {}) };
        });
        if (data.length) await (tables[entity] as unknown as { createMany(a: object): Promise<unknown> }).createMany({ data });
      }
      return tripId;
    },
    { timeout: 20_000 },
  );
}

/** Voyage complet au format d'échange, ou null s'il n'existe pas. */
export async function exportTrip(tripId: string) {
  const trip = await db().trip.findUnique({
    where: { id: tripId },
    include: {
      participants: { orderBy: { name: "asc" } },
      days: true,
      categoryBudgets: true,
      activities: { orderBy: [{ day: { date: "asc" } }, { position: "asc" }] },
      todos: { orderBy: { createdAt: "asc" } },
      expenses: { orderBy: { date: "asc" } },
      shoppingItems: { orderBy: { createdAt: "asc" } },
      flights: true, accommodations: true, restaurants: true, attractions: true, transports: true,
    },
  });
  if (!trip) return null;
  const labels = new Map([
    ...trip.days.map((d) => [d.id, d.date] as const),
    ...trip.participants.map((p) => [p.id, p.name] as const),
  ]);
  const rows = {
    activity: trip.activities, todo: trip.todos, expense: trip.expenses, shopping: trip.shoppingItems,
    flight: trip.flights, accommodation: trip.accommodations, restaurant: trip.restaurants,
    attraction: trip.attractions, transport: trip.transports,
  };
  const pick = (entity: Parameters<typeof fieldsOf>[0], row: object) =>
    Object.fromEntries(
      fieldsOf(entity).map((f) => {
        const value = (row as Values)[f.name];
        return [f.name, f.type === "day" || f.type === "participant" ? (labels.get(String(value)) ?? null) : value];
      }),
    );
  return {
    format: "trippilot",
    version: 1,
    trip: pick("trip", trip),
    participants: trip.participants.map((p) => p.name),
    categoryBudgets: Object.fromEntries(trip.categoryBudgets.map((b) => [b.category, b.amountCents])),
    ...Object.fromEntries(FILE_ENTITIES.map((entity) => [entity, rows[entity].map((row) => pick(entity, row))])),
  };
}

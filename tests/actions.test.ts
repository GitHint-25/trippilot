import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createClient } from "@libsql/client";
import { afterAll, beforeAll, expect, it, vi } from "vitest";

// Les vraies actions, sur une vraie base SQLite temporaire. Seuls Next.js et le réseau sont simulés.
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => { throw new Error(`REDIRECT ${url}`); },
  notFound: () => { throw new Error("NOT_FOUND"); },
}));
const fetchMock = vi.fn();
vi.stubGlobal("fetch", fetchMock);

const folder = mkdtempSync(join(tmpdir(), "trippilot-"));
process.env.DATABASE_URL = `file:${join(folder, "test.db").replaceAll("\\", "/")}`;

const { db } = await import("@/server/db");
const actions = await import("@/server/actions");
const { exportTrip } = await import("@/server/import");

const form = (values: Record<string, string>) => {
  const data = new FormData();
  for (const [k, v] of Object.entries(values)) data.set(k, v);
  return data;
};
const tripValues = { title: "Test", destinations: "Lyon", startDate: "2027-05-01", endDate: "2027-05-03", budgetCents: "500", currency: "EUR" };
const created = async (run: Promise<unknown>) => {
  const error = await run.then(() => null, (e: Error) => e);
  expect(error?.message).toMatch(/^REDIRECT \/trips\//);
  return error!.message.split("/trips/")[1];
};
const activity = (dayId: string, title: string, startTime = "") =>
  form({ title, dayId, startTime, type: "VISIT", status: "PLANNED" });
const titles = async (dayId: string) =>
  (await db().activity.findMany({ where: { dayId }, orderBy: { position: "asc" } })).map((a) => a.title);

let tripId = "";
let days: { id: string }[] = [];

beforeAll(async () => {
  const client = createClient({ url: process.env.DATABASE_URL! });
  for (const d of readdirSync("prisma/migrations", { withFileTypes: true }).filter((x) => x.isDirectory()))
    await client.executeMultiple(readFileSync(`prisma/migrations/${d.name}/migration.sql`, "utf8"));
  client.close();
  tripId = await created(actions.saveTrip(null, form(tripValues)));
  days = await db().itineraryDay.findMany({ where: { tripId }, orderBy: { date: "asc" } });
});
afterAll(async () => {
  await db().$disconnect();
  try { rmSync(folder, { recursive: true, force: true }); } catch { /* Windows peut garder le fichier ouvert */ }
});

it("crée une journée par date", () => expect(days).toHaveLength(3));

it("range les activités par heure, puis les déplace", async () => {
  const [d1, d2] = days;
  await actions.saveItem("activity", tripId, null, activity(d1.id, "midi", "12:00"));
  await actions.saveItem("activity", tripId, null, activity(d1.id, "matin", "09:00"));
  await actions.saveItem("activity", tripId, null, activity(d1.id, "libre"));
  expect(await titles(d1.id)).toEqual(["matin", "midi", "libre"]);

  const midi = await db().activity.findFirstOrThrow({ where: { title: "midi" } });
  await actions.moveActivity(tripId, midi.id, d1.id, 0);
  expect(await titles(d1.id)).toEqual(["midi", "matin", "libre"]);
  await actions.sortDay(tripId, d1.id);
  expect((await titles(d1.id))[0]).toBe("matin");
  await actions.moveActivity(tripId, midi.id, d2.id, 0);
  expect(await titles(d2.id)).toEqual(["midi"]);
});

it("refuse de raccourcir le voyage si des activités seraient perdues", async () => {
  await actions.saveItem("activity", tripId, null, activity(days[2].id, "dernier jour"));
  const refused = await actions.saveTrip(tripId, form({ ...tripValues, endDate: "2027-05-02" }));
  expect(refused).toMatchObject({ ok: false, errors: { endDate: expect.any(String) } });
  expect(await db().activity.count({ where: { tripId } })).toBe(4);
  expect(await actions.saveTrip(tripId, form({ ...tripValues, endDate: "2027-05-05" }))).toEqual({ ok: true });
  expect(await db().itineraryDay.count({ where: { tripId } })).toBe(5);
});

it("exige un taux de change pour une autre devise", async () => {
  const expense = { amountCents: "1000", currency: "JPY", date: "2027-05-01", category: "FOOD" };
  expect(await actions.saveItem("expense", tripId, null, form(expense))).toMatchObject({ errors: { exchangeRate: expect.any(String) } });
  expect(await actions.saveItem("expense", tripId, null, form({ ...expense, exchangeRate: "0,0061" }))).toEqual({ ok: true });
});

it("refuse les liens et modifications vers un autre voyage", async () => {
  const other = await created(actions.saveTrip(null, form(tripValues)));
  expect((await actions.saveItem("activity", other, null, activity(days[0].id, "intrus"))).ok).toBe(false);
  const item = await db().activity.findFirstOrThrow({ where: { tripId } });
  expect((await actions.deleteItem("activity", other, item.id)).ok).toBe(false);
  expect((await actions.quickUpdate("activity", other, item.id, "DONE")).ok).toBe(false);
  expect((await actions.quickUpdate("activity", tripId, item.id, "N'IMPORTE")).ok).toBe(false);
});

it("signale un participant en double", async () => {
  await actions.saveItem("participant", tripId, null, form({ name: "Léa" }));
  expect(await actions.saveItem("participant", tripId, null, form({ name: "Léa" }))).toMatchObject({ ok: false, errors: { name: expect.any(String) } });
});

it("géocode une adresse une seule fois, et de nouveau si elle change", async () => {
  fetchMock.mockImplementation(async (url: URL) => Response.json([{ lat: url.search.includes("paris") ? "48.85" : "45.76", lon: "2.35" }]));
  await actions.saveItem("attraction", tripId, null, form({ name: "A", address: "Paris" }));
  await actions.saveItem("attraction", tripId, null, form({ name: "B", address: " paris " }));
  expect(fetchMock).toHaveBeenCalledTimes(1);
  const a = await db().attraction.findFirstOrThrow({ where: { name: "A" } });
  expect(a.lat).toBe(48.85);
  await actions.saveItem("attraction", tripId, a.id, form({ name: "A", address: "Lyon", lat: "48.85", lon: "2.35" }));
  expect((await db().attraction.findUniqueOrThrow({ where: { id: a.id } })).lat).toBe(45.76);
});

it("enregistre quand même si le géocodage est en panne", async () => {
  fetchMock.mockRejectedValue(new Error("hors ligne"));
  expect(await actions.saveItem("attraction", tripId, null, form({ name: "C", address: "Nantes" }))).toEqual({ ok: true });
});

it("réimporte à l'identique un voyage exporté", async () => {
  await actions.saveItem("todo", tripId, null, form({
    title: "Valise", stage: "BEFORE", status: "TODO",
    assigneeId: (await db().participant.findFirstOrThrow({ where: { tripId } })).id,
  }));
  const file = await exportTrip(tripId);
  const copy = await created(actions.importTrip(JSON.stringify(file)));
  expect(copy).not.toBe(tripId);
  expect(await exportTrip(copy)).toEqual(file);
});

it("supprime un voyage avec tout son contenu", async () => {
  await expect(actions.deleteTrip(tripId)).rejects.toThrow("REDIRECT /");
  expect(await db().activity.count({ where: { tripId } })).toBe(0);
  expect(await db().expense.count({ where: { tripId } })).toBe(0);
});

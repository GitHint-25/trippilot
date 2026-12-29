import { describe, expect, it } from "vitest";
import { buildAgenda, isPast } from "@/lib/agenda";
import { summarize } from "@/lib/budget";
import { toCsv } from "@/lib/csv";
import { addDays, dateRange, isDate, isDateTime, tripLength } from "@/lib/dates";
import { parseEntity } from "@/lib/entities";
import { setupProblem } from "@/lib/hosting";
import { moneyInput, parseMoney } from "@/lib/money";
import { insertIndex, isChronological, sortByTime } from "@/lib/order";
import { parseTripFile } from "@/lib/trip-file";

describe("dates", () => {
  it("compte le premier et le dernier jour, même au changement d'heure", () => {
    expect(tripLength("2027-03-27", "2027-03-29")).toBe(3);
    expect(dateRange("2027-12-31", "2028-01-01")).toEqual(["2027-12-31", "2028-01-01"]);
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
  });
  it("refuse les dates impossibles", () => {
    expect(isDate("2027-02-30")).toBe(false);
    expect(isDateTime("2027-02-20T25:00")).toBe(false);
    expect(isDateTime("2027-02-20T09:05")).toBe(true);
  });
});

describe("montants", () => {
  it("lit les saisies françaises", () => {
    expect(parseMoney("1 234,50")).toBe(123450);
    expect(parseMoney("19.99")).toBe(1999);
    for (const bad of ["-5", "abc", "1,234", "", "1e3"]) expect(parseMoney(bad)).toBeNull();
    expect(parseMoney(moneyInput(123456))).toBe(123456);
  });
  it("additionne après conversion dans la devise du voyage", () => {
    const s = summarize(10000, [
      { amountCents: 5000, exchangeRate: 1, category: "FOOD", paidById: "a" },
      { amountCents: 1000000, exchangeRate: 0.0061, category: "TRANSPORT", paidById: null },
    ]);
    expect(s).toEqual({ spent: 11100, remaining: -1100, byCategory: { FOOD: 5000, TRANSPORT: 6100 }, byPayer: { a: 5000, "": 6100 } });
  });
});

describe("CSV", () => {
  it("protège les séparateurs et neutralise les formules", () => {
    expect(toCsv([['a;"b"', "=1+1", 12.5]])).toBe('\uFEFF"a;""b""";\'=1+1;12,5\r\n');
  });
});

describe("ordre d'une journée", () => {
  const items = [{ id: "a", startTime: "14:00" }, { id: "note", startTime: null }, { id: "b", startTime: "09:00" }];
  it("trie par heure en gardant les notes à leur place", () => {
    expect(isChronological(items)).toBe(false);
    expect(sortByTime(items).map((i) => i.id)).toEqual(["b", "a", "note"]);
  });
  it("insère au bon moment", () => {
    expect(insertIndex(sortByTime(items), "10:00")).toBe(1);
    expect(insertIndex(items, null)).toBe(3);
  });
});

describe("validation", () => {
  const parse = (entity: Parameters<typeof parseEntity>[0], values: Record<string, string>) =>
    parseEntity(entity, (f) => values[f.name] ?? "");
  it("signale chaque champ en erreur", () => {
    expect(Object.keys(parse("trip", { title: "x", startDate: "non" }).errors!)).toEqual(["destinations", "startDate", "endDate", "currency"]);
    expect(parse("trip", { title: "x", destinations: "y", currency: "EUR", startDate: "2027-05-02", endDate: "2027-05-01" }).errors).toHaveProperty("endDate");
    expect(parse("attraction", { name: "x", lat: "48.8" }).errors).toHaveProperty("lat");
    expect(parse("attraction", { name: "x", lat: "98", lon: "2" }).errors).toHaveProperty("lat");
  });
  it("refuse une image d'en-tête dangereuse", () => {
    const trip = { title: "x", destinations: "y", currency: "EUR", startDate: "2027-05-01", endDate: "2027-05-01" };
    expect(parse("trip", { ...trip, coverUrl: "javascript:alert(1)" }).errors).toHaveProperty("coverUrl");
    expect(parse("trip", { ...trip, coverUrl: "https://exemple.fr/a.jpg" }).data).toBeDefined();
  });
  it("accepte un vol qui franchit la ligne de date", () => {
    const flight = { airline: "x", departureAirport: "a", arrivalAirport: "b", departureAt: "2027-05-02T18:00" };
    expect(parse("flight", { ...flight, arrivalAt: "2027-05-02T07:00" }).data).toBeDefined();
    expect(parse("flight", { ...flight, arrivalAt: "2027-04-28T07:00" }).errors).toHaveProperty("arrivalAt");
  });
});

describe("rendez-vous importants", () => {
  it("trie, et ne montre pas deux fois le même vol", () => {
    const agenda = buildAgenda({
      flights: [{ id: "f", airline: "x", number: null, departureAirport: "CDG", arrivalAirport: "HND", departureAt: "2027-05-01T10:00", pnr: null }],
      accommodations: [{ id: "h", name: "Hôtel", address: null, checkIn: "2027-05-01", checkOut: "2027-05-03", bookingRef: null }],
      restaurants: [], transports: [],
      activities: [
        { id: "dup", title: "Vol", status: "BOOKED", startTime: "10:00", placeName: null, date: "2027-05-01" },
        { id: "a", title: "Musée", status: "BOOKED", startTime: "15:00", placeName: null, date: "2027-05-02" },
        { id: "n", title: "Balade", status: "PLANNED", startTime: "16:00", placeName: null, date: "2027-05-02" },
      ],
    });
    expect(agenda.map((e) => e.id)).toEqual(["h", "f", "a", "h"]);
    expect(isPast("2027-05-01", "2027-05-01T23:00")).toBe(false);
    expect(isPast("2027-05-01T10:00", "2027-05-01T23:00")).toBe(true);
  });
});

describe("fichier de voyage", () => {
  const base = { format: "trippilot", version: 1, trip: { title: "x", destinations: "y", currency: "EUR", budgetCents: 0, startDate: "2027-05-01", endDate: "2027-05-02" } };
  it("refuse les fichiers invalides avec une raison", () => {
    expect(parseTripFile("pas du json").ok).toBe(false);
    expect(parseTripFile("{}").ok).toBe(false);
    const outside = parseTripFile(JSON.stringify({ ...base, activity: [{ title: "a", dayId: "2030-01-01", type: "VISIT", status: "PLANNED" }] }));
    expect(outside).toMatchObject({ ok: false, reason: expect.stringContaining("activité n° 1") });
    expect(parseTripFile(JSON.stringify(base)).ok).toBe(true);
  });
});

describe("mise en ligne", () => {
  const db = { TURSO_DATABASE_URL: "libsql://x.turso.io" };
  it("n'ouvre jamais une base hébergée sans mot de passe", () => {
    expect(setupProblem(db)).toContain("APP_PASSWORD");
    expect(setupProblem({ ...db, APP_PASSWORD: "" })).toContain("APP_PASSWORD");
    expect(setupProblem({ VERCEL: "1" })).toContain("APP_PASSWORD");
    expect(setupProblem({ ...db, VERCEL: "1", APP_PASSWORD: "x" })).toBeNull();
  });
  it("signale une base absente en ligne, et laisse le local tranquille", () => {
    expect(setupProblem({ VERCEL: "1", APP_PASSWORD: "x" })).toContain("Turso");
    expect(setupProblem({})).toBeNull();
    expect(setupProblem({ DATABASE_URL: "file:./dev.db" })).toBeNull();
  });
});

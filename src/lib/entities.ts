import { daysBetween, isDate, isDateTime, isTime, tripLength } from "./dates";
import { t } from "./i18n";
import { CURRENCIES, moneyInput, parseMoney } from "./money";

// Description unique de chaque type d'élément. Elle alimente les formulaires,
// la validation côté serveur et l'import JSON : ajouter un champ se fait ici
// (et dans prisma/schema.prisma).

type FieldType =
  | "text" | "textarea" | "date" | "datetime" | "time" | "money" | "number"
  | "currency" | "select" | "checkbox" | "participant" | "day";

export type Field = {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  hint?: string;
  options?: Record<string, string>;
  range?: [number, number];
  /** Affiché sur une demi-largeur dans le formulaire. */
  half?: boolean;
  /** Valeur proposée à la création. */
  initial?: string;
  maxLength?: number;
};

const f = t.fields;
const e = t.enums;

const notes: Field = { name: "notes", label: f.notes, type: "textarea" };
const place: Field[] = [
  { name: "address", label: f.address, type: "text", hint: f.addressHint },
  { name: "lat", label: f.lat, type: "number", range: [-90, 90], half: true },
  { name: "lon", label: f.lon, type: "number", range: [-180, 180], half: true },
];

export const ENTITIES = {
  trip: [
    { name: "title", label: f.tripTitle, type: "text", required: true },
    { name: "destinations", label: f.destinations, type: "text", required: true, hint: f.destinationsHint },
    { name: "startDate", label: f.startDate, type: "date", required: true, half: true },
    { name: "endDate", label: f.endDate, type: "date", required: true, half: true },
    { name: "budgetCents", label: f.budget, type: "money", half: true },
    { name: "currency", label: f.currency, type: "currency", required: true, half: true, initial: "EUR", hint: f.currencyHint },
    { name: "notes", label: f.globalNotes, type: "textarea" },
    { name: "coverUrl", label: f.coverUrl, type: "text", hint: f.coverHint, maxLength: 1000 },
  ],
  participant: [{ name: "name", label: f.name, type: "text", required: true, maxLength: 60 }],
  activity: [
    { name: "title", label: f.title, type: "text", required: true },
    { name: "dayId", label: f.day, type: "day", required: true },
    { name: "startTime", label: f.startTime, type: "time", half: true },
    { name: "endTime", label: f.endTime, type: "time", half: true },
    { name: "type", label: f.type, type: "select", required: true, options: e.ActivityType, half: true, initial: "VISIT" },
    { name: "status", label: f.status, type: "select", required: true, options: e.ActivityStatus, half: true, initial: "PLANNED" },
    { name: "placeName", label: f.placeName, type: "text" },
    ...place,
    { name: "costCents", label: f.cost, type: "money", half: true },
    notes,
  ],
  todo: [
    { name: "title", label: f.title, type: "text", required: true },
    { name: "stage", label: f.stage, type: "select", required: true, options: e.TodoStage, half: true, initial: "BEFORE" },
    { name: "status", label: f.status, type: "select", required: true, options: e.TodoStatus, half: true, initial: "TODO" },
    { name: "dueDate", label: f.dueDate, type: "date", half: true },
    { name: "assigneeId", label: f.assignee, type: "participant", half: true },
    { name: "description", label: f.description, type: "textarea" },
  ],
  expense: [
    { name: "amountCents", label: f.amount, type: "money", required: true, half: true },
    { name: "currency", label: f.currency, type: "currency", required: true, half: true },
    { name: "exchangeRate", label: f.rate, type: "number", range: [0.000001, 1_000_000], hint: f.rateHint },
    { name: "date", label: f.date, type: "date", required: true, half: true },
    { name: "category", label: f.category, type: "select", required: true, options: e.ExpenseCategory, half: true, initial: "FOOD" },
    { name: "paidById", label: f.paidBy, type: "participant", half: true },
    { name: "tag", label: f.tag, type: "text", half: true, maxLength: 40 },
    { name: "note", label: f.note, type: "text" },
  ],
  shopping: [
    { name: "label", label: f.label, type: "text", required: true },
    { name: "kind", label: f.kind, type: "select", required: true, options: e.ShoppingKind, half: true, initial: "TO_BUY" },
    { name: "quantity", label: f.quantity, type: "text", half: true, maxLength: 40 },
    { name: "done", label: f.bought, type: "checkbox" },
  ],
  flight: [
    { name: "airline", label: f.airline, type: "text", required: true, half: true },
    { name: "number", label: f.flightNumber, type: "text", half: true, maxLength: 20 },
    { name: "departureAirport", label: f.departureAirport, type: "text", required: true, half: true },
    { name: "arrivalAirport", label: f.arrivalAirport, type: "text", required: true, half: true },
    { name: "departureAt", label: f.departureAt, type: "datetime", required: true, half: true },
    { name: "arrivalAt", label: f.arrivalAt, type: "datetime", half: true },
    { name: "pnr", label: f.pnr, type: "text", half: true, maxLength: 40 },
    notes,
  ],
  accommodation: [
    { name: "name", label: f.name, type: "text", required: true },
    { name: "checkIn", label: f.checkIn, type: "date", required: true, half: true },
    { name: "checkOut", label: f.checkOut, type: "date", required: true, half: true },
    ...place,
    { name: "priceCents", label: f.price, type: "money", half: true },
    { name: "bookingRef", label: f.bookingRef, type: "text", half: true },
    { name: "contact", label: f.contact, type: "text" },
    notes,
  ],
  restaurant: [
    { name: "name", label: f.name, type: "text", required: true },
    { name: "reservationAt", label: f.reservationAt, type: "datetime" },
    ...place,
    { name: "favorite", label: f.favorite, type: "checkbox" },
    notes,
  ],
  attraction: [
    { name: "name", label: f.name, type: "text", required: true },
    ...place,
    { name: "done", label: f.done, type: "checkbox" },
    notes,
  ],
  transport: [
    { name: "type", label: f.type, type: "select", required: true, options: e.TransportType, initial: "TRAIN", half: true },
    { name: "reference", label: f.reference, type: "text", half: true },
    { name: "origin", label: f.origin, type: "text", required: true, half: true },
    { name: "destination", label: f.destination, type: "text", required: true, half: true },
    { name: "departureAt", label: f.departureAt, type: "datetime", half: true },
    { name: "arrivalAt", label: f.arrivalAt, type: "datetime", half: true },
    notes,
  ],
} satisfies Record<string, Field[]>;

export type EntityName = keyof typeof ENTITIES;
export type ItemName = Exclude<EntityName, "trip">;
export const fieldsOf = (entity: EntityName): Field[] => ENTITIES[entity];
export const isEntity = (v: unknown): v is EntityName => typeof v === "string" && Object.hasOwn(ENTITIES, v);

type Value = string | number | boolean | null;
export type Values = Record<string, Value>;
export type Errors = Record<string, string>;

/** Valeur stockée → texte attendu par un champ de formulaire. */
export function toInput(field: Field, value: unknown): string {
  if (value === null || value === undefined) return "";
  if (field.type === "checkbox") return value === true ? "on" : "";
  if (field.type === "money") return typeof value === "number" ? moneyInput(value) : "invalide";
  // Un taux de 1 est la valeur neutre : on laisse le champ vide.
  if (field.name === "exchangeRate" && value === 1) return "";
  return String(value);
}

function parseField(field: Field, raw: string): { value: Value } | { error: string } {
  const s = raw.trim();
  if (field.type === "checkbox") return { value: s === "on" };
  if (!s) return field.required ? { error: t.errors.required } : { value: null };
  const check = (ok: boolean, error: string) => (ok ? { value: s } : { error });

  switch (field.type) {
    case "date":
      return check(isDate(s), t.errors.date);
    case "datetime":
      return check(isDateTime(s), t.errors.date);
    case "time":
      return check(isTime(s), t.errors.time);
    case "currency":
      return check(CURRENCIES.includes(s), t.errors.choice);
    case "select":
      return check(Object.hasOwn(field.options ?? {}, s), t.errors.choice);
    case "money": {
      const cents = parseMoney(s);
      return cents === null ? { error: t.errors.money } : { value: cents };
    }
    case "number": {
      const n = Number(s.replace(",", "."));
      if (!Number.isFinite(n)) return { error: t.errors.number };
      const [min, max] = field.range ?? [-Infinity, Infinity];
      return n < min || n > max ? { error: t.errors.range(min, max) } : { value: n };
    }
    default: {
      const max = field.maxLength ?? (field.type === "textarea" ? 5000 : 200);
      return check(s.length <= max, t.errors.tooLong(max));
    }
  }
}

/** Règles portant sur plusieurs champs. */
function crossCheck(entity: EntityName, v: Values): Errors {
  const errors: Errors = {};
  if ("lat" in v && (v.lat === null) !== (v.lon === null)) errors.lat = t.errors.latLon;

  if (entity === "trip") {
    const [start, end] = [v.startDate as string, v.endDate as string];
    if (end < start) errors.endDate = t.errors.endBeforeStart;
    else if (tripLength(start, end) > 180) errors.endDate = t.errors.tripTooLong;
    if (v.coverUrl && !/^https:\/\/[^\s"'()\\]+$/.test(String(v.coverUrl))) errors.coverUrl = t.errors.url;
  }
  if (entity === "accommodation" && String(v.checkOut) <= String(v.checkIn)) errors.checkOut = t.errors.endBeforeStart;
  if (v.departureAt && v.arrivalAt) {
    const [from, to] = [String(v.departureAt), String(v.arrivalAt)];
    // Heures locales : en franchissant la ligne de date, un vol peut "arriver" la veille.
    const invalid = entity === "flight" ? daysBetween(from.slice(0, 10), to.slice(0, 10)) < -1 : to < from;
    if (invalid) errors.arrivalAt = t.errors.endBeforeStart;
  }
  return errors;
}

/** Valide une saisie. `get` lit le texte brut de chaque champ. */
export function parseEntity(
  entity: EntityName,
  get: (field: Field) => string,
): { data: Values; errors?: undefined } | { data?: undefined; errors: Errors } {
  const data: Values = {};
  const errors: Errors = {};
  for (const field of fieldsOf(entity)) {
    const result = parseField(field, get(field));
    if ("error" in result) errors[field.name] = result.error;
    else data[field.name] = result.value;
  }
  if (Object.keys(errors).length) return { errors };
  const cross = crossCheck(entity, data);
  if (Object.keys(cross).length) return { errors: cross };

  // Colonnes obligatoires en base mais facultatives dans le formulaire.
  if (entity === "trip") data.budgetCents ??= 0;
  return { data };
}

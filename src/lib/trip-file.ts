import { z } from "zod";
import { isDate } from "./dates";
import { fieldsOf, parseEntity, toInput, type EntityName, type Values } from "./entities";
import { t } from "./i18n";

// Format d'échange : un voyage complet en JSON. Les liens entre éléments
// utilisent des repères lisibles (date du jour, nom du participant), jamais
// les identifiants internes : un même fichier peut être importé plusieurs fois.

const list = z.array(z.record(z.string(), z.unknown())).max(2000).default([]);
const fileSchema = z.object({
  format: z.literal("trippilot"),
  version: z.literal(1),
  trip: z.record(z.string(), z.unknown()),
  participants: z.array(z.string().trim().min(1).max(60)).max(100).default([]),
  categoryBudgets: z.record(z.string(), z.number().int().min(0).max(1e11)).default({}),
  activity: list, todo: list, expense: list, shopping: list, flight: list,
  accommodation: list, restaurant: list, attraction: list, transport: list,
});

export const FILE_ENTITIES = [
  "activity", "todo", "expense", "shopping", "flight", "accommodation", "restaurant", "attraction", "transport",
] as const;
type FileEntity = (typeof FILE_ENTITIES)[number];

export type TripFile = {
  trip: Values;
  participants: string[];
  categoryBudgets: Record<string, number>;
  items: Record<FileEntity, Values[]>;
};

/** Champs contenant un lien (jour ou participant) plutôt qu'une valeur. */
export const linkFields = (entity: EntityName) =>
  fieldsOf(entity).filter((f) => f.type === "day" || f.type === "participant");

type Result = { ok: true; file: TripFile } | { ok: false; reason: string };

export function parseTripFile(text: string): Result {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return { ok: false, reason: "" };
  }
  const parsed = fileSchema.safeParse(json);
  if (!parsed.success) return { ok: false, reason: `(${parsed.error.issues[0]?.path.join(" > ") || "format"})` };
  const source = parsed.data;

  const read = (entity: EntityName, record: Record<string, unknown>) =>
    parseEntity(entity, (field) => toInput(field, record[field.name]));
  const reason = (entity: EntityName, index: number, errors: Record<string, string>) => {
    const [name, message] = Object.entries(errors)[0];
    const label = fieldsOf(entity).find((f) => f.name === name)?.label ?? name;
    return `(${t.entities[entity].one}${index >= 0 ? ` n° ${index + 1}` : ""}, ${label} : ${message})`;
  };

  const trip = read("trip", source.trip);
  if (trip.errors) return { ok: false, reason: reason("trip", -1, trip.errors) };

  const people = [...new Set(source.participants)];
  const items = {} as TripFile["items"];
  for (const entity of FILE_ENTITIES) {
    items[entity] = [];
    for (const [index, record] of source[entity].entries()) {
      const row = read(entity, record);
      if (row.errors) return { ok: false, reason: reason(entity, index, row.errors) };
      for (const link of linkFields(entity)) {
        const value = row.data[link.name];
        const valid =
          link.type === "participant"
            ? value === null || people.includes(String(value))
            : isDate(String(value)) &&
              String(value) >= String(trip.data.startDate) && String(value) <= String(trip.data.endDate);
        if (!valid) return { ok: false, reason: reason(entity, index, { [link.name]: t.errors.choice }) };
      }
      items[entity].push(row.data);
    }
  }
  const categoryBudgets = Object.fromEntries(
    Object.entries(source.categoryBudgets).filter(([key]) => Object.hasOwn(t.enums.ExpenseCategory, key)),
  );
  return { ok: true, file: { trip: trip.data, participants: people, categoryBudgets, items } };
}

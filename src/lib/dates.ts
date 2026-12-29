import { locale } from "./i18n";

// Les dates sont des textes "AAAA-MM-JJ" ; les calculs se font en UTC pour ne
// jamais dépendre du fuseau horaire du serveur ni du changement d'heure.
const DAY_MS = 86_400_000;
const toUtc = (date: string) => new Date(`${date}T00:00:00Z`);

export function isDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = toUtc(value);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}
export const isTime = (value: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
export function isDateTime(value: string) {
  const [date, time, ...rest] = value.split("T");
  return rest.length === 0 && isDate(date) && isTime(time ?? "");
}

export const addDays = (date: string, n: number) =>
  new Date(toUtc(date).getTime() + n * DAY_MS).toISOString().slice(0, 10);

/** Nombre de jours entre deux dates (0 si identiques). */
export const daysBetween = (a: string, b: string) =>
  Math.round((toUtc(b).getTime() - toUtc(a).getTime()) / DAY_MS);

/** Durée d'un voyage, premier et dernier jours compris. */
export const tripLength = (start: string, end: string) => daysBetween(start, end) + 1;

export const dateRange = (start: string, end: string) =>
  Array.from({ length: Math.max(0, tripLength(start, end)) }, (_, i) => addDays(start, i));

const fmt = (options: Intl.DateTimeFormatOptions) => {
  const f = new Intl.DateTimeFormat(locale, { ...options, timeZone: "UTC" });
  return (value: string) => f.format(toUtc(value.slice(0, 10)));
};
export const formatDate = fmt({ day: "numeric", month: "short", year: "numeric" });
export const formatDay = fmt({ weekday: "long", day: "numeric", month: "long" });
export const formatShort = fmt({ weekday: "short", day: "numeric", month: "short" });

export const formatDateTime = (value: string) => {
  const time = value.slice(11, 16);
  return formatShort(value) + (time ? `, ${time}` : "");
};

export function formatRange(start: string, end: string) {
  const f = new Intl.DateTimeFormat(locale, {
    day: "numeric", month: "long", year: "numeric", timeZone: "UTC",
  });
  return f.formatRange(toUtc(start), toUtc(end));
}

/** Date et heure actuelles, "AAAA-MM-JJTHH:mm", dans le fuseau de l'app. */
export function nowLocal(timeZone = process.env.APP_TIMEZONE || "Europe/Paris") {
  const parts = new Intl.DateTimeFormat("sv-SE", {
    timeZone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit",
  }).format(new Date());
  return parts.replace(" ", "T");
}

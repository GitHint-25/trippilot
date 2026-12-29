import { t } from "./i18n";

export type AgendaKind = "flight" | "accommodation" | "restaurant" | "transport" | "activity";
export type AgendaEvent = { id: string; kind: AgendaKind; at: string; title: string; detail: string; href: string };

type Source = {
  flights: { id: string; airline: string; number: string | null; departureAirport: string; arrivalAirport: string; departureAt: string; pnr: string | null }[];
  accommodations: { id: string; name: string; address: string | null; checkIn: string; checkOut: string; bookingRef: string | null }[];
  restaurants: { id: string; name: string; address: string | null; reservationAt: string | null }[];
  transports: { id: string; type: string; origin: string; destination: string; departureAt: string | null; reference: string | null }[];
  activities: { id: string; title: string; status: string; startTime: string | null; placeName: string | null; date: string }[];
};

const join = (...parts: (string | null | undefined)[]) => parts.filter(Boolean).join(" · ");

/** Rassemble tout ce qui a une date ferme : vols, hôtels, trajets, tables et activités réservées. */
export function buildAgenda(s: Source): AgendaEvent[] {
  const moves: AgendaEvent[] = [
    ...s.flights.map((x) => ({
      id: x.id, kind: "flight" as const, at: x.departureAt, href: "flights",
      title: `${x.departureAirport} → ${x.arrivalAirport}`, detail: join(x.airline, x.number, x.pnr),
    })),
    ...s.transports.flatMap((x) =>
      x.departureAt
        ? [{
            id: x.id, kind: "transport" as const, at: x.departureAt, href: "transports",
            title: `${x.origin} → ${x.destination}`,
            detail: join(t.enums.TransportType[x.type as keyof typeof t.enums.TransportType], x.reference),
          }]
        : [],
    ),
  ];
  // Un même vol ou train est souvent saisi aussi dans l'itinéraire : on ne le montre qu'une fois.
  const taken = new Set(moves.map((m) => m.at));

  return [
    ...moves,
    ...s.accommodations.flatMap((x) => [
      { id: x.id, kind: "accommodation" as const, at: x.checkIn, href: "accommodations", title: x.name, detail: join(t.overview.checkIn, x.bookingRef) },
      { id: x.id, kind: "accommodation" as const, at: x.checkOut, href: "accommodations", title: x.name, detail: t.overview.checkOut },
    ]),
    ...s.restaurants.flatMap((x) =>
      x.reservationAt
        ? [{ id: x.id, kind: "restaurant" as const, at: x.reservationAt, href: "restaurants", title: x.name, detail: x.address ?? "" }]
        : [],
    ),
    ...s.activities.flatMap((x) => {
      const at = x.startTime ? `${x.date}T${x.startTime}` : x.date;
      return x.status === "BOOKED" && !taken.has(at)
        ? [{ id: x.id, kind: "activity" as const, at, href: "itinerary", title: x.title, detail: x.placeName ?? "" }]
        : [];
    }),
  ].sort((a, b) => a.at.localeCompare(b.at));
}

/** Un événement sans heure reste "à venir" toute la journée. */
export const isPast = (at: string, now: string) => (at.length === 10 ? at < now.slice(0, 10) : at < now);

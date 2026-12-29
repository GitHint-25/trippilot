import type { Metadata } from "next";
import Link from "next/link";
import { PrintButton } from "@/components/print-button";
import { formatDateTime, formatDay, formatRange, formatShort } from "@/lib/dates";
import { t } from "@/lib/i18n";
import { getAccommodations, getActivities, getFlights, getTransports, getTrip } from "@/server/queries";

export async function generateMetadata({ params }: PageProps<"/print/[tripId]">): Promise<Metadata> {
  return { title: (await getTrip((await params).tripId)).title };
}

/** Itinéraire sur papier : tout le voyage, sans menu ni bouton. */
export default async function PrintPage({ params }: PageProps<"/print/[tripId]">) {
  const { tripId } = await params;
  const [trip, activities, flights, accommodations, transports] = await Promise.all([
    getTrip(tripId), getActivities(tripId), getFlights(tripId), getAccommodations(tripId), getTransports(tripId),
  ]);
  const text = (...parts: (string | null)[]) => parts.filter(Boolean).join(" · ");
  const bookings = [
    ...flights.map((x) => ({
      id: x.id, at: x.departureAt, when: formatDateTime(x.departureAt),
      what: text(`${x.departureAirport} → ${x.arrivalAirport}`, x.airline, x.number, x.pnr),
    })),
    ...transports.map((x) => ({
      id: x.id, at: x.departureAt ?? "9999", when: x.departureAt ? formatDateTime(x.departureAt) : "",
      what: text(`${x.origin} → ${x.destination}`, t.enums.TransportType[x.type], x.reference),
    })),
    ...accommodations.map((x) => ({
      id: x.id, at: x.checkIn, when: `${formatShort(x.checkIn)} ${t.common.to} ${formatShort(x.checkOut)}`,
      what: text(x.name, x.address, x.bookingRef, x.contact),
    })),
  ].sort((a, b) => a.at.localeCompare(b.at));

  return (
    <main className="mx-auto max-w-3xl px-6 py-8 print:p-0">
      <div className="mb-8 flex items-center justify-between print:hidden">
        <Link href={`/trips/${tripId}/itinerary`} className="text-sm text-primary hover:underline">{t.common.back}</Link>
        <PrintButton />
      </div>
      <h1 className="text-3xl font-semibold">{trip.title}</h1>
      <p className="mt-1">{trip.destinations}</p>
      <p className="text-muted-foreground">{formatRange(trip.startDate, trip.endDate)}</p>

      {bookings.length > 0 && (
        <section className="mt-6">
          <h2 className="mb-2 text-lg font-semibold">{t.print.bookings}</h2>
          <ul className="grid gap-1 text-sm">
            {bookings.map((b) => (
              <li key={b.id} className="flex gap-4 break-inside-avoid">
                <span className="w-44 shrink-0 text-muted-foreground">{b.when}</span><span>{b.what}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {trip.days.map((day, i) => {
        const items = activities.filter((a) => a.dayId === day.id);
        return (
          <section key={day.id} className="mt-6 border-t pt-4">
            <h2 className="mb-2 break-after-avoid text-lg font-semibold">
              {t.itinerary.day(i + 1)} <span className="font-sans text-base font-normal text-muted-foreground">{formatDay(day.date)}</span>
            </h2>
            {items.length === 0 && <p className="text-sm text-muted-foreground">{t.itinerary.empty}</p>}
            <ul className="grid gap-2 text-sm">
              {items.map((a) => (
                <li key={a.id} className="flex gap-4 break-inside-avoid">
                  <span className="w-24 shrink-0 tabular-nums">{[a.startTime, a.endTime].filter(Boolean).join(" - ")}</span>
                  <span>
                    <strong className="font-semibold">{a.title}</strong>
                    <span className="block text-muted-foreground">{text(t.enums.ActivityType[a.type], t.enums.ActivityStatus[a.status], a.placeName, a.address)}</span>
                    {a.notes && <span className="block whitespace-pre-line">{a.notes}</span>}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </main>
  );
}

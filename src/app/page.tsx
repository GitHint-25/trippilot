import Link from "next/link";
import { Cover } from "@/components/cover-art";
import { ImportButton } from "@/components/import-button";
import { AddButton } from "@/components/trip/item-actions";
import { EmptyState } from "@/components/trip/page-header";
import { daysBetween, formatRange, nowLocal, tripLength } from "@/lib/dates";
import { t } from "@/lib/i18n";
import { listTrips } from "@/server/queries";

// Les voyages changent à tout moment : la page est toujours lue en base.
export const dynamic = "force-dynamic";

function when(start: string, end: string, today: string) {
  if (end < today) return t.trips.past;
  if (start < today) return t.trips.ongoing;
  return start === today ? t.trips.today : t.trips.upcoming(daysBetween(today, start));
}

export default async function HomePage() {
  const today = nowLocal().slice(0, 10);
  const all = await listTrips();
  // À venir d'abord, puis les voyages passés du plus récent au plus ancien.
  const trips = [...all.filter((x) => x.endDate >= today), ...all.filter((x) => x.endDate < today).reverse()];

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-8 sm:py-12">
      <p className="font-heading font-semibold text-primary">{t.app.name}</p>
      <header className="mt-6 mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{t.trips.heading}</h1>
          <p className="mt-2 text-muted-foreground">{t.app.tagline}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <ImportButton />
          <AddButton entity="trip" size="lg" />
        </div>
      </header>

      {trips.length === 0 ? (
        <EmptyState title={t.trips.empty}><p className="text-sm text-muted-foreground">{t.trips.emptyHint}</p></EmptyState>
      ) : (
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {trips.map((trip) => (
            <li key={trip.id}>
              <Link
                href={`/trips/${trip.id}`}
                className="group block overflow-hidden rounded-xl border outline-none transition-shadow hover:shadow-md focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <Cover trip={trip} className="h-36 w-full" />
                <div className="grid gap-1 p-4">
                  <h2 className="text-lg font-semibold group-hover:text-primary">{trip.title}</h2>
                  <p className="text-sm">{trip.destinations}</p>
                  <p className="text-sm text-muted-foreground">
                    {formatRange(trip.startDate, trip.endDate)}, {t.trips.days(tripLength(trip.startDate, trip.endDate))}
                  </p>
                  <p className="mt-2 text-sm font-medium text-primary">{when(trip.startDate, trip.endDate, today)}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}

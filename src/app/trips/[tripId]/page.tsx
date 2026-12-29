import {
  BedDouble, CalendarCheck, ListTodo, Plane, Receipt, TrainFront, UtensilsCrossed, type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { Cover } from "@/components/cover-art";
import { AddButton } from "@/components/trip/item-actions";
import { buildAgenda, isPast, type AgendaEvent, type AgendaKind } from "@/lib/agenda";
import { summarize } from "@/lib/budget";
import { formatRange, formatShort, nowLocal, tripLength } from "@/lib/dates";
import { t } from "@/lib/i18n";
import { formatMoney } from "@/lib/money";
import {
  getAccommodations, getActivities, getAttractions, getExpenses, getFlights, getRestaurants, getTransports, getTrip,
} from "@/server/queries";

const ICONS: Record<AgendaKind, LucideIcon> = {
  flight: Plane, accommodation: BedDouble, restaurant: UtensilsCrossed, transport: TrainFront, activity: CalendarCheck,
};

function AgendaList({ events, tripId }: { events: AgendaEvent[]; tripId: string }) {
  return (
    <ol className="divide-y">
      {events.map((event) => {
        const Icon = ICONS[event.kind];
        return (
          <li key={event.kind + event.id + event.at}>
            <Link href={`/trips/${tripId}/${event.href}?open=${event.id}`} className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-2.5 hover:bg-muted">
              <span className="w-28 shrink-0 text-sm tabular-nums">
                <span className="block text-muted-foreground">{formatShort(event.at)}</span>
                <span className="font-semibold">{event.at.slice(11)}</span>
              </span>
              <Icon aria-hidden className="size-4.5 shrink-0 text-primary" />
              <span className="min-w-0">
                <span className="block font-medium">{event.title}</span>
                <span className="block text-sm text-muted-foreground">{event.detail}</span>
              </span>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}

export default async function OverviewPage({ params }: PageProps<"/trips/[tripId]">) {
  const { tripId } = await params;
  const [trip, flights, accommodations, restaurants, transports, activities, attractions, expenses] = await Promise.all([
    getTrip(tripId), getFlights(tripId), getAccommodations(tripId), getRestaurants(tripId),
    getTransports(tripId), getActivities(tripId), getAttractions(tripId), getExpenses(tripId),
  ]);
  const dates = new Map(trip.days.map((d) => [d.id, d.date]));
  const agenda = buildAgenda({
    flights, accommodations, restaurants, transports,
    activities: activities.map((a) => ({ ...a, date: dates.get(a.dayId)! })),
  });
  const now = nowLocal();
  const upcoming = agenda.filter((e) => !isPast(e.at, now));
  const past = agenda.filter((e) => isPast(e.at, now));
  const { spent, remaining } = summarize(trip.budgetCents, expenses);
  const ratio = trip.budgetCents ? Math.min(100, (spent / trip.budgetCents) * 100) : 0;
  const money = (cents: number) => formatMoney(cents, trip.currency);

  return (
    <div className="grid gap-8">
      <header>
        <Cover trip={trip} className="h-40 w-full rounded-xl sm:h-52" />
        <h1 className="mt-5 text-3xl font-semibold tracking-tight sm:text-4xl">{trip.title}</h1>
        <p className="mt-2 text-lg">{trip.destinations}</p>
        <p className="mt-1 text-muted-foreground">
          {formatRange(trip.startDate, trip.endDate)}, {t.trips.days(tripLength(trip.startDate, trip.endDate))}
          {trip.participants.length > 0 && <> {t.overview.with(trip.participants.map((p) => p.name).join(", "))}</>}
        </p>
      </header>

      <section aria-label={t.overview.quickAdd} className="flex flex-wrap gap-2">
        <AddButton entity="activity" label={t.overview.quick.activity} />
        <AddButton entity="expense" label={t.overview.quick.expense} variant="outline" icon={<Receipt aria-hidden />} />
        <AddButton entity="todo" label={t.overview.quick.todo} variant="outline" icon={<ListTodo aria-hidden />} />
        <AddButton entity="flight" label={t.overview.quick.flight} variant="outline" icon={<Plane aria-hidden />} />
        <AddButton entity="accommodation" label={t.overview.quick.accommodation} variant="outline" icon={<BedDouble aria-hidden />} />
      </section>

      <div className="grid gap-8 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <section>
          <h2 className="text-lg font-semibold">{t.overview.summary}</h2>
          <p className="mb-2 text-sm text-muted-foreground">{t.overview.summaryAll}</p>
          {agenda.length === 0 && <p className="py-4 text-muted-foreground">{t.overview.noEvents}</p>}
          {agenda.length > 0 && upcoming.length === 0 && <p className="py-4 text-muted-foreground">{t.overview.allPast}</p>}
          <AgendaList events={upcoming} tripId={tripId} />
          {past.length > 0 && (
            <details className="mt-3">
              <summary className="cursor-pointer text-sm text-muted-foreground">{t.overview.pastEvents(past.length)}</summary>
              <AgendaList events={past} tripId={tripId} />
            </details>
          )}
        </section>

        <div className="grid content-start gap-6">
          <section className="rounded-xl border p-4">
            <h2 className="font-semibold">
              <Link href={`/trips/${tripId}/budget`} className="hover:text-primary">{t.nav.budget}</Link>
            </h2>
            <p className="mt-2 text-2xl font-semibold tabular-nums">{money(spent)}</p>
            <p className="text-sm text-muted-foreground">{t.budget.ofBudget(money(trip.budgetCents))}</p>
            <div className="my-3 h-2 overflow-hidden rounded-full bg-secondary">
              <div className={remaining < 0 ? "h-full bg-destructive" : "h-full bg-primary"} style={{ width: `${ratio}%` }} />
            </div>
            <p className={remaining < 0 ? "text-sm font-medium text-destructive" : "text-sm"}>
              {remaining < 0 ? t.budget.over : t.budget.remaining} : {money(Math.abs(remaining))}
            </p>
          </section>

          <section>
            <h2 className="font-semibold">{t.overview.notes}</h2>
            <p className="mt-1 text-sm leading-relaxed whitespace-pre-line text-muted-foreground">{trip.notes || t.overview.noNotes}</p>
          </section>

          <section>
            <h2 className="font-semibold">{t.overview.places}</h2>
            {attractions.length === 0 && <p className="mt-1 text-sm text-muted-foreground">{t.overview.noPlaces}</p>}
            <ul className="mt-1 grid gap-1 text-sm">
              {attractions.slice(0, 6).map((a) => (
                <li key={a.id}>
                  <Link href={`/trips/${tripId}/attractions?open=${a.id}`} className="hover:text-primary hover:underline">{a.name}</Link>
                  {a.done && <span className="text-muted-foreground"> ({t.enums.ActivityStatus.DONE.toLowerCase()})</span>}
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}

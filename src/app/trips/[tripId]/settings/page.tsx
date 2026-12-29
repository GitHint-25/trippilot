import { Download } from "lucide-react";
import type { Metadata } from "next";
import { AddButton, ItemActions } from "@/components/trip/item-actions";
import { PageHeader } from "@/components/trip/page-header";
import { DeleteTripButton, TripForm } from "@/components/trip/trip-settings";
import { Button } from "@/components/ui/button";
import { t } from "@/lib/i18n";
import { getTrip } from "@/server/queries";

export const metadata: Metadata = { title: t.nav.settings };

export default async function SettingsPage({ params }: PageProps<"/trips/[tripId]/settings">) {
  const trip = await getTrip((await params).tripId);
  return (
    <div className="max-w-2xl">
      <PageHeader title={t.nav.settings} />
      <div className="grid gap-12">
        <section>
          <h2 className="mb-4 text-lg font-semibold">{t.settings.trip}</h2>
          <TripForm trip={trip} />
        </section>

        <section>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold">{t.settings.participants}</h2>
            <AddButton entity="participant" variant="outline" />
          </div>
          <p className="mt-1 mb-2 text-sm text-muted-foreground">{t.settings.participantsHint}</p>
          {trip.participants.length === 0 && <p className="text-sm">{t.entities.participant.empty}</p>}
          <ul className="divide-y">
            {trip.participants.map((p) => (
              <li key={p.id} className="flex items-center justify-between py-1.5">
                {p.name}
                <ItemActions entity="participant" item={p} name={p.name} />
              </li>
            ))}
          </ul>
        </section>

        <section className="grid justify-items-start gap-2">
          <h2 className="text-lg font-semibold">{t.settings.data}</h2>
          <p className="text-sm text-muted-foreground">{t.settings.exportHint}</p>
          <Button variant="outline" asChild>
            <a href={`/api/trips/${trip.id}/export`} download><Download aria-hidden />{t.settings.export}</a>
          </Button>
        </section>

        <section className="grid justify-items-start gap-2 border-t pt-8">
          <h2 className="text-lg font-semibold">{t.settings.danger}</h2>
          <p className="text-sm text-muted-foreground">{t.settings.dangerHint}</p>
          <DeleteTripButton id={trip.id} name={trip.title} />
        </section>
      </div>
    </div>
  );
}

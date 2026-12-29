import { Printer } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ItineraryBoard } from "@/components/trip/itinerary-board";
import { AddButton } from "@/components/trip/item-actions";
import { PageHeader } from "@/components/trip/page-header";
import { Button } from "@/components/ui/button";
import { t } from "@/lib/i18n";
import { getActivities, getTrip } from "@/server/queries";

export const metadata: Metadata = { title: t.nav.itinerary };

export default async function ItineraryPage({ params }: PageProps<"/trips/[tripId]/itinerary">) {
  const { tripId } = await params;
  const [trip, activities] = await Promise.all([getTrip(tripId), getActivities(tripId)]);
  const days = trip.days.map((day) => ({ ...day, items: activities.filter((a) => a.dayId === day.id) }));
  return (
    <>
      <PageHeader title={t.nav.itinerary}>
        <Button variant="outline" asChild>
          <Link href={`/print/${tripId}`}><Printer aria-hidden />{t.itinerary.print}</Link>
        </Button>
        <AddButton entity="activity" />
      </PageHeader>
      <ItineraryBoard days={days} />
    </>
  );
}

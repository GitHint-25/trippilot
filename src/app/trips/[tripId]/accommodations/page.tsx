import type { Metadata } from "next";
import { RecordPage, When } from "@/components/trip/record-list";
import { formatShort } from "@/lib/dates";
import { t } from "@/lib/i18n";
import { formatMoney } from "@/lib/money";
import { getAccommodations, getTrip } from "@/server/queries";

export const metadata: Metadata = { title: t.nav.accommodations };

export default async function AccommodationsPage({ params }: PageProps<"/trips/[tripId]/accommodations">) {
  const { tripId } = await params;
  const [trip, accommodations] = await Promise.all([getTrip(tripId), getAccommodations(tripId)]);
  return (
    <RecordPage
      title={t.nav.accommodations}
      entity="accommodation"
      rows={accommodations.map((x) => ({
        item: x,
        name: x.name,
        lead: <When from={formatShort(x.checkIn)} to={formatShort(x.checkOut)} />,
        facts: [
          x.priceCents !== null && formatMoney(x.priceCents, trip.currency),
          x.bookingRef && `${t.fields.bookingRef} : ${x.bookingRef}`,
          x.contact && `${t.fields.contact} : ${x.contact}`,
        ],
        address: x.address,
        notes: x.notes,
      }))}
    />
  );
}

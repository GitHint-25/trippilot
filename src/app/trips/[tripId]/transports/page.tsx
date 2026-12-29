import type { Metadata } from "next";
import { RecordPage, When } from "@/components/trip/record-list";
import { formatDateTime } from "@/lib/dates";
import { t } from "@/lib/i18n";
import { getTransports } from "@/server/queries";

export const metadata: Metadata = { title: t.nav.transports };

export default async function TransportsPage({ params }: PageProps<"/trips/[tripId]/transports">) {
  const transports = await getTransports((await params).tripId);
  return (
    <RecordPage
      title={t.nav.transports}
      entity="transport"
      rows={transports.map((x) => ({
        item: x,
        name: `${x.origin} → ${x.destination}`,
        lead: <When from={x.departureAt ? formatDateTime(x.departureAt) : t.itinerary.allDay} to={x.arrivalAt && formatDateTime(x.arrivalAt)} />,
        facts: [t.enums.TransportType[x.type], x.reference],
        notes: x.notes,
      }))}
    />
  );
}

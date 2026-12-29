import type { Metadata } from "next";
import { RecordPage, When } from "@/components/trip/record-list";
import { formatDateTime } from "@/lib/dates";
import { t } from "@/lib/i18n";
import { getFlights } from "@/server/queries";

export const metadata: Metadata = { title: t.nav.flights };

export default async function FlightsPage({ params }: PageProps<"/trips/[tripId]/flights">) {
  const flights = await getFlights((await params).tripId);
  return (
    <RecordPage
      title={t.nav.flights}
      entity="flight"
      rows={flights.map((x) => ({
        item: x,
        name: `${x.departureAirport} → ${x.arrivalAirport}`,
        lead: <When from={formatDateTime(x.departureAt)} to={x.arrivalAt && formatDateTime(x.arrivalAt)} />,
        facts: [x.airline, x.number, x.pnr && `${t.fields.pnr} : ${x.pnr}`],
        notes: x.notes,
      }))}
    />
  );
}

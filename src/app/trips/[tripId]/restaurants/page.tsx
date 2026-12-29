import type { Metadata } from "next";
import { RecordPage } from "@/components/trip/record-list";
import { FavoriteToggle } from "@/components/trip/quick-controls";
import { formatDateTime } from "@/lib/dates";
import { t } from "@/lib/i18n";
import { getRestaurants } from "@/server/queries";

export const metadata: Metadata = { title: t.nav.restaurants };

export default async function RestaurantsPage({ params }: PageProps<"/trips/[tripId]/restaurants">) {
  const restaurants = await getRestaurants((await params).tripId);
  return (
    <RecordPage
      title={t.nav.restaurants}
      entity="restaurant"
      rows={restaurants.map((x) => ({
        item: x,
        name: x.name,
        facts: [x.reservationAt && `${t.fields.reservationAt} : ${formatDateTime(x.reservationAt)}`],
        address: x.address,
        notes: x.notes,
        control: <FavoriteToggle id={x.id} favorite={x.favorite} name={x.name} />,
      }))}
    />
  );
}

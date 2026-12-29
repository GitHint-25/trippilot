import type { Metadata } from "next";
import { MapExplorer, type MapPoint } from "@/components/trip/map-explorer";
import { PageHeader } from "@/components/trip/page-header";
import { formatDateTime, formatShort } from "@/lib/dates";
import { t } from "@/lib/i18n";
import { getAccommodations, getActivities, getAttractions, getRestaurants, getTrip } from "@/server/queries";

export const metadata: Metadata = { title: t.nav.map };

export default async function MapPage({ params, searchParams }: PageProps<"/trips/[tripId]/map">) {
  const { tripId } = await params;
  const { day } = await searchParams;
  const [trip, activities, accommodations, restaurants, attractions] = await Promise.all([
    getTrip(tripId), getActivities(tripId), getAccommodations(tripId), getRestaurants(tripId), getAttractions(tripId),
  ]);
  const dayNumber = new Map(trip.days.map((d, i) => [d.id, i + 1]));

  const all = [
    ...activities.map((x) => ({
      ...x, kind: "activity" as const, name: x.title, dayId: x.dayId as string | null, href: "itinerary",
      detail: [t.itinerary.day(dayNumber.get(x.dayId)!), x.startTime, x.placeName].filter(Boolean).join(" · "),
    })),
    ...accommodations.map((x) => ({
      ...x, kind: "accommodation" as const, dayId: null, href: "accommodations",
      detail: `${formatShort(x.checkIn)} ${t.common.to} ${formatShort(x.checkOut)}`,
    })),
    ...restaurants.map((x) => ({
      ...x, kind: "restaurant" as const, dayId: null, href: "restaurants",
      detail: x.reservationAt ? formatDateTime(x.reservationAt) : (x.address ?? ""),
    })),
    ...attractions.map((x) => ({ ...x, kind: "attraction" as const, dayId: null, href: "attractions", detail: x.address ?? "" })),
  ];
  const points: MapPoint[] = all.flatMap(({ id, kind, name, detail, dayId, href, lat, lon }) =>
    lat !== null && lon !== null
      ? [{ id, kind, name, detail, dayId, lat, lon, href: `/trips/${tripId}/${href}?open=${id}` }]
      : [],
  );
  // Une activité sans lieu ni adresse (note, temps libre) n'a pas à figurer sur la carte.
  const missing = all
    .filter((x) => x.lat === null && (x.kind !== "activity" || x.address || x.placeName))
    .map((x) => ({ id: x.id, name: x.name, hasAddress: Boolean(x.address), href: `/trips/${tripId}/${x.href}?open=${x.id}` }));

  return (
    <>
      <PageHeader title={t.nav.map} />
      <MapExplorer points={points} missing={missing} initialDay={typeof day === "string" && dayNumber.has(day) ? day : ""} />
    </>
  );
}

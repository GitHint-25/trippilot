import type { Metadata } from "next";
import { QuickTodos } from "@/components/trip/quick-todos";
import { MobileBar, Sidebar } from "@/components/trip/sidebar";
import { TripProvider } from "@/components/trip/trip-context";
import { nowLocal } from "@/lib/dates";
import { getTodos, getTrip } from "@/server/queries";

export async function generateMetadata({ params }: LayoutProps<"/trips/[tripId]">): Promise<Metadata> {
  const trip = await getTrip((await params).tripId);
  return { title: { default: trip.title, template: `%s · ${trip.title}` } };
}

export default async function TripLayout({ children, params }: LayoutProps<"/trips/[tripId]">) {
  const { tripId } = await params;
  const [trip, todos] = await Promise.all([getTrip(tripId), getTodos(tripId)]);
  const { id, title, currency, startDate, participants, days } = trip;

  return (
    <TripProvider trip={{ id, title, currency, startDate, participants, days }}>
      <div className="flex">
        <Sidebar />
        <div className="min-w-0 flex-1">
          <MobileBar />
          <main className="mx-auto max-w-5xl px-4 py-6 sm:px-8 sm:py-8 print:max-w-none print:p-0">{children}</main>
        </div>
        <QuickTodos todos={todos.filter((x) => x.status !== "DONE")} today={nowLocal().slice(0, 10)} />
      </div>
    </TripProvider>
  );
}

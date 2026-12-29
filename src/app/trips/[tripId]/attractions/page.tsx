import type { Metadata } from "next";
import { RecordPage } from "@/components/trip/record-list";
import { DoneToggle } from "@/components/trip/quick-controls";
import { t } from "@/lib/i18n";
import { getAttractions } from "@/server/queries";

export const metadata: Metadata = { title: t.nav.attractions };

export default async function AttractionsPage({ params }: PageProps<"/trips/[tripId]/attractions">) {
  const attractions = await getAttractions((await params).tripId);
  return (
    <RecordPage
      title={t.nav.attractions}
      entity="attraction"
      rows={attractions.map((x) => ({
        item: x,
        name: x.name,
        facts: [x.done ? t.enums.ActivityStatus.DONE : t.enums.TodoStatus.TODO],
        address: x.address,
        notes: x.notes,
        control: <DoneToggle entity="attraction" id={x.id} done={x.done} name={`${t.fields.done} : ${x.name}`} />,
      }))}
    />
  );
}

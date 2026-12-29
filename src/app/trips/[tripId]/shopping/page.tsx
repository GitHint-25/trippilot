import type { Metadata } from "next";
import { AddButton, ItemActions } from "@/components/trip/item-actions";
import { PageHeader } from "@/components/trip/page-header";
import { DoneToggle } from "@/components/trip/quick-controls";
import { t } from "@/lib/i18n";
import { getShopping } from "@/server/queries";

export const metadata: Metadata = { title: t.nav.shopping };

export default async function ShoppingPage({ params }: PageProps<"/trips/[tripId]/shopping">) {
  const items = await getShopping((await params).tripId);
  return (
    <>
      <PageHeader title={t.nav.shopping}><AddButton entity="shopping" /></PageHeader>
      <div className="grid gap-10 md:grid-cols-2">
        {Object.entries(t.enums.ShoppingKind).map(([kind, label]) => {
          const list = items.filter((x) => x.kind === kind).sort((a, b) => Number(a.done) - Number(b.done));
          return (
            <section key={kind}>
              <header className="flex items-center justify-between border-b pb-2">
                <h2 className="font-semibold">{label}</h2>
                <AddButton entity="shopping" iconOnly variant="ghost" size="icon" defaults={{ kind }} label={`${t.entities.shopping.add} : ${label}`} />
              </header>
              {list.length === 0 && <p className="py-3 text-sm text-muted-foreground">{t.entities.shopping.empty}</p>}
              <ul className="divide-y">
                {list.map((item) => (
                  <li key={item.id} className="flex items-center gap-1 py-1.5">
                    <DoneToggle entity="shopping" id={item.id} done={item.done} name={item.label} />
                    <p className={item.done ? "flex-1 text-muted-foreground line-through" : "flex-1"}>
                      {item.label}
                      {item.quantity && <span className="ml-2 text-sm text-muted-foreground">{item.quantity}</span>}
                    </p>
                    <ItemActions entity="shopping" item={item} name={item.label} />
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </>
  );
}

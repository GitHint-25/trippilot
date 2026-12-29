import { MapPin } from "lucide-react";
import type { ItemName } from "@/lib/entities";
import { t } from "@/lib/i18n";
import type { Item } from "./form-dialog";
import { AddButton, ItemActions } from "./item-actions";
import { EmptyState, PageHeader } from "./page-header";

type Row<T> = {
  name: string;
  /** Colonne de gauche : date ou case à cocher. */
  lead?: React.ReactNode;
  facts: (string | null | undefined | false)[];
  address?: string | null;
  notes?: string | null;
  control?: React.ReactNode;
  item: T;
};

/** Page de liste commune aux vols, hébergements, restaurants, attractions et transports. */
export function RecordPage<T extends Item>({ title, entity, rows }: { title: string; entity: ItemName; rows: Row<T>[] }) {
  return (
    <>
      <PageHeader title={title}><AddButton entity={entity} /></PageHeader>
      {rows.length === 0 ? (
        <EmptyState title={t.entities[entity].empty}><AddButton entity={entity} variant="outline" /></EmptyState>
      ) : (
        <ul className="divide-y border-y">
          {rows.map((row) => (
            <li key={row.item.id} className="flex flex-wrap items-start gap-x-5 gap-y-2 py-4 sm:flex-nowrap">
              {row.lead && <div className="shrink-0 text-sm tabular-nums sm:w-40">{row.lead}</div>}
              <div className="min-w-0 flex-1 basis-60">
                <h2 className="text-base font-semibold">{row.name}</h2>
                <p className="flex flex-wrap gap-x-3 text-sm text-muted-foreground">
                  {row.facts.filter(Boolean).map((fact) => <span key={String(fact)}>{fact}</span>)}
                </p>
                {row.address && (
                  <p className="mt-0.5 flex items-center gap-1 text-sm text-muted-foreground">
                    <MapPin aria-hidden className="size-3.5 shrink-0" />{row.address}
                  </p>
                )}
                {row.notes && <p className="mt-1.5 text-sm whitespace-pre-line">{row.notes}</p>}
              </div>
              <div className="flex items-center">
                {row.control}
                <ItemActions entity={entity} item={row.item} name={row.name} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

/** "ven. 24 janv., 09:12" sur deux lignes, avec l'arrivée en dessous. */
export function When({ from, to }: { from: string; to?: string | null }) {
  return (
    <>
      <span className="block font-semibold">{from}</span>
      {to && <span className="block text-muted-foreground">{t.common.to} {to}</span>}
    </>
  );
}

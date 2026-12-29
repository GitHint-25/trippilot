"use client";

import { Pencil, Plus, Trash2 } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import type { EntityName, ItemName } from "@/lib/entities";
import { t } from "@/lib/i18n";
import { deleteItem, type ActionResult } from "@/server/actions";
import { DialogShell, EntityDialog, type Item } from "./form-dialog";
import { useTrip } from "./trip-context";

type ButtonProps = Pick<React.ComponentProps<typeof Button>, "variant" | "size" | "className">;

/** Bouton qui ouvre le formulaire d'ajout. */
export function AddButton({
  entity, defaults, label, iconOnly, icon, ...button
}: { entity: EntityName; defaults?: Record<string, string>; label?: string; iconOnly?: boolean; icon?: React.ReactNode } & ButtonProps) {
  const [open, setOpen] = useState(false);
  const text = label ?? t.entities[entity].add;
  return (
    <>
      <Button {...button} onClick={() => setOpen(true)} aria-label={iconOnly ? text : undefined} title={iconOnly ? text : undefined}>
        {icon ?? <Plus aria-hidden />}
        {!iconOnly && text}
      </Button>
      <EntityDialog entity={entity} defaults={defaults} open={open} onOpenChange={setOpen} />
    </>
  );
}

/** Demande de confirmation avant une suppression. */
export function ConfirmDelete({
  name, run, open, onOpenChange,
}: { name: string; run: () => Promise<ActionResult>; open: boolean; onOpenChange: (open: boolean) => void }) {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState("");
  return (
    <DialogShell open={open} onOpenChange={onOpenChange} title={t.common.delete} description={t.common.confirmDelete(name)}>
      <div className="flex flex-wrap items-center justify-end gap-2 border-t px-5 py-3">
        <p role="alert" className="mr-auto text-sm text-destructive">{message}</p>
        <Button variant="ghost" onClick={() => onOpenChange(false)}>{t.common.cancel}</Button>
        <Button
          variant="destructive"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              const result = await run();
              if (!result || result.ok) onOpenChange(false);
              else setMessage(result.message);
            })
          }
        >
          {t.common.delete}
        </Button>
      </div>
    </DialogShell>
  );
}

/**
 * Boutons modifier et supprimer d'un élément. La fiche s'ouvre d'elle-même si
 * l'adresse contient ?open=<id> : c'est ainsi que la carte renvoie vers elle.
 */
export function ItemActions({ entity, item, name }: { entity: ItemName; item: Item; name: string }) {
  const trip = useTrip()!;
  const router = useRouter();
  const pathname = usePathname();
  const linked = useSearchParams().get("open") === item.id;
  const [editing, setEditing] = useState(linked);
  const [deleting, setDeleting] = useState(false);

  const onEditChange = (open: boolean) => {
    setEditing(open);
    if (!open && linked) router.replace(pathname, { scroll: false });
  };
  return (
    <div className="flex shrink-0 print:hidden">
      <Button variant="ghost" size="icon" onClick={() => setEditing(true)} aria-label={`${t.common.edit} : ${name}`} title={t.common.edit}>
        <Pencil aria-hidden className="text-muted-foreground" />
      </Button>
      <Button variant="ghost" size="icon" onClick={() => setDeleting(true)} aria-label={`${t.common.delete} : ${name}`} title={t.common.delete}>
        <Trash2 aria-hidden className="text-muted-foreground" />
      </Button>
      <EntityDialog entity={entity} item={item} open={editing} onOpenChange={onEditChange} />
      <ConfirmDelete name={name} run={() => deleteItem(entity, trip.id, item.id)} open={deleting} onOpenChange={setDeleting} />
    </div>
  );
}

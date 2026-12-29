"use client";

import { Trash2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { fieldsOf } from "@/lib/entities";
import { t } from "@/lib/i18n";
import { deleteTrip, saveTrip } from "@/server/actions";
import { EntityForm, initialValues, type Item } from "./form-dialog";
import { ConfirmDelete } from "./item-actions";

export function TripForm({ trip }: { trip: Item }) {
  const [saved, setSaved] = useState(false);
  return (
    <div className="flex flex-col gap-4 rounded-xl border pt-5" onChange={() => setSaved(false)}>
      <EntityForm
        fields={fieldsOf("trip")}
        values={initialValues("trip", trip, {})}
        submit={(form) => saveTrip(trip.id, form)}
        onDone={() => setSaved(true)}
      />
      {saved && <p role="status" className="-mt-2 px-5 pb-3 text-right text-sm text-primary">{t.settings.saved}</p>}
    </div>
  );
}

export function DeleteTripButton({ id, name }: { id: string; name: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="destructive" onClick={() => setOpen(true)}><Trash2 aria-hidden />{t.settings.danger}</Button>
      <ConfirmDelete name={name} run={() => deleteTrip(id)} open={open} onOpenChange={setOpen} />
    </>
  );
}

"use client";

import { Upload } from "lucide-react";
import { useId, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { t } from "@/lib/i18n";
import { importTrip } from "@/server/actions";
import { DialogShell } from "./trip/form-dialog";

export function ImportButton() {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();

  const load = (file: File) =>
    startTransition(async () => {
      if (file.size > 900_000) return setMessage(t.trips.importTooBig);
      const result = await importTrip(await file.text());
      if (result && !result.ok) setMessage(result.message);
    });

  return (
    <>
      <Button variant="outline" size="lg" onClick={() => { setMessage(""); setOpen(true); }}>
        <Upload aria-hidden />{t.trips.import}
      </Button>
      <DialogShell open={open} onOpenChange={setOpen} title={t.trips.import} description={t.trips.importHint}>
        <div className="grid gap-2 px-5 pb-5">
          <Label htmlFor={id}>{t.trips.importFile}</Label>
          <Input
            id={id} type="file" accept=".json,application/json" disabled={pending}
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) load(file);
            }}
          />
          {pending && <p role="status" className="text-sm text-muted-foreground">{t.trips.importing}</p>}
          {message && <p role="alert" className="text-sm text-destructive">{message}</p>}
        </div>
      </DialogShell>
    </>
  );
}

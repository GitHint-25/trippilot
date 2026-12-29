"use client";

import { useId, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { formatDay } from "@/lib/dates";
import { fieldsOf, toInput, type EntityName, type Errors, type Field } from "@/lib/entities";
import { t } from "@/lib/i18n";
import { CURRENCIES } from "@/lib/money";
import { cn } from "@/lib/utils";
import { saveItem, saveTrip, type ActionResult } from "@/server/actions";
import { useTrip } from "./trip-context";

export type Item = { id: string } & Record<string, unknown>;

/** Champ de formulaire avec étiquette, aide et message d'erreur reliés pour les lecteurs d'écran. */
export function FormField({ field, defaultValue, error }: { field: Field; defaultValue: string; error?: string }) {
  const id = useId();
  const trip = useTrip();
  const describedBy = [field.hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;
  const common = {
    id, name: field.name, defaultValue, required: field.required,
    "aria-invalid": error ? true : undefined, "aria-describedby": describedBy,
  };

  if (field.type === "checkbox") {
    return (
      <div className="col-span-2 flex items-center gap-2">
        <input id={id} name={field.name} type="checkbox" defaultChecked={defaultValue === "on"} className="size-4 accent-primary" />
        <Label htmlFor={id}>{field.label}</Label>
      </div>
    );
  }

  let options: [string, string][] | null = null;
  if (field.type === "select") options = Object.entries(field.options ?? {});
  if (field.type === "currency") options = CURRENCIES.map((c) => [c, c]);
  if (field.type === "participant")
    options = [["", t.common.unassigned], ...(trip?.participants ?? []).map((p): [string, string] => [p.id, p.name])];
  if (field.type === "day")
    options = (trip?.days ?? []).map((d, i) => [d.id, `${t.itinerary.day(i + 1)}, ${formatDay(d.date)}`]);

  const inputType = { date: "date", datetime: "datetime-local", time: "time" }[field.type as string] ?? "text";
  const numeric = field.type === "money" || field.type === "number";

  return (
    <div className={cn("grid content-start gap-1.5", field.half ? "col-span-2 sm:col-span-1" : "col-span-2")}>
      <Label htmlFor={id}>
        {field.label}
        {!field.required && <span className="font-normal text-muted-foreground">({t.common.optional})</span>}
      </Label>
      {options ? (
        <NativeSelect {...common} className="w-full">
          {options.map(([value, label]) => (
            <NativeSelectOption key={value} value={value}>{label}</NativeSelectOption>
          ))}
        </NativeSelect>
      ) : field.type === "textarea" ? (
        <Textarea {...common} rows={3} />
      ) : (
        <Input {...common} type={inputType} inputMode={numeric ? "decimal" : undefined} autoComplete="off" />
      )}
      {field.hint && <p id={`${id}-hint`} className="text-xs text-muted-foreground">{field.hint}</p>}
      {error && <p id={`${id}-error`} className="text-xs font-medium text-destructive">{error}</p>}
    </div>
  );
}

type Submit = (form: FormData) => Promise<ActionResult>;

/** Formulaire complet : envoi, attente, erreurs. La saisie est conservée en cas d'erreur. */
export function EntityForm({
  fields, values, submit, onDone, onCancel,
}: {
  fields: Field[]; values: Record<string, string>; submit: Submit; onDone?: () => void; onCancel?: () => void;
}) {
  const [errors, setErrors] = useState<Errors>({});
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();

  return (
    <form
      noValidate
      className="contents"
      onSubmit={(event) => {
        event.preventDefault();
        const form = event.currentTarget;
        const data = new FormData(form);
        startTransition(async () => {
          try {
            const result = await submit(data);
            // Une redirection (nouveau voyage) ne renvoie rien.
            if (!result || result.ok) {
              setErrors({});
              setMessage("");
              onDone?.();
              return;
            }
            setErrors(result.errors ?? {});
            setMessage(result.message);
            const first = fields.find((f) => result.errors?.[f.name]);
            if (first) form.querySelector<HTMLElement>(`[name="${first.name}"]`)?.focus();
          } catch (error) {
            // Next.js signale ses redirections par une exception : on la laisse passer.
            if (error && typeof error === "object" && "digest" in error && String(error.digest).startsWith("NEXT_")) throw error;
            setMessage(t.common.unexpected);
          }
        });
      }}
    >
      <div className="grid grid-cols-2 gap-x-3 gap-y-4 overflow-y-auto px-5 py-1">
        {fields.map((field) => (
          <FormField key={field.name} field={field} defaultValue={values[field.name] ?? ""} error={errors[field.name]} />
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-end gap-2 border-t px-5 py-3">
        <p role="alert" className="mr-auto text-sm text-destructive">{message}</p>
        {onCancel && <Button type="button" variant="ghost" onClick={onCancel}>{t.common.cancel}</Button>}
        <Button type="submit" disabled={pending}>{pending ? t.common.saving : t.common.save}</Button>
      </div>
    </form>
  );
}

export function DialogShell({
  open, onOpenChange, title, description, children,
}: {
  open: boolean; onOpenChange: (open: boolean) => void; title: string; description?: string; children: React.ReactNode;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="flex max-h-[calc(100dvh-2rem)] flex-col gap-3 p-0 pt-5 sm:max-w-lg"
        {...(description ? {} : { "aria-describedby": undefined })}
      >
        <div className="grid gap-1.5 px-5">
          <DialogTitle className="text-lg">{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </div>
        {children}
      </DialogContent>
    </Dialog>
  );
}

/** Valeurs de départ d'un formulaire : l'élément à modifier, sinon des valeurs par défaut utiles. */
export function initialValues(entity: EntityName, item: Item | null, defaults: Record<string, string>) {
  return Object.fromEntries(
    fieldsOf(entity).map((f) => [f.name, item ? toInput(f, item[f.name]) : (defaults[f.name] ?? f.initial ?? "")]),
  );
}

/** Fenêtre d'ajout ou de modification, valable pour tous les types d'éléments. */
export function EntityDialog({
  entity, item = null, defaults = {}, open, onOpenChange,
}: {
  entity: EntityName; item?: Item | null; defaults?: Record<string, string>;
  open: boolean; onOpenChange: (open: boolean) => void;
}) {
  const trip = useTrip();
  const base: Record<string, string> = trip
    ? { currency: trip.currency, date: new Date().toLocaleDateString("sv-SE"), dayId: trip.days[0]?.id ?? "" }
    : {};
  const submit: Submit = (form) =>
    entity === "trip" ? saveTrip(item?.id ?? null, form) : saveItem(entity, trip!.id, item?.id ?? null, form);

  return (
    <DialogShell open={open} onOpenChange={onOpenChange} title={item ? t.common.edit : t.entities[entity].add}>
      <EntityForm
        fields={fieldsOf(entity)}
        values={initialValues(entity, item, { ...base, ...defaults })}
        submit={submit}
        onDone={() => onOpenChange(false)}
        onCancel={() => onOpenChange(false)}
      />
    </DialogShell>
  );
}

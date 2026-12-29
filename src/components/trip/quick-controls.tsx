"use client";

import { Check, Heart } from "lucide-react";
import { useOptimistic, useState, useTransition } from "react";
import type { ItemName } from "@/lib/entities";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { quickUpdate } from "@/server/actions";
import { useTrip } from "./trip-context";

/** Affiche la nouvelle valeur tout de suite ; revient en arrière si l'enregistrement échoue. */
function useQuickUpdate<T extends string | boolean>(entity: ItemName, id: string, value: T) {
  const trip = useTrip()!;
  const [current, setCurrent] = useOptimistic(value);
  const [failed, setFailed] = useState(false);
  const [, startTransition] = useTransition();
  const update = (next: T) =>
    startTransition(async () => {
      setCurrent(next);
      const result = await quickUpdate(entity, trip.id, id, next).catch(() => null);
      setFailed(!result?.ok);
    });
  return { current, update, failed };
}

const Failure = () => <span role="alert" className="text-xs text-destructive">{t.common.unexpected}</span>;

const TONES: Record<string, string> = {
  PLANNED: "bg-muted text-foreground",
  TODO: "bg-muted text-foreground",
  BOOKED: "bg-[#e4effc] text-[#174f91]",
  IN_PROGRESS: "bg-[#fdf0d3] text-[#6f4a00]",
  DONE: "bg-[#dff3e6] text-[#125c33]",
};

export function StatusSelect({
  entity, id, value, options, name,
}: { entity: "todo" | "activity"; id: string; value: string; options: Record<string, string>; name: string }) {
  const { current, update, failed } = useQuickUpdate(entity, id, value);
  return (
    <>
      <select
        aria-label={`${t.fields.status} : ${name}`}
        value={current}
        onChange={(e) => update(e.target.value)}
        className={cn(
          "h-7 cursor-pointer rounded-full border-0 px-2.5 text-xs font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50 print:appearance-none",
          TONES[current],
        )}
      >
        {Object.entries(options).map(([key, label]) => (
          <option key={key} value={key} className="bg-background text-foreground">{label}</option>
        ))}
      </select>
      {failed && <Failure />}
    </>
  );
}

/** Case à cocher ronde. Pour une tâche, elle bascule entre "à faire" et "terminé". */
export function DoneToggle({
  entity, id, done, name,
}: { entity: "todo" | "shopping" | "attraction"; id: string; done: boolean; name: string }) {
  const { current, update, failed } = useQuickUpdate<string | boolean>(
    entity, id, entity === "todo" ? (done ? "DONE" : "TODO") : done,
  );
  const checked = current === true || current === "DONE";
  return (
    <>
      <button
        type="button"
        role="checkbox"
        aria-checked={checked}
        aria-label={name}
        onClick={() => update(entity === "todo" ? (checked ? "TODO" : "DONE") : !checked)}
        className="grid size-8 shrink-0 place-items-center rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <span
          className={cn(
            "grid size-5 place-items-center rounded-full border-[1.5px] transition-colors",
            checked ? "border-primary bg-primary text-primary-foreground" : "border-muted-foreground/60 hover:border-primary",
          )}
        >
          {checked && <Check aria-hidden className="size-3.5" strokeWidth={3} />}
        </span>
      </button>
      {failed && <Failure />}
    </>
  );
}

export function FavoriteToggle({ id, favorite, name }: { id: string; favorite: boolean; name: string }) {
  const { current, update, failed } = useQuickUpdate("restaurant", id, favorite);
  return (
    <>
      <button
        type="button"
        aria-pressed={current}
        aria-label={`${t.fields.favorite} : ${name}`}
        title={t.fields.favorite}
        onClick={() => update(!current)}
        className="grid size-8 shrink-0 place-items-center rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <Heart aria-hidden className={cn("size-4.5", current ? "fill-[#c94f12] text-[#c94f12]" : "text-muted-foreground")} />
      </button>
      {failed && <Failure />}
    </>
  );
}

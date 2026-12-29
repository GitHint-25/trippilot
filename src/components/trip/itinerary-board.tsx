"use client";

import {
  closestCorners, DndContext, KeyboardSensor, PointerSensor, useDroppable, useSensor, useSensors, type DragEndEvent,
} from "@dnd-kit/core";
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ArrowDown, ArrowUp, GripVertical, Map as MapIcon, MapPin } from "lucide-react";
import Link from "next/link";
import { useOptimistic, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import type { Activity } from "@/generated/prisma/browser";
import { formatDay, formatShort } from "@/lib/dates";
import { t } from "@/lib/i18n";
import { formatMoney } from "@/lib/money";
import { isChronological } from "@/lib/order";
import { cn } from "@/lib/utils";
import { moveActivity, sortDay, type ActionResult } from "@/server/actions";
import { AddButton, ItemActions } from "./item-actions";
import { StatusSelect } from "./quick-controls";
import { useTrip } from "./trip-context";

type Day = { id: string; date: string; items: Activity[] };
type Move = { id: string; dayId: string; index: number };

const DOT: Record<string, string> = {
  VISIT: "bg-[var(--kind-attraction)]",
  BOOKED: "bg-[var(--kind-activity)]",
  RESTAURANT: "bg-[var(--kind-restaurant)]",
  TRANSPORT: "bg-foreground",
  FREE: "border-2 border-muted-foreground bg-background",
  NOTE: "bg-muted-foreground",
};

function applyMove(days: Day[], { id, dayId, index }: Move): Day[] {
  const item = days.flatMap((d) => d.items).find((a) => a.id === id);
  if (!item) return days;
  return days.map((day) => {
    const items = day.items.filter((a) => a.id !== id);
    return { ...day, items: day.id === dayId ? items.toSpliced(index, 0, { ...item, dayId }) : items };
  });
}

function ActivityRow({ item, index, last, onMove }: { item: Activity; index: number; last: boolean; onMove: (index: number) => void }) {
  const trip = useTrip()!;
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: item.id });
  const place = item.placeName || item.address;
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn("group relative flex gap-3 bg-background py-3 sm:gap-4", isDragging && "z-10 rounded-lg shadow-lg")}
    >
      <div className="w-12 shrink-0 pt-0.5 text-right text-sm tabular-nums">
        <span className="font-semibold">{item.startTime ?? ""}</span>
        {item.endTime && <span className="block text-muted-foreground">{item.endTime}</span>}
        {!item.startTime && <span className="sr-only">{t.itinerary.allDay}</span>}
      </div>
      {/* Ligne du temps : un trait continu et un point par activité. */}
      <div aria-hidden className="relative w-3 shrink-0">
        {!(index === 0 && last) && <span className={cn("absolute left-[5px] w-0.5 bg-border", index === 0 ? "top-3" : "-top-3", last ? "h-5" : "-bottom-3")} />}
        <span className={cn("absolute top-1.5 size-3 rounded-full ring-3 ring-background", DOT[item.type])} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h3 className="font-sans font-medium">{item.title}</h3>
          <StatusSelect entity="activity" id={item.id} value={item.status} options={t.enums.ActivityStatus} name={item.title} />
        </div>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-3 text-sm text-muted-foreground">
          <span>{t.enums.ActivityType[item.type]}</span>
          {place && <span className="flex items-center gap-1"><MapPin aria-hidden className="size-3.5" />{place}</span>}
          {item.costCents !== null && <span>{t.itinerary.estimated} : {formatMoney(item.costCents, trip.currency)}</span>}
        </p>
        {item.notes && <p className="mt-1 line-clamp-2 text-sm whitespace-pre-line">{item.notes}</p>}
      </div>
      <div className="flex shrink-0 flex-col items-end sm:flex-row sm:items-start">
        <div className="flex">
          <Button variant="ghost" size="icon" disabled={index === 0} onClick={() => onMove(index - 1)} aria-label={`${t.itinerary.up} : ${item.title}`} title={t.itinerary.up}>
            <ArrowUp aria-hidden className="text-muted-foreground" />
          </Button>
          <Button variant="ghost" size="icon" disabled={last} onClick={() => onMove(index + 1)} aria-label={`${t.itinerary.down} : ${item.title}`} title={t.itinerary.down}>
            <ArrowDown aria-hidden className="text-muted-foreground" />
          </Button>
        </div>
        <div className="flex">
          <ItemActions entity="activity" item={item} name={item.title} />
          <button
            ref={setActivatorNodeRef}
            {...attributes}
            {...listeners}
            aria-label={`${t.itinerary.drag} : ${item.title}`}
            title={t.itinerary.drag}
            className="grid size-8 cursor-grab touch-none place-items-center rounded-lg text-muted-foreground outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 active:cursor-grabbing"
          >
            <GripVertical aria-hidden className="size-4" />
          </button>
        </div>
      </div>
    </li>
  );
}

function DaySection({ day, number, onMove, onSort }: { day: Day; number: number; onMove: (move: Move) => void; onSort: () => void }) {
  const trip = useTrip()!;
  const { setNodeRef, isOver } = useDroppable({ id: day.id });
  return (
    <section id={`jour-${number}`} aria-labelledby={`titre-${number}`} className="border-t pt-5">
      <header className="mb-1 flex flex-wrap items-center gap-x-3 gap-y-1">
        <h2 id={`titre-${number}`} className="text-lg font-semibold">
          {t.itinerary.day(number)}
          <span className="ml-2 font-sans text-base font-normal text-muted-foreground">{formatDay(day.date)}</span>
        </h2>
        <div className="ml-auto flex">
          {day.items.some((a) => a.lat !== null) && (
            <Button variant="ghost" size="sm" asChild>
              <Link href={`/trips/${trip.id}/map?day=${day.id}`}><MapIcon aria-hidden />{t.itinerary.showMap}</Link>
            </Button>
          )}
          <AddButton entity="activity" defaults={{ dayId: day.id }} variant="ghost" size="sm" label={t.common.add} />
        </div>
      </header>
      {!isChronological(day.items) && (
        <p className="mb-1 flex flex-wrap items-center gap-2 text-sm text-[#6f4a00]">
          {t.itinerary.outOfOrder}
          <Button variant="outline" size="sm" onClick={onSort}>{t.itinerary.sort}</Button>
        </p>
      )}
      <SortableContext items={day.items.map((a) => a.id)} strategy={verticalListSortingStrategy}>
        <ol ref={setNodeRef} className={cn("min-h-14 rounded-lg", isOver && "bg-accent")}>
          {day.items.length === 0 && <li className="py-4 pl-16 text-sm text-muted-foreground">{t.itinerary.empty}</li>}
          {day.items.map((item, index) => (
            <ActivityRow
              key={item.id} item={item} index={index} last={index === day.items.length - 1}
              onMove={(to) => onMove({ id: item.id, dayId: day.id, index: to })}
            />
          ))}
        </ol>
      </SortableContext>
    </section>
  );
}

export function ItineraryBoard({ days: saved }: { days: Day[] }) {
  const trip = useTrip()!;
  const [days, optimisticMove] = useOptimistic(saved, applyMove);
  const [error, setError] = useState("");
  const [, startTransition] = useTransition();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const run = (action: () => Promise<ActionResult>, move?: Move) =>
    startTransition(async () => {
      if (move) optimisticMove(move);
      const result = await action().catch(() => null);
      setError(result?.ok ? "" : (result?.message ?? t.common.unexpected));
    });
  const onMove = (move: Move) => run(() => moveActivity(trip.id, move.id, move.dayId, move.index), move);

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || over.id === active.id) return;
    const target = days.find((d) => d.id === over.id || d.items.some((a) => a.id === over.id));
    if (!target) return;
    const at = target.items.findIndex((a) => a.id === over.id);
    onMove({ id: String(active.id), dayId: target.id, index: at === -1 ? target.items.length : at });
  };

  return (
    <>
      <nav aria-label={t.itinerary.jump} className="sticky top-0 z-20 -mx-4 mb-6 flex gap-1 overflow-x-auto bg-background px-4 py-2 [scrollbar-width:none] sm:-mx-8 sm:px-8">
        {days.map((day, i) => (
          <a key={day.id} href={`#jour-${i + 1}`} className="shrink-0 rounded-lg border px-3 py-1.5 text-center text-sm hover:border-primary hover:text-primary">
            {formatShort(day.date)}
          </a>
        ))}
      </nav>
      <p className="mb-4 text-sm text-muted-foreground">{t.itinerary.hint}</p>
      {error && <p role="alert" className="mb-4 text-sm text-destructive">{error}</p>}
      <DndContext id="itinerary" sensors={sensors} collisionDetection={closestCorners} onDragEnd={onDragEnd}>
        <div className="grid gap-6">
          {days.map((day, i) => (
            <DaySection key={day.id} day={day} number={i + 1} onMove={onMove} onSort={() => run(() => sortDay(trip.id, day.id))} />
          ))}
        </div>
      </DndContext>
    </>
  );
}

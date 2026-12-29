"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useId, useMemo, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { formatShort } from "@/lib/dates";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { locateMissing } from "@/server/actions";
import { useTrip } from "./trip-context";

export type PointKind = keyof typeof t.map.kinds;
export type MapPoint = {
  id: string; kind: PointKind; name: string; detail: string; dayId: string | null; lat: number; lon: number; href: string;
};
type Missing = { id: string; name: string; hasAddress: boolean; href: string };

// Leaflet a besoin du navigateur : la carte n'est pas rendue côté serveur.
const MapView = dynamic(() => import("./map-view"), {
  ssr: false,
  loading: () => <div className="h-full animate-pulse bg-muted" />,
});

const KINDS = Object.keys(t.map.kinds) as PointKind[];

export function MapExplorer({ points, missing, initialDay }: { points: MapPoint[]; missing: Missing[]; initialDay: string }) {
  const trip = useTrip()!;
  const dayId = useId();
  const [day, setDay] = useState(initialDay);
  const [hidden, setHidden] = useState<PointKind[]>([]);
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();

  // Avec un jour choisi, seules ses activités restent, dans l'ordre de la journée.
  const visible = useMemo(
    () => points.filter((p) => !hidden.includes(p.kind) && (p.kind !== "activity" || !day || p.dayId === day)),
    [points, hidden, day],
  );
  const route = useMemo(() => (day ? visible.filter((p) => p.kind === "activity") : []), [visible, day]);

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <div className="flex items-center gap-2">
          <label htmlFor={dayId} className="text-sm">{t.map.route}</label>
          <NativeSelect id={dayId} value={day} onChange={(e) => setDay(e.target.value)}>
            <NativeSelectOption value="">{t.map.allDays}</NativeSelectOption>
            {trip.days.map((d, i) => (
              <NativeSelectOption key={d.id} value={d.id}>{t.itinerary.day(i + 1)}, {formatShort(d.date)}</NativeSelectOption>
            ))}
          </NativeSelect>
        </div>
        <div role="group" aria-label={t.map.show} className="flex flex-wrap gap-1.5">
          {KINDS.map((kind) => {
            const shown = !hidden.includes(kind);
            return (
              <button
                key={kind}
                type="button"
                aria-pressed={shown}
                onClick={() => setHidden(shown ? [...hidden, kind] : hidden.filter((k) => k !== kind))}
                className={cn(
                  "flex h-8 items-center gap-2 rounded-full border px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                  shown ? "bg-background" : "bg-muted text-muted-foreground line-through",
                )}
              >
                <span aria-hidden className="size-2.5 rounded-full" style={{ background: shown ? `var(--kind-${kind})` : "var(--input)" }} />
                {t.map.kinds[kind]}
              </button>
            );
          })}
        </div>
      </div>

      {day && route.length < 2 && <p className="text-sm text-muted-foreground">{t.map.routeEmpty}</p>}

      <div role="region" aria-label={t.map.label} className="h-[62vh] min-h-80 overflow-hidden rounded-xl border">
        <MapView points={visible} route={route} />
      </div>

      {visible.length === 0 && <p className="text-sm text-muted-foreground">{t.map.empty}</p>}
      {message && <p role="status" className="text-sm">{message}</p>}
      {missing.length > 0 && (
        <section className="rounded-xl bg-muted p-4 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-sans font-medium">{t.map.missing(missing.length)}</h2>
            {missing.some((x) => x.hasAddress) && (
              <Button
                size="sm" variant="outline" disabled={pending}
                onClick={() =>
                  startTransition(async () => {
                    const result = await locateMissing(trip.id).catch(() => null);
                    setMessage(result?.message ?? t.common.unexpected);
                  })
                }
              >
                {pending ? t.map.locating : t.map.locate}
              </Button>
            )}
          </div>
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
            {missing.map((x) => (
              <li key={x.id}>
                <Link href={x.href} className="text-primary hover:underline">{x.name}</Link>
                {!x.hasAddress && <span className="text-muted-foreground"> ({t.map.noAddress})</span>}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

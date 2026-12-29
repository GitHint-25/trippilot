"use client";

import {
  BedDouble, CalendarDays, Landmark, LayoutDashboard, ListTodo, Map, Menu, Plane, Settings, ShoppingBasket,
  TrainFront, UtensilsCrossed, Wallet, ArrowLeft, type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { useTrip } from "./trip-context";

const GROUPS: [path: string, label: string, icon: LucideIcon][][] = [
  [
    ["", t.nav.overview, LayoutDashboard],
    ["/itinerary", t.nav.itinerary, CalendarDays],
    ["/map", t.nav.map, Map],
    ["/todo", t.nav.todo, ListTodo],
    ["/budget", t.nav.budget, Wallet],
    ["/shopping", t.nav.shopping, ShoppingBasket],
  ],
  [
    ["/flights", t.nav.flights, Plane],
    ["/accommodations", t.nav.accommodations, BedDouble],
    ["/restaurants", t.nav.restaurants, UtensilsCrossed],
    ["/attractions", t.nav.attractions, Landmark],
    ["/transports", t.nav.transports, TrainFront],
  ],
  [["/settings", t.nav.settings, Settings]],
];

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const trip = useTrip()!;
  const pathname = usePathname();
  const root = `/trips/${trip.id}`;
  return (
    <nav aria-label={t.nav.main} className="flex flex-col gap-4">
      <Link href="/" onClick={onNavigate} className="flex items-center gap-2 px-2.5 py-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft aria-hidden className="size-4" />
        {t.nav.trips}
      </Link>
      <p className="px-2.5 font-heading text-lg leading-tight font-semibold">{trip.title}</p>
      {GROUPS.map((group, i) => (
        <ul key={i} className={cn("grid gap-0.5", i > 0 && "border-t pt-4")}>
          {group.map(([path, label, Icon]) => {
            const active = pathname === root + path;
            return (
              <li key={path}>
                <Link
                  href={root + path}
                  onClick={onNavigate}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                    active ? "bg-primary font-medium text-primary-foreground" : "hover:bg-accent",
                  )}
                >
                  <Icon aria-hidden className={cn("size-4", !active && "text-muted-foreground")} />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      ))}
    </nav>
  );
}

export function Sidebar() {
  return (
    <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 overflow-y-auto border-r bg-sidebar p-4 lg:block print:hidden">
      <NavLinks />
    </aside>
  );
}

/** Sur mobile et tablette, la navigation s'ouvre depuis une barre en haut de l'écran. */
export function MobileBar() {
  const trip = useTrip()!;
  const [open, setOpen] = useState(false);
  return (
    <div className="flex items-center gap-2 border-b bg-sidebar px-3 py-2 lg:hidden print:hidden">
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <Button variant="ghost" size="icon-lg" aria-label={t.nav.menu}><Menu aria-hidden className="size-5" /></Button>
        </SheetTrigger>
        <SheetContent side="left" className="overflow-y-auto p-4" aria-describedby={undefined}>
          <SheetTitle className="sr-only">{t.nav.main}</SheetTitle>
          <NavLinks onNavigate={() => setOpen(false)} />
        </SheetContent>
      </Sheet>
      <span className="truncate font-heading font-semibold">{trip.title}</span>
    </div>
  );
}

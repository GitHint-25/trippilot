"use client";

import { usePathname } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import { t } from "@/lib/i18n";

const SECTIONS = [
  "", "/itinerary", "/map", "/todo", "/budget", "/shopping", "/flights",
  "/accommodations", "/restaurants", "/attractions", "/transports",
];

const subscribe = (notify: () => void) => {
  window.addEventListener("online", notify);
  window.addEventListener("offline", notify);
  return () => {
    window.removeEventListener("online", notify);
    window.removeEventListener("offline", notify);
  };
};

/**
 * Consultation hors ligne : quand un voyage est ouvert, ses pages sont copiées
 * dans le navigateur. Actif seulement en production (npm run build puis start).
 */
export function OfflineSupport() {
  const online = useSyncExternalStore(subscribe, () => navigator.onLine, () => true);
  const tripId = usePathname().match(/^\/trips\/([^/]+)/)?.[1];

  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker
      .register("/sw.js")
      .then(() => navigator.serviceWorker.ready)
      .then((registration) => {
        const pages = ["/", ...(tripId ? SECTIONS.map((s) => `/trips/${tripId}${s}`) : [])];
        registration.active?.postMessage({ type: "save-pages", pages });
      })
      .catch((error) => console.warn("Mode hors ligne indisponible :", error));
  }, [tripId]);

  if (online) return null;
  return (
    <p role="status" className="sticky top-0 z-40 bg-[#fdf0d3] px-4 py-2 text-center text-sm text-[#5b3d00] print:hidden">
      {t.offline.banner}
    </p>
  );
}

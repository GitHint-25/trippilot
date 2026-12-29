"use client";

import { createContext, useContext } from "react";

export type TripInfo = {
  id: string;
  title: string;
  currency: string;
  startDate: string;
  participants: { id: string; name: string }[];
  days: { id: string; date: string }[];
};

const TripContext = createContext<TripInfo | null>(null);

export function TripProvider({ trip, children }: { trip: TripInfo; children: React.ReactNode }) {
  return <TripContext.Provider value={trip}>{children}</TripContext.Provider>;
}

/** Informations du voyage affiché ; null hors d'un voyage (page d'accueil). */
export const useTrip = () => useContext(TripContext);

import "server-only";
import { notFound } from "next/navigation";
import { cache } from "react";
import { db } from "./db";

// `cache` évite de relire les mêmes données quand le gabarit et la page les demandent tous les deux.

export const listTrips = () =>
  db().trip.findMany({
    orderBy: { startDate: "asc" },
    include: { participants: { select: { id: true, name: true } } },
  });

export const getTrip = cache(async (tripId: string) => {
  const trip = await db().trip.findUnique({
    where: { id: tripId },
    include: {
      participants: { orderBy: { name: "asc" }, select: { id: true, name: true } },
      days: { orderBy: { date: "asc" }, select: { id: true, date: true } },
    },
  });
  if (!trip) notFound();
  return trip;
});

export const getTodos = cache((tripId: string) =>
  db().todoItem.findMany({ where: { tripId }, orderBy: [{ dueDate: { sort: "asc", nulls: "last" } }, { createdAt: "asc" }] }),
);

export const getActivities = cache((tripId: string) =>
  db().activity.findMany({ where: { tripId }, orderBy: [{ day: { date: "asc" } }, { position: "asc" }] }),
);

export const getExpenses = (tripId: string) =>
  db().expense.findMany({ where: { tripId }, orderBy: [{ date: "desc" }, { id: "desc" }] });
export const getCategoryBudgets = (tripId: string) => db().categoryBudget.findMany({ where: { tripId } });
export const getShopping = (tripId: string) =>
  db().shoppingItem.findMany({ where: { tripId }, orderBy: { createdAt: "asc" } });
export const getFlights = (tripId: string) => db().flight.findMany({ where: { tripId }, orderBy: { departureAt: "asc" } });
export const getAccommodations = (tripId: string) =>
  db().accommodation.findMany({ where: { tripId }, orderBy: { checkIn: "asc" } });
export const getRestaurants = (tripId: string) =>
  db().restaurant.findMany({
    where: { tripId },
    orderBy: [{ reservationAt: { sort: "asc", nulls: "last" } }, { favorite: "desc" }, { name: "asc" }],
  });
export const getAttractions = (tripId: string) =>
  db().attraction.findMany({ where: { tripId }, orderBy: [{ done: "asc" }, { name: "asc" }] });
export const getTransports = (tripId: string) =>
  db().transportSegment.findMany({ where: { tripId }, orderBy: { departureAt: { sort: "asc", nulls: "last" } } });

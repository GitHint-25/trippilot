import "dotenv/config";
import { PrismaLibSql } from "@prisma/adapter-libsql";
import { Prisma, PrismaClient } from "../src/generated/prisma/client";
import { addDays, dateRange } from "../src/lib/dates";
import { databaseUrl } from "../src/lib/hosting";

// Voyage de démonstration. Les dates sont calculées depuis aujourd'hui pour
// que la démo reste toujours "à venir". Ne touche jamais aux voyages existants.

const DEMO_ID = "demo-japon";
const db = new PrismaClient({
  adapter: new PrismaLibSql({
    url: databaseUrl(process.env),
    authToken: process.env.TURSO_AUTH_TOKEN,
  }),
});

async function main() {
  if (await db.trip.findUnique({ where: { id: DEMO_ID } })) {
    console.log("Le voyage de démo existe déjà : rien à faire.");
    return;
  }
  const start = addDays(new Date().toISOString().slice(0, 10), 24);
  const day = (n: number) => addDays(start, n - 1); // day(1) = premier jour
  const end = day(9);
  const tripId = DEMO_ID;

  await db.trip.create({
    data: {
      id: tripId,
      title: "Japon en hiver",
      destinations: "Tokyo, Kyoto, Osaka",
      startDate: start,
      endDate: end,
      budgetCents: 540000,
      currency: "EUR",
      notes:
        "Premier voyage au Japon, à trois. Rythme tranquille : deux visites par jour au maximum.\n" +
        "Léa est végétarienne. Prévoir du liquide pour les petits restaurants.",
      days: { create: dateRange(start, end).map((date) => ({ date })) },
      participants: {
        create: [
          { id: "demo-camille", name: "Camille" },
          { id: "demo-lea", name: "Léa" },
          { id: "demo-samir", name: "Samir" },
        ],
      },
      categoryBudgets: {
        create: [
          { category: "LODGING", amountCents: 150000 },
          { category: "TRANSPORT", amountCents: 250000 },
          { category: "FOOD", amountCents: 80000 },
          { category: "ACTIVITIES", amountCents: 40000 },
          { category: "MISC", amountCents: 20000 },
        ],
      },
    },
  });

  const days = await db.itineraryDay.findMany({ where: { tripId }, orderBy: { date: "asc" } });
  type NewActivity = Omit<Prisma.ActivityCreateManyInput, "tripId" | "dayId" | "position">;
  const plan: NewActivity[][] = [
    [
      { title: "Vol vers Tokyo", type: "TRANSPORT", status: "BOOKED", startTime: "10:55", placeName: "Paris-Charles-de-Gaulle", notes: "Être à l'aéroport à 8 h." },
    ],
    [
      { title: "Arrivée et trajet vers Asakusa", type: "TRANSPORT", startTime: "07:30", endTime: "10:00", placeName: "Aéroport de Haneda", lat: 35.5494, lon: 139.7798 },
      { title: "Temple Senso-ji", type: "VISIT", startTime: "14:00", endTime: "15:30", placeName: "Senso-ji", address: "2-3-1 Asakusa, Taito, Tokyo", lat: 35.7148, lon: 139.7967 },
      { title: "Dîner léger près de l'hôtel", type: "RESTAURANT", startTime: "19:00", placeName: "Asakusa", lat: 35.7119, lon: 139.7983, notes: "Se coucher tôt, décalage horaire." },
    ],
    [
      { title: "Sanctuaire Meiji", type: "VISIT", startTime: "09:30", endTime: "11:00", placeName: "Meiji-jingu", lat: 35.6764, lon: 139.6993 },
      { title: "Balade à Harajuku", type: "FREE", startTime: "11:15", placeName: "Harajuku", lat: 35.6702, lon: 139.7027 },
      { title: "Shibuya Sky au coucher du soleil", type: "BOOKED", status: "BOOKED", startTime: "16:20", endTime: "17:40", placeName: "Shibuya Scramble Square", lat: 35.6585, lon: 139.7022, costCents: 4200, notes: "Billets sur le téléphone de Samir." },
    ],
    [
      { title: "Musée national de Tokyo", type: "VISIT", startTime: "10:00", endTime: "12:30", placeName: "Parc d'Ueno", lat: 35.7188, lon: 139.7765, costCents: 1900 },
      { title: "Acheter les bentos pour le train", type: "NOTE", notes: "Gare de Tokyo, étage inférieur." },
    ],
    [
      { title: "Shinkansen vers Kyoto", type: "TRANSPORT", status: "BOOKED", startTime: "09:12", endTime: "11:27", placeName: "Gare de Tokyo", lat: 35.6812, lon: 139.7671 },
      { title: "Fushimi Inari", type: "VISIT", startTime: "15:00", endTime: "17:30", placeName: "Fushimi Inari-taisha", lat: 34.9671, lon: 135.7727 },
    ],
    [
      { title: "Forêt de bambous d'Arashiyama", type: "VISIT", startTime: "08:30", endTime: "10:30", placeName: "Arashiyama", lat: 35.0170, lon: 135.6713 },
      { title: "Pavillon d'or", type: "VISIT", startTime: "13:30", endTime: "14:45", placeName: "Kinkaku-ji", lat: 35.0394, lon: 135.7292, costCents: 900 },
      { title: "Cérémonie du thé", type: "BOOKED", status: "BOOKED", startTime: "16:30", endTime: "17:30", placeName: "Gion", lat: 35.0037, lon: 135.7751, costCents: 7500 },
    ],
    [
      { title: "Train pour Osaka", type: "TRANSPORT", startTime: "10:00", endTime: "10:30", placeName: "Gare de Kyoto", lat: 34.9858, lon: 135.7588 },
      { title: "Château d'Osaka", type: "VISIT", startTime: "14:00", endTime: "16:00", placeName: "Château d'Osaka", lat: 34.6873, lon: 135.5262, costCents: 1100 },
      { title: "Street food à Dotonbori", type: "RESTAURANT", startTime: "19:00", placeName: "Dotonbori", lat: 34.6687, lon: 135.5013 },
    ],
    [],
    [
      { title: "Vol retour", type: "TRANSPORT", status: "BOOKED", startTime: "11:20", placeName: "Aéroport du Kansai", lat: 34.4320, lon: 135.2304 },
    ],
  ];
  await db.activity.createMany({
    data: plan.flatMap((items, d) => items.map((item, position) => ({ ...item, tripId, dayId: days[d].id, position }))),
  });

  await db.todoItem.createMany({
    data: [
      { tripId, title: "Vérifier la validité des passeports", stage: "BEFORE", status: "DONE", assigneeId: "demo-camille" },
      { tripId, title: "Souscrire l'assurance voyage", stage: "BEFORE", status: "IN_PROGRESS", dueDate: addDays(start, -14), assigneeId: "demo-samir" },
      { tripId, title: "Commander des yens", stage: "BEFORE", dueDate: addDays(start, -7), assigneeId: "demo-lea" },
      { tripId, title: "Acheter une eSIM", description: "10 Go suffisent pour neuf jours.", stage: "BEFORE", dueDate: addDays(start, -3) },
      { tripId, title: "S'enregistrer pour le vol retour", stage: "DURING", dueDate: day(8), assigneeId: "demo-camille" },
      { tripId, title: "Réserver le dîner à Kyoto", stage: "DURING", dueDate: day(4), assigneeId: "demo-lea" },
      { tripId, title: "Faire les comptes entre nous", stage: "AFTER", dueDate: addDays(end, 7), assigneeId: "demo-samir" },
      { tripId, title: "Trier et partager les photos", stage: "AFTER" },
    ],
  });

  const before = addDays(new Date().toISOString().slice(0, 10), -20);
  await db.expense.createMany({
    data: [
      { tripId, date: before, amountCents: 189000, currency: "EUR", category: "TRANSPORT", paidById: "demo-camille", note: "Billets d'avion, 3 personnes", tag: "vol" },
      { tripId, date: addDays(before, 2), amountCents: 62000, currency: "EUR", category: "LODGING", paidById: "demo-lea", note: "Acompte hôtel Asakusa", tag: "hôtel" },
      { tripId, date: addDays(before, 5), amountCents: 4170000, currency: "JPY", exchangeRate: 0.0061, category: "TRANSPORT", paidById: "demo-samir", note: "Shinkansen Tokyo-Kyoto", tag: "train" },
      { tripId, date: addDays(before, 8), amountCents: 660000, currency: "JPY", exchangeRate: 0.0061, category: "ACTIVITIES", paidById: "demo-samir", note: "Billets Shibuya Sky" },
      { tripId, date: addDays(before, 12), amountCents: 2490, currency: "EUR", category: "MISC", paidById: "demo-lea", note: "Adaptateurs de prise" },
    ],
  });

  await db.shoppingItem.createMany({
    data: [
      { tripId, label: "Adaptateurs type A", quantity: "2", kind: "TO_BUY", done: true },
      { tripId, label: "Chaufferettes", quantity: "1 boîte", kind: "TO_BUY" },
      { tripId, label: "Cadeaux pour les hôtes", kind: "TO_BUY" },
      { tripId, label: "Passeports", quantity: "3", kind: "TO_PACK" },
      { tripId, label: "Batterie externe", kind: "TO_PACK" },
      { tripId, label: "Chaussures faciles à enlever", quantity: "3 paires", kind: "TO_PACK" },
    ],
  });

  await db.flight.createMany({
    data: [
      { tripId, airline: "Compagnie Démo", number: "DM 274", departureAirport: "Paris CDG", arrivalAirport: "Tokyo HND", departureAt: `${day(1)}T10:55`, arrivalAt: `${day(2)}T07:30`, pnr: "DEMO12", notes: "Un bagage en soute par personne." },
      { tripId, airline: "Compagnie Démo", number: "DM 291", departureAirport: "Osaka KIX", arrivalAirport: "Paris CDG", departureAt: `${day(9)}T11:20`, arrivalAt: `${day(9)}T18:15`, pnr: "DEMO12" },
    ],
  });
  await db.accommodation.createMany({
    data: [
      { tripId, name: "Hôtel Asakusa (démo)", address: "Asakusa, Taito, Tokyo", lat: 35.7106, lon: 139.7966, checkIn: day(2), checkOut: day(5), priceCents: 62000, bookingRef: "DEMO-4821" },
      { tripId, name: "Ryokan Gion (démo)", address: "Gion, Higashiyama, Kyoto", lat: 35.0031, lon: 135.7780, checkIn: day(5), checkOut: day(7), priceCents: 48000, bookingRef: "DEMO-7730", notes: "Arrivée avant 18 h pour le dîner." },
      { tripId, name: "Hôtel Namba (démo)", address: "Namba, Chuo, Osaka", lat: 34.6659, lon: 135.5010, checkIn: day(7), checkOut: day(9), priceCents: 31000 },
    ],
  });
  await db.restaurant.createMany({
    data: [
      { tripId, name: "Shojin ryori à Kyoto", address: "Higashiyama, Kyoto", lat: 34.9985, lon: 135.7803, favorite: true, reservationAt: `${day(6)}T19:30`, notes: "Menu végétarien pour Léa." },
      { tripId, name: "Comptoir à ramen d'Ueno", address: "Ueno, Tokyo", lat: 35.7090, lon: 139.7745, notes: "Pas de réservation, y aller avant midi." },
    ],
  });
  await db.attraction.createMany({
    data: [
      { tripId, name: "Tokyo Skytree", address: "1-1-2 Oshiage, Sumida, Tokyo", lat: 35.7101, lon: 139.8107 },
      { tripId, name: "Marché Nishiki", address: "Nakagyo, Kyoto", lat: 35.0050, lon: 135.7649, notes: "Fermé tôt le soir." },
      { tripId, name: "Aquarium Kaiyukan", address: "Minato, Osaka", lat: 34.6545, lon: 135.4290 },
    ],
  });
  await db.transportSegment.createMany({
    data: [
      { tripId, type: "TRAIN", origin: "Tokyo", destination: "Kyoto", departureAt: `${day(5)}T09:12`, arrivalAt: `${day(5)}T11:27`, reference: "Voiture 7", notes: "S'asseoir à droite pour voir le mont Fuji." },
      { tripId, type: "TRAIN", origin: "Kyoto", destination: "Osaka", departureAt: `${day(7)}T10:00`, arrivalAt: `${day(7)}T10:30` },
    ],
  });
  console.log("Voyage de démo créé.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());

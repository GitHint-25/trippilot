import "server-only";
import { db } from "./db";

// Règles d'usage de Nominatim : 1 requête par seconde au plus, application
// identifiée, résultats conservés.
// https://operations.osmfoundation.org/policies/nominatim/
const INTERVAL_MS = 1100;
let queue: Promise<unknown> = Promise.resolve();
let lastCall = 0;

export type Coordinates = { lat: number; lon: number };

async function fetchCoordinates(query: string): Promise<Coordinates | null> {
  const wait = lastCall + INTERVAL_MS - Date.now();
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  lastCall = Date.now();

  const url = new URL(process.env.NOMINATIM_URL ?? "https://nominatim.openstreetmap.org/search");
  url.search = new URLSearchParams({ q: query, format: "jsonv2", limit: "1" }).toString();
  const res = await fetch(url, {
    headers: { "User-Agent": "TripPilot/1.0 (self-hosted trip planner)", "Accept-Language": "fr" },
    signal: AbortSignal.timeout(5000),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Nominatim a répondu ${res.status}`);
  const [hit] = (await res.json()) as { lat: string; lon: string }[];
  if (!hit) return null;
  const point = { lat: Number(hit.lat), lon: Number(hit.lon) };
  return Number.isFinite(point.lat) && Number.isFinite(point.lon) ? point : null;
}

/** Position d'une adresse, ou null si elle est introuvable ou si le service ne répond pas. */
export async function geocode(address: string): Promise<Coordinates | null> {
  const query = address.trim().toLowerCase().replace(/\s+/g, " ");
  if (!query) return null;
  const cached = await db().geocodeCache.findUnique({ where: { query } });
  if (cached) return cached.found && cached.lat !== null && cached.lon !== null ? { lat: cached.lat, lon: cached.lon } : null;

  const call = queue.then(() => fetchCoordinates(query));
  queue = call.catch(() => undefined);
  try {
    const point = await call;
    const result = { found: point !== null, lat: point?.lat ?? null, lon: point?.lon ?? null };
    await db().geocodeCache.upsert({ where: { query }, create: { query, ...result }, update: result });
    return point;
  } catch (error) {
    // Panne réseau : rien n'est mis en cache, l'utilisateur pourra relancer.
    console.warn("Géocodage indisponible :", error instanceof Error ? error.message : error);
    return null;
  }
}

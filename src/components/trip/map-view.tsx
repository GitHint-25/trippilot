"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import Link from "next/link";
import { useEffect } from "react";
import { MapContainer, Marker, Polyline, Popup, TileLayer, useMap } from "react-leaflet";
import { t } from "@/lib/i18n";
import type { MapPoint, PointKind } from "./map-explorer";

// Icônes Lucide (licence ISC), en SVG brut car Leaflet attend du HTML.
const GLYPHS: Record<PointKind, string> = {
  activity: '<path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
  accommodation: '<path d="M2 4v16"/><path d="M2 8h18a2 2 0 0 1 2 2v10"/><path d="M2 17h20"/><path d="M6 8v9"/>',
  restaurant: '<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>',
  attraction: '<path d="M3 22h18"/><path d="M6 18v-7"/><path d="M10 18v-7"/><path d="M14 18v-7"/><path d="M18 18v-7"/><path d="m12 2 8 5H4Z"/>',
};

function pin(kind: PointKind, order?: number) {
  const content =
    order ??
    `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${GLYPHS[kind]}</svg>`;
  return L.divIcon({
    className: "",
    html: `<span class="map-pin" style="width:30px;height:30px;background:var(--kind-${kind})">${content}</span>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
    popupAnchor: [0, -14],
  });
}

/** Recadre la carte quand les points affichés changent. */
function FitBounds({ points }: { points: MapPoint[] }) {
  const map = useMap();
  useEffect(() => {
    if (points.length) map.fitBounds(L.latLngBounds(points.map((p) => [p.lat, p.lon])), { padding: [40, 40], maxZoom: 14 });
  }, [map, points]);
  return null;
}

export default function MapView({ points, route }: { points: MapPoint[]; route: MapPoint[] }) {
  return (
    <MapContainer center={[30, 10]} zoom={2} className="h-full w-full">
      <TileLayer
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        maxZoom={19}
      />
      {route.length > 1 && (
        <Polyline positions={route.map((p) => [p.lat, p.lon])} pathOptions={{ color: "#257de0", weight: 3, dashArray: "2 8" }} />
      )}
      {points.map((point) => {
        const order = route.indexOf(point);
        return (
          <Marker
            key={point.kind + point.id} position={[point.lat, point.lon]} title={point.name} alt={point.name}
            icon={pin(point.kind, order >= 0 ? order + 1 : undefined)} zIndexOffset={order >= 0 ? 1000 : 0}
          >
            <Popup>
              <strong className="block">{point.name}</strong>
              <span className="block text-muted-foreground">{point.detail}</span>
              <Link href={point.href} className="map-link mt-1.5 inline-block">{t.map.open}</Link>
            </Popup>
          </Marker>
        );
      })}
      <FitBounds points={route.length ? route : points} />
    </MapContainer>
  );
}

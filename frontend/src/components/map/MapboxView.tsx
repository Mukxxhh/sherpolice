"use client";

/**
 * MapView — powered by MapLibre GL JS (MIT, no API key) +
 * CARTO Dark Matter tiles (free, no account, dark theme).
 *
 * Drop-in replacement for the old Mapbox GL component.
 * Uses NEXT_PUBLIC_MAP_STYLE env var (defaults to CARTO dark-matter).
 */

import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef } from "react";

type Pin = { id: string; lat: number; lng: number; label: string };

type Props = {
  pins: Pin[];
  center?: [number, number];  // [lng, lat]
  /** Optional jurisdiction GeoJSON polygon to draw as a cyan boundary */
  jurisdictionGeoJSON?: GeoJSON.GeoJSON | null;
  token?: string; // kept for prop-compat — not used with MapLibre
};

const DEFAULT_STYLE =
  "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json";

// Priority colour by label content
function pinColour(label: string): string {
  const l = label.toLowerCase();
  if (l.includes("murder") || l.includes("pocso") || l.includes("rape")) return "#FF2D55";
  if (l.includes("robbery") || l.includes("dacoity") || l.includes("kidnap")) return "#FF9500";
  if (l.includes("theft") || l.includes("fraud") || l.includes("cyber")) return "#FFD60A";
  return "#00D4FF"; // default cyan
}

export function MapboxView({ pins, center, jurisdictionGeoJSON }: Props) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<{ remove: () => void; resize: () => void } | null>(null);

  useEffect(() => {
    const container = mapRef.current;
    if (!container) return;

    // Mutable refs accessible in both the async body and the cleanup return
    let cancelled = false;
    let ro: ResizeObserver | null = null;

    (async () => {
      const maplibregl = (await import("maplibre-gl")).default;
      if (cancelled) return;

      const styleUrl = process.env.NEXT_PUBLIC_MAP_STYLE ?? DEFAULT_STYLE;
      const defaultCenter: [number, number] =
        center ?? (pins[0] ? [pins[0].lng, pins[0].lat] : [80.648, 16.506]);

      const map = new maplibregl.Map({
        container,
        style: styleUrl,
        center: defaultCenter,
        zoom: 11,
        pitch: 30,
        bearing: 0,
        antialias: true,
      });

      mapInstance.current = map;

      // Surface tile/style errors in console (non-fatal)
      map.on("error", (e) => {
        console.warn("[SHER Map]", (e as { error?: Error }).error?.message ?? e);
      });

      // ResizeObserver ensures the map redraws correctly when the panel is shown
      // (Next.js SSR + dynamic import can mount the container before it has dimensions)
      ro = new ResizeObserver(() => {
        if (mapInstance.current) mapInstance.current.resize();
      });
      ro.observe(container);

      map.on("load", () => {
        if (cancelled) return;

        if (jurisdictionGeoJSON) {
          map.addSource("jurisdiction", { type: "geojson", data: jurisdictionGeoJSON });
          map.addLayer({
            id: "jurisdiction-fill",
            type: "fill",
            source: "jurisdiction",
            paint: { "fill-color": "#00D4FF", "fill-opacity": 0.08 },
          });
          map.addLayer({
            id: "jurisdiction-outline",
            type: "line",
            source: "jurisdiction",
            paint: { "line-color": "#00D4FF", "line-width": 2, "line-opacity": 0.9 },
          });
        }
      });

      // Add colour-coded FIR pins
      pins.forEach((p) => {
        const colour = pinColour(p.label);
        const markerEl = document.createElement("div");
        markerEl.style.cssText = `
          width: 12px; height: 12px; border-radius: 50%;
          background: ${colour}; border: 2px solid #050A14;
          box-shadow: 0 0 6px ${colour}; cursor: pointer;
        `;
        const popup = new maplibregl.Popup({ offset: 12, closeButton: false }).setHTML(
          `<div style="background:#0A1628;color:#fff;padding:6px 10px;border-radius:8px;
                       font-size:12px;border:1px solid #00D4FF44;">
            <strong style="color:#00D4FF;">${p.label}</strong><br/>
            <span style="color:#8E9BB5;">${p.lat.toFixed(5)}, ${p.lng.toFixed(5)}</span>
          </div>`
        );
        new maplibregl.Marker({ element: markerEl })
          .setLngLat([p.lng, p.lat])
          .setPopup(popup)
          .addTo(map);
      });
    })();

    return () => {
      cancelled = true;
      ro?.disconnect();
      mapInstance.current?.remove();
      mapInstance.current = null;
    };
  }, [pins, center, jurisdictionGeoJSON]);

  return (
    <div
      ref={mapRef}
      className="w-full h-full min-h-[420px] rounded-xl"
      style={{ background: "#050A14" }}
    />
  );
}

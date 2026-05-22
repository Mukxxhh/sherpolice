"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { AppShell, AdvisoryFooter } from "@/components/AppShell";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { apiFetch } from "@/lib/api";
import { mapScopeFromRank } from "@/lib/nav";
import { AdvisoryBanner } from "@/components/AdvisoryBanner";

// MapLibre GL JS loaded client-side only (WebGL, no SSR)
const MapView = dynamic(
  () => import("@/components/map/MapboxView").then((m) => m.MapboxView),
  {
    ssr: false,
    loading: () => (
      <div className="holo-panel h-[480px] flex items-center justify-center">
        <div className="text-text-muted text-sm animate-pulse">Loading map…</div>
      </div>
    ),
  }
);

type MapPayload = {
  scope: string;
  rank_level: number;
  station_id: string | null;
  pins: { id: string; lat: number; lng: number; label: string }[];
  detail?: string;
};

export default function MapPage() {
  const { t } = useTranslation();
  const { token, user } = useRequireAuth();
  const [data, setData] = useState<MapPayload | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [layers, setLayers] = useState({
    cctv: false,
    blackspots: false,
    patrol: false,
    missing: false,
    heatmap: false,
  });
  const [layerCounts, setLayerCounts] = useState<Record<string, number>>({});

  useEffect(() => {
    if (!token) return;
    setLoading(true);
    apiFetch<MapPayload>("/api/v1/map/fir-pins", { token })
      .then(setData)
      .catch((e) => setErr(e instanceof Error ? e.message : "Failed to load map"))
      .finally(() => setLoading(false));
  }, [token]);

  useEffect(() => {
    if (!token) return;
    const endpoints: { key: keyof typeof layers; path: string }[] = [
      { key: "cctv", path: "/api/v1/map/layers/cctv" },
      { key: "blackspots", path: "/api/v1/map/layers/blackspots" },
      { key: "patrol", path: "/api/v1/map/layers/patrol" },
      { key: "missing", path: "/api/v1/map/layers/missing-persons" },
      { key: "heatmap", path: "/api/v1/map/heatmap" },
    ];
    endpoints.forEach(({ key, path }) => {
      if (!layers[key]) return;
      apiFetch<{ features?: unknown[] }>(path, { token })
        .then((res) => setLayerCounts((c) => ({ ...c, [key]: res.features?.length ?? 0 })))
        .catch(() => setLayerCounts((c) => ({ ...c, [key]: 0 })));
    });
  }, [token, layers]);

  if (!token || !user) return null;

  const expectedScope = mapScopeFromRank(user.rank_level);

  return (
    <AppShell>
      <div className="space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h1 className="text-xl font-bold text-accent-cyan">{t("nav.map", { defaultValue: "Jurisdiction Map" })}</h1>
          <div className="flex items-center gap-2 text-xs text-text-muted">
            <span className="w-2 h-2 rounded-full bg-[#FF2D55] inline-block" /> Murder/POCSO
            <span className="w-2 h-2 rounded-full bg-[#FF9500] inline-block ml-2" /> Robbery
            <span className="w-2 h-2 rounded-full bg-[#FFD60A] inline-block ml-2" /> Theft/Fraud
            <span className="w-2 h-2 rounded-full bg-[#00D4FF] inline-block ml-2" /> Other
          </div>
        </div>

        <AdvisoryBanner />

        <div className="flex flex-wrap gap-3 text-xs">
          {(
            [
              ["cctv", "CCTV"],
              ["blackspots", "Blackspots"],
              ["patrol", "Patrol"],
              ["missing", "Missing persons"],
              ["heatmap", "Heatmap GeoJSON"],
            ] as const
          ).map(([key, label]) => (
            <label key={key} className="flex items-center gap-1.5 cursor-pointer text-text-secondary">
              <input
                type="checkbox"
                checked={layers[key]}
                onChange={(e) => setLayers((l) => ({ ...l, [key]: e.target.checked }))}
              />
              {label}
              {layers[key] && layerCounts[key] !== undefined ? (
                <span className="text-accent-cyan">({layerCounts[key]})</span>
              ) : null}
            </label>
          ))}
        </div>

        <div className="flex flex-wrap gap-4 text-sm">
          <span className="text-text-secondary">
            Scope: <strong className="text-white">{data?.scope ?? expectedScope}</strong>
          </span>
          {user.rank_level < 8 && (
            <span className="text-text-muted text-xs">(station-locked — your station only)</span>
          )}
          <span className="text-text-secondary">
            FIR pins: <strong className="text-white">{data?.pins?.length ?? 0}</strong>
          </span>
        </div>

        {err && (
          <div className="bg-[#FF2D5511] border border-[#FF2D5533] rounded-xl px-4 py-3 text-status-critical text-sm">
            ⚠️ {err}
          </div>
        )}

        {/* Map — always renders (MapLibre needs no API key) */}
        <div className="holo-panel h-[500px] overflow-hidden p-0">
          {loading ? (
            <div className="h-full flex items-center justify-center">
              <div className="text-text-muted text-sm animate-pulse">Fetching station pins…</div>
            </div>
          ) : (
            <MapView pins={data?.pins ?? []} />
          )}
        </div>

        {/* Pin list for accessibility / fallback */}
        {data?.pins?.length ? (
          <details className="holo-panel p-4">
            <summary className="text-xs text-text-secondary cursor-pointer select-none">
              {data.pins.length} FIR location{data.pins.length !== 1 ? "s" : ""} in scope
            </summary>
            <ul className="mt-2 space-y-1 text-xs text-text-secondary max-h-40 overflow-y-auto">
              {data.pins.map((p) => (
                <li key={p.id} className="flex justify-between border-b border-[#1E90FF11] pb-1">
                  <span>{p.label}</span>
                  <span className="text-text-muted">{p.lat.toFixed(4)}, {p.lng.toFixed(4)}</span>
                </li>
              ))}
            </ul>
          </details>
        ) : null}

        <p className="text-text-muted text-xs">
          Map: <strong>MapLibre GL JS</strong> (open-source) ·
          Tiles: <strong>CARTO Dark Matter</strong> (free, no API key) ·
          Data: your station&apos;s FIR locations only
        </p>

        <AdvisoryFooter />
      </div>
    </AppShell>
  );
}

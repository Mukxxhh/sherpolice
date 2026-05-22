"use client";

import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { AppShell, AdvisoryFooter } from "@/components/AppShell";
import { AdvisoryBanner } from "@/components/AdvisoryBanner";
import { CaseTimeline3D } from "@/components/modules/CaseTimeline3D";
import { GangNetwork3D } from "@/components/modules/GangNetwork3D";
import { MissingPersonsTracker } from "@/components/modules/MissingPersonsTracker";
import { MoneyFlowGraph2D } from "@/components/modules/MoneyFlowGraph2D";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { apiFetch } from "@/lib/api";
import { moduleBySlug } from "@/lib/modules";

type ModulePayload = {
  module: string;
  status: string;
  items?: Record<string, unknown>[];
  graph?: { nodes: { id: string; label?: string }[]; edges: { from: string; to: string }[] };
  narrative?: string;
  detail?: string;
  rights_banner?: string;
  advisory: string;
};

type Props = { slug: string; title?: string; apiPath?: string };

function ItemTable({ items }: { items: Record<string, unknown>[] }) {
  if (!items.length) return null;
  const keys = Array.from(
    items.reduce((set, row) => {
      Object.keys(row).forEach((k) => set.add(k));
      return set;
    }, new Set<string>()),
  ).slice(0, 6);

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm border-collapse">
        <thead>
          <tr className="text-left text-text-muted text-xs border-b border-border">
            {keys.map((k) => (
              <th key={k} className="py-2 pr-3 capitalize">
                {k.replace(/_/g, " ")}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {items.slice(0, 25).map((row, i) => (
            <tr key={i} className="border-b border-border/50">
              {keys.map((k) => (
                <td key={k} className="py-2 pr-3 text-text-secondary">
                  {String(row[k] ?? "—")}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function ModulePage({ slug, title, apiPath }: Props) {
  const { t } = useTranslation();
  const { token, user } = useRequireAuth();
  const def = moduleBySlug(slug);
  const [data, setData] = useState<ModulePayload | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const displayTitle = title ?? (def ? t(def.titleKey, def.slug) : slug.replace(/-/g, " "));

  useEffect(() => {
    if (!token) return;
    const path =
      slug === "lockup"
        ? "/api/v1/modules/lockup/entries"
        : apiPath
          ? `/api/v1/${apiPath}`
          : `/api/v1/modules/${def?.apiPath ?? slug}`;
    apiFetch<ModulePayload>(path, { token })
      .then(setData)
      .catch((e) => setErr(e instanceof Error ? e.message : "Load failed"));
  }, [token, slug, def?.apiPath, apiPath]);

  if (!token || !user) return null;
  if (def && def.minRank > user.rank_level) {
    return (
      <AppShell>
        <p className="text-status-warning">{t("error.rank", "Insufficient rank for this module.")}</p>
      </AppShell>
    );
  }

  const items = Array.isArray(data?.items) ? (data.items as Record<string, unknown>[]) : [];

  return (
    <AppShell>
      <div className="space-y-4">
        <h1 className="text-xl font-bold text-accent-cyan capitalize">{displayTitle}</h1>
        <AdvisoryBanner />
        {data?.rights_banner && (
          <div className="text-xs text-status-warning border border-status-warning/30 rounded-xl px-3 py-2">
            {data.rights_banner}
          </div>
        )}
        {err && <p className="text-status-critical text-sm">{err}</p>}
        {!data && !err && <div className="animate-pulse h-24 holo-panel" />}
        {data?.narrative && <div className="holo-panel p-4 text-sm whitespace-pre-wrap">{data.narrative}</div>}
        {data && (
          <>
            <p className="text-text-secondary text-sm">{data.detail ?? data.status}</p>
            {slug === "gang-network" && data.graph ? <GangNetwork3D graph={data.graph} /> : null}
            {slug === "case-diary" && items.length > 0 ? (
              <CaseTimeline3D
                events={items.map((it, i) => ({
                  label: String(it.title ?? it.id ?? `Event ${i + 1}`),
                  date: new Date().toISOString().slice(0, 10),
                }))}
              />
            ) : null}
            {slug === "missing-persons" && items.length > 0 ? (
              <MissingPersonsTracker
                subjects={items.map((it, i) => ({
                  id: String(it.id ?? i),
                  name: String(it.subject ?? it.victim_display ?? "Unknown"),
                  status: String(it.status ?? "active"),
                }))}
              />
            ) : null}
            {slug === "financial-crime" && data.graph ? (
              <MoneyFlowGraph2D
                nodes={(data.graph.nodes ?? []).map((n) => ({ id: n.id, label: n.label ?? n.id }))}
                edges={data.graph.edges ?? []}
              />
            ) : null}
            {items.length > 0 ? (
              <ItemTable items={items} />
            ) : (
              !data.graph &&
              !data.narrative && (
                <p className="text-text-secondary text-sm">{t("empty.module", "No records yet. / ఇంకా రికార్డులు లేవు.")}</p>
              )
            )}
          </>
        )}
        <AdvisoryFooter />
      </div>
    </AppShell>
  );
}

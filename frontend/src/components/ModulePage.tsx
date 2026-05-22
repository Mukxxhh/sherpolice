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
  items?: unknown[];
  graph?: { nodes: { id: string; label?: string }[]; edges: { from: string; to: string }[] };
  narrative?: string;
  detail?: string;
  advisory: string;
};

type Props = { slug: string; title?: string };

export function ModulePage({ slug, title }: Props) {
  const { t } = useTranslation();
  const { token, user } = useRequireAuth();
  const def = moduleBySlug(slug);
  const [data, setData] = useState<ModulePayload | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const displayTitle =
    title ?? (def ? t(def.titleKey, def.slug) : slug.replace(/-/g, " "));

  useEffect(() => {
    if (!token) return;
    const path =
      slug === "documents"
        ? "/api/v1/documents"
        : slug === "briefing"
          ? "/api/v1/briefing/morning"
          : `/api/v1/modules/${def?.apiPath ?? slug}`;
    apiFetch<ModulePayload>(path, { token })
      .then(setData)
      .catch((e) => setErr(e instanceof Error ? e.message : "Load failed"));
  }, [token, slug, def?.apiPath]);

  if (!token || !user) return null;
  if (def && def.minRank > user.rank_level) {
    return (
      <AppShell>
        <p className="text-status-warning">Insufficient rank for this module.</p>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="space-y-4">
        <h1 className="text-xl font-bold text-accent-cyan capitalize">{displayTitle}</h1>
        <AdvisoryBanner />
        {err && <p className="text-status-critical text-sm">{err}</p>}
        {!data && !err && <p className="text-text-secondary text-sm">Loading…</p>}
        {data?.narrative && (
          <div className="holo-panel p-4 text-sm whitespace-pre-wrap">{data.narrative}</div>
        )}
        {data && (
          <>
            <p className="text-text-secondary text-sm">{data.detail ?? data.status}</p>
            {slug === "gang-network" && data.graph ? <GangNetwork3D graph={data.graph} /> : null}
            {slug === "case-diary" && Array.isArray(data.items) ? (
              <CaseTimeline3D
                events={(data.items as { title?: string; id?: string }[]).map((it, i) => ({
                  label: it.title ?? it.id ?? `Event ${i + 1}`,
                  date: new Date().toISOString().slice(0, 10),
                }))}
              />
            ) : null}
            {slug === "missing-persons" && Array.isArray(data.items) ? (
              <MissingPersonsTracker
                subjects={(data.items as { id?: string; subject?: string; status?: string }[]).map((it, i) => ({
                  id: it.id ?? String(i),
                  name: it.subject ?? "Unknown",
                  status: it.status ?? "active",
                }))}
              />
            ) : null}
            {slug === "financial-crime" && data.graph ? (
              <MoneyFlowGraph2D
                nodes={(data.graph.nodes ?? []).map((n) => ({ id: n.id, label: n.label ?? n.id }))}
                edges={data.graph.edges ?? []}
              />
            ) : null}
            {Array.isArray(data.items) && data.items.length > 0 && (
              <ul className="space-y-2 text-sm">
                {data.items.slice(0, 20).map((item, i) => (
                  <li key={i} className="holo-panel p-3">
                    <pre className="text-xs whitespace-pre-wrap text-text-secondary">
                      {JSON.stringify(item, null, 2)}
                    </pre>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
        <AdvisoryFooter />
      </div>
    </AppShell>
  );
}

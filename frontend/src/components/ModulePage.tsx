"use client";

import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { AppShell, AdvisoryFooter } from "@/components/AppShell";
import { AdvisoryBanner } from "@/components/AdvisoryBanner";
import { HolographicPanel } from "@/components/dashboard/HolographicPanel";
import { CaseTimeline3D } from "@/components/modules/CaseTimeline3D";
import { GangNetwork3D } from "@/components/modules/GangNetwork3D";
import { MissingPersonsTracker } from "@/components/modules/MissingPersonsTracker";
import { MoneyFlowGraph2D } from "@/components/modules/MoneyFlowGraph2D";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { apiFetch } from "@/lib/api";
import { moduleBySlug } from "@/lib/modules";
import type { LucideIcon } from "lucide-react";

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

type Props = {
  slug: string;
  title?: string;
  description?: string;
  icon?: LucideIcon;
  accentColor?: string;
  apiPath?: string;
  children?: React.ReactNode;
};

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
      <table className="w-full text-micro">
        <thead>
          <tr>
            {keys.map((k) => (
              <th key={k} className="text-left label-section py-2 pr-3 border-b" style={{ borderColor: 'rgba(0, 212, 255, 0.1)' }}>
                {k.replace(/_/g, " ")}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {items.slice(0, 25).map((row, i) => (
            <tr key={i} className="data-row">
              {keys.map((k) => (
                <td key={k} className="py-2 pr-3 text-text-secondary font-mono text-micro">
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

export function ModulePage({ slug, title, description, icon: Icon, accentColor, apiPath, children }: Props) {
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
        <p className="text-severity-high text-micro">{t("error.rank", "Insufficient rank for this module.")}</p>
      </AppShell>
    );
  }

  const items = Array.isArray(data?.items) ? (data.items as Record<string, unknown>[]) : [];

  return (
    <AppShell>
      <div className="space-y-4">
        {/* Page Header */}
        <div className="flex items-center justify-between">
          <div>
            <div className="font-mono text-micro text-text-muted tracking-wider mb-1">
              SHER &gt; {displayTitle.toUpperCase()}
            </div>
            <div className="flex items-center gap-2.5">
              {Icon && <Icon size={18} className="text-accent-cyan" />}
              <h1 className="label-page text-text-primary">{displayTitle}</h1>
            </div>
            {description && (
              <p className="text-micro text-text-secondary mt-1">{description}</p>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-1.5 h-1.5 rounded-full bg-severity-low" />
            <span className="font-mono text-micro text-text-muted">ACTIVE</span>
          </div>
        </div>

        <AdvisoryBanner />

        {data?.rights_banner && (
          <div
            className="text-micro text-severity-high px-3 py-2 rounded font-mono"
            style={{ background: 'rgba(255, 149, 0, 0.06)', border: '0.5px solid rgba(255, 149, 0, 0.2)' }}
          >
            {data.rights_banner}
          </div>
        )}

        {/* Custom children override the default rendering */}
        {children || (
          <>
            {err && (
              <div className="text-severity-critical text-micro p-3 rounded" style={{ background: 'rgba(255, 45, 85, 0.06)' }}>
                {err}
              </div>
            )}

            {!data && !err && (
              <HolographicPanel title="LOADING">
                <div className="animate-pulse space-y-2">
                  <div className="h-3 bg-bg-elevated rounded w-2/3" />
                  <div className="h-3 bg-bg-elevated rounded w-1/2" />
                  <div className="h-3 bg-bg-elevated rounded w-3/4" />
                </div>
              </HolographicPanel>
            )}

            {data?.narrative && (
              <HolographicPanel title="NARRATIVE">
                <div className="text-micro text-text-secondary whitespace-pre-wrap leading-relaxed">{data.narrative}</div>
              </HolographicPanel>
            )}

            {data && (
              <>
                {data.detail && (
                  <p className="text-text-secondary text-micro">{data.detail}</p>
                )}

                {slug === "gang-network" && data.graph && <GangNetwork3D graph={data.graph} />}

                {slug === "case-diary" && items.length > 0 && (
                  <CaseTimeline3D
                    events={items.map((it, i) => ({
                      label: String(it.title ?? it.id ?? `Event ${i + 1}`),
                      date: new Date().toISOString().slice(0, 10),
                    }))}
                  />
                )}

                {slug === "missing-persons" && items.length > 0 && (
                  <MissingPersonsTracker
                    subjects={items.map((it, i) => ({
                      id: String(it.id ?? i),
                      name: String(it.subject ?? it.victim_display ?? "Unknown"),
                      status: String(it.status ?? "active"),
                    }))}
                  />
                )}

                {slug === "financial-crime" && data.graph && (
                  <MoneyFlowGraph2D
                    nodes={(data.graph.nodes ?? []).map((n) => ({ id: n.id, label: n.label ?? n.id }))}
                    edges={data.graph.edges ?? []}
                  />
                )}

                {items.length > 0 ? (
                  <HolographicPanel title="RECORDS" badge={`${items.length}`}>
                    <ItemTable items={items} />
                  </HolographicPanel>
                ) : (
                  !data.graph &&
                  !data.narrative && (
                    <div className="text-center py-8">
                      <p className="text-text-muted text-micro">No records found</p>
                    </div>
                  )
                )}
              </>
            )}
          </>
        )}

        <AdvisoryFooter />
      </div>
    </AppShell>
  );
}

export function ComingSoonModule({ slug, title, description, icon: Icon }: { slug: string; title: string; description?: string; icon?: LucideIcon }) {
  return (
    <ModulePage slug={slug} title={title} description={description} icon={Icon}>
      <HolographicPanel title="MODULE STATUS" glowColor="orange">
        <div className="text-center py-10 space-y-3">
          <div className="font-mono text-micro text-severity-high tracking-[0.3em]">
            COMING SOON
          </div>
          <div className="text-micro text-text-muted">
            IN DEVELOPMENT — This module is being built for operational deployment.
          </div>
          <div
            className="inline-block font-mono text-micro text-text-muted px-3 py-1 rounded"
            style={{ background: 'rgba(255, 149, 0, 0.06)', border: '0.5px solid rgba(255, 149, 0, 0.15)' }}
          >
            PHASE 2 ROLLOUT
          </div>
        </div>
      </HolographicPanel>
    </ModulePage>
  );
}

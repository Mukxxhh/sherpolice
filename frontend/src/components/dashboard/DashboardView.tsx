"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useTranslation } from "react-i18next";
import { HolographicPanel } from "./HolographicPanel";
import { VoiceOrb } from "./VoiceOrb";
import { AdvisoryFooter } from "@/components/AdvisoryBanner";
import { useUiStore } from "@/stores/uiStore";
import type { PerfTier } from "@/lib/hardware";

const DashboardScene3D = dynamic(() => import("./DashboardScene3D").then((m) => m.DashboardScene3D), {
  ssr: false,
});

export type DashboardStats = {
  total_cases: number;
  critical_cases: number;
  open_tasks: number;
  unread_alerts: number;
  gd_entries: number;
};

export type CaseRow = {
  id: string;
  title: string;
  priority_score: number;
  priority_level: string;
  status: string;
  law_applicable: string;
  incident_date: string;
  fir_number: string | null;
};

type Props = {
  stats: DashboardStats | null;
  cases: CaseRow[] | null;
  err: string | null;
};

export function DashboardView({ stats, cases, err }: Props) {
  const { t } = useTranslation();
  const mode = useUiStore((s) => s.mode);
  const perfTier = useUiStore((s) => s.perfTier) as PerfTier;
  const is3d = mode === "3d";

  return (
    <div className="relative min-h-[calc(100vh-4rem)]">
      {is3d && <DashboardScene3D perf={perfTier} />}

      <div className="relative z-10 space-y-6">
        <div className="flex flex-wrap justify-between items-center gap-3">
          <h1 className="text-xl font-bold text-accent-cyan">{t("dashboard.title")}</h1>
          <Link
            href="/cases/new"
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-accent-cyan to-accent-blue text-bg-primary font-bold text-sm no-underline"
          >
            {t("dashboard.new_fir")}
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 min-h-[420px]">
          <HolographicPanel title="Cases" href="/cases/new" accent="cyan">
            <p className="text-3xl font-bold text-accent-cyan">{stats?.total_cases ?? "—"}</p>
            <p className="text-text-secondary text-xs mt-1">Total registered</p>
          </HolographicPanel>

          <HolographicPanel title="Critical" href="/alerts" accent="red">
            <p className="text-3xl font-bold text-status-critical">{stats?.critical_cases ?? "—"}</p>
            <p className="text-text-secondary text-xs mt-1">High-priority matters</p>
          </HolographicPanel>

          <HolographicPanel title="Tasks" href="/tasks" accent="orange">
            <p className="text-3xl font-bold text-status-warning">{stats?.open_tasks ?? "—"}</p>
            <p className="text-text-secondary text-xs mt-1">Open assignments</p>
          </HolographicPanel>

          <HolographicPanel title="Alerts" href="/alerts" accent="red">
            <p className="text-3xl font-bold text-accent-cyan">{stats?.unread_alerts ?? "—"}</p>
            <p className="text-text-secondary text-xs mt-1">Unread notifications</p>
          </HolographicPanel>

          <HolographicPanel title="General Diary" href="/gd" accent="green">
            <p className="text-3xl font-bold text-status-success">{stats?.gd_entries ?? "—"}</p>
            <p className="text-text-secondary text-xs mt-1">GD entries</p>
          </HolographicPanel>

          <HolographicPanel title="AI Command" accent="cyan" className="items-center justify-center">
            <VoiceOrb />
          </HolographicPanel>
        </div>

        <section>
          <h2 className="text-sm uppercase tracking-widest text-text-secondary mb-3">
            {t("dashboard.priority")}
          </h2>
          {err && <p className="text-status-critical text-sm">{err}</p>}
          {!cases && !err && <p className="text-text-secondary text-sm">Loading…</p>}
          {cases && cases.length === 0 && (
            <p className="text-text-secondary text-sm">
              No cases yet.{" "}
              <Link href="/cases/new" className="text-accent-cyan">
                Register the first FIR
              </Link>
            </p>
          )}
          {cases && cases.length > 0 && (
            <div className="grid gap-2">
              {cases.map((c) => (
                <Link
                  key={c.id}
                  href={`/cases/${c.id}`}
                  className="holo-panel block p-3 no-underline text-white hover:border-accent-cyan/60"
                >
                  <div className="flex justify-between gap-2">
                    <strong className="text-sm">{c.title}</strong>
                    <span
                      className={
                        c.priority_level === "critical"
                          ? "text-status-critical text-xs"
                          : "text-accent-cyan text-xs"
                      }
                    >
                      {c.priority_level.toUpperCase()} · {c.priority_score}
                    </span>
                  </div>
                  <p className="text-text-secondary text-xs mt-1">
                    {c.fir_number ? `FIR ${c.fir_number} · ` : ""}
                    {c.law_applicable} · {c.incident_date} · {c.status}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </section>

        <AdvisoryFooter />
      </div>
    </div>
  );
}

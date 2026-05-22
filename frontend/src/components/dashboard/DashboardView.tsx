"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useTranslation } from "react-i18next";
import {
  FolderOpen,
  AlertTriangle,
  CheckSquare,
  Bell,
  BookOpen,
  MessageSquare,
  ArrowUpRight,
  type LucideIcon,
} from "lucide-react";
import { VoiceOrb } from "./VoiceOrb";
import { AdvisoryFooter } from "@/components/AdvisoryBanner";
import { useUiStore } from "@/stores/uiStore";
import { cn } from "@/lib/cn";
import type { PerfTier } from "@/lib/hardware";

const DashboardScene3D = dynamic(
  () => import("./DashboardScene3D").then((m) => m.DashboardScene3D),
  { ssr: false },
);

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

type StatCardProps = {
  label: string;
  value: number | string;
  icon: LucideIcon;
  href: string;
  accent: "cyan" | "red" | "orange" | "green";
  sub?: string;
  fill?: number;
};

const ACCENT = {
  cyan: {
    border: "border-accent-cyan/25",
    icon: "bg-accent-cyan/10 text-accent-cyan",
    value: "text-accent-cyan",
    bar: "bg-accent-cyan",
    glow: "hover:border-accent-cyan/50 hover:shadow-[0_0_20px_rgba(0,212,255,0.08)]",
  },
  red: {
    border: "border-status-critical/25",
    icon: "bg-status-critical/10 text-status-critical",
    value: "text-status-critical",
    bar: "bg-status-critical",
    glow: "hover:border-status-critical/50 hover:shadow-[0_0_20px_rgba(255,45,85,0.08)]",
  },
  orange: {
    border: "border-status-warning/25",
    icon: "bg-status-warning/10 text-status-warning",
    value: "text-status-warning",
    bar: "bg-status-warning",
    glow: "hover:border-status-warning/50 hover:shadow-[0_0_20px_rgba(255,149,0,0.08)]",
  },
  green: {
    border: "border-status-success/25",
    icon: "bg-status-success/10 text-status-success",
    value: "text-status-success",
    bar: "bg-status-success",
    glow: "hover:border-status-success/50 hover:shadow-[0_0_20px_rgba(48,209,88,0.08)]",
  },
};

function StatCard({ label, value, icon: Icon, href, accent, sub, fill }: StatCardProps) {
  const c = ACCENT[accent];
  return (
    <Link
      href={href}
      className={cn(
        "group block holo-panel p-5 no-underline text-inherit transition-all duration-200 border",
        c.border,
        c.glow,
        "fade-up",
      )}
    >
      <div className="flex items-start justify-between mb-4">
        <div className={cn("p-2.5 rounded-xl", c.icon)}>
          <Icon size={18} strokeWidth={1.8} />
        </div>
        <ArrowUpRight
          size={15}
          className="text-text-muted opacity-0 group-hover:opacity-100 transition-opacity"
        />
      </div>

      <p className={cn("text-3xl font-black tabular-nums leading-none mb-1", c.value)}>
        {value === undefined || value === null ? "—" : value}
      </p>
      <p className="text-text-secondary text-xs font-medium">{label}</p>
      {sub && <p className="text-text-muted text-[10px] mt-0.5">{sub}</p>}

      {fill !== undefined && (
        <div className="mt-3 h-1 bg-bg-elevated rounded-full overflow-hidden">
          <div
            className={cn("h-full rounded-full transition-all", c.bar)}
            style={{ width: `${Math.min(100, Math.max(0, fill))}%` }}
          />
        </div>
      )}
    </Link>
  );
}

type Props = {
  stats: DashboardStats | null;
  cases: CaseRow[] | null;
  err: string | null;
};

const PRIORITY_STYLE: Record<string, string> = {
  critical: "text-status-critical bg-status-critical/10 border-status-critical/30",
  high: "text-status-warning bg-status-warning/10 border-status-warning/30",
  medium: "text-accent-blue bg-accent-blue/10 border-accent-blue/30",
  low: "text-status-success bg-status-success/10 border-status-success/30",
};

export function DashboardView({ stats, cases, err }: Props) {
  const { t } = useTranslation();
  const mode = useUiStore((s) => s.mode);
  const perfTier = useUiStore((s) => s.perfTier) as PerfTier;
  const is3d = mode === "3d";

  const totalCases = stats?.total_cases ?? 0;
  const criticalPct = totalCases > 0 ? ((stats?.critical_cases ?? 0) / totalCases) * 100 : 0;

  return (
    <div className="relative min-h-[calc(100vh-4rem)]">
      {is3d && <DashboardScene3D perf={perfTier} />}

      <div className="relative z-10 space-y-6">
        {/* Header */}
        <div className="flex flex-wrap justify-between items-center gap-3">
          <div>
            <h1 className="text-xl font-bold text-accent-cyan">{t("dashboard.title")}</h1>
            <p className="text-text-muted text-xs mt-0.5">
              AP Police Command Platform · Live overview
            </p>
          </div>
          <Link
            href="/cases/new"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-accent-blue to-accent-cyan text-bg-primary font-bold text-sm no-underline hover:opacity-90 transition-opacity"
          >
            <span>+</span>
            {t("dashboard.new_fir")}
          </Link>
        </div>

        {/* Stat cards */}
        <div className="grid grid-cols-2 xl:grid-cols-3 gap-4">
          <StatCard
            label="Total Cases"
            value={stats?.total_cases ?? "—"}
            icon={FolderOpen}
            href="/cases/new"
            accent="cyan"
            sub="Registered FIRs"
          />
          <StatCard
            label="Critical"
            value={stats?.critical_cases ?? "—"}
            icon={AlertTriangle}
            href="/alerts"
            accent="red"
            sub="High-priority"
            fill={criticalPct}
          />
          <StatCard
            label="Open Tasks"
            value={stats?.open_tasks ?? "—"}
            icon={CheckSquare}
            href="/tasks"
            accent="orange"
            sub="Pending assignments"
          />
          <StatCard
            label="Alerts"
            value={stats?.unread_alerts ?? "—"}
            icon={Bell}
            href="/alerts"
            accent="red"
            sub="Unread notifications"
          />
          <StatCard
            label="General Diary"
            value={stats?.gd_entries ?? "—"}
            icon={BookOpen}
            href="/gd"
            accent="green"
            sub="GD entries today"
          />

          {/* AI Chat card */}
          <Link
            href="/chat"
            className="group block holo-panel p-5 no-underline text-inherit border border-accent-cyan/25 hover:border-accent-cyan/50 hover:shadow-[0_0_20px_rgba(0,212,255,0.08)] transition-all duration-200 fade-up"
          >
            <div className="flex items-start justify-between mb-4">
              <div className="p-2.5 rounded-xl bg-accent-cyan/10 text-accent-cyan">
                <MessageSquare size={18} strokeWidth={1.8} />
              </div>
              <VoiceOrb compact />
            </div>
            <p className="text-lg font-bold text-accent-cyan leading-none mb-1">AI Command</p>
            <p className="text-text-secondary text-xs font-medium">Ask SHER anything</p>
            <p className="text-text-muted text-[10px] mt-0.5">
              Case facts · Sections · Protocols
            </p>
          </Link>
        </div>

        {/* Priority queue */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xs uppercase tracking-widest text-text-secondary font-semibold">
              {t("dashboard.priority")}
            </h2>
            <Link href="/cases/new" className="text-[11px] text-accent-cyan hover:opacity-80 no-underline">
              View all →
            </Link>
          </div>

          {err && (
            <div className="holo-panel p-4 border border-status-critical/30 text-status-critical text-sm">
              {err}
            </div>
          )}
          {!cases && !err && (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="holo-panel p-3 animate-pulse">
                  <div className="h-4 bg-bg-elevated rounded w-2/3 mb-2" />
                  <div className="h-3 bg-bg-elevated rounded w-1/3" />
                </div>
              ))}
            </div>
          )}
          {cases && cases.length === 0 && (
            <div className="holo-panel p-6 text-center">
              <p className="text-text-secondary text-sm">No cases yet.</p>
              <Link href="/cases/new" className="text-accent-cyan text-sm no-underline hover:opacity-80">
                Register the first FIR →
              </Link>
            </div>
          )}
          {cases && cases.length > 0 && (
            <div className="space-y-2">
              {cases.map((c) => (
                <Link
                  key={c.id}
                  href={`/cases/${c.id}`}
                  className="group holo-panel flex items-center justify-between p-3.5 no-underline text-white hover:border-accent-cyan/40 transition-all duration-150 border border-transparent"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate">{c.title}</p>
                    <p className="text-text-muted text-[11px] mt-0.5">
                      {c.fir_number ? `FIR ${c.fir_number} · ` : ""}
                      {c.law_applicable} · {c.incident_date} · {c.status}
                    </p>
                  </div>
                  <span
                    className={cn(
                      "shrink-0 ml-3 text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-lg border",
                      PRIORITY_STYLE[c.priority_level] ?? PRIORITY_STYLE.medium,
                    )}
                  >
                    {c.priority_level}
                  </span>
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

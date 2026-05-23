"use client";

import Link from "next/link";
import { useTranslation } from "react-i18next";
import { HolographicPanel } from "./HolographicPanel";
import { StatCard } from "@/components/ui/StatCard";
import { SeverityBar } from "@/components/ui/SeverityBar";
import { AdvisoryFooter } from "@/components/AdvisoryBanner";
import { useAlertStore } from "@/stores/alertStore";
import { cn } from "@/lib/cn";

export type DashboardStats = {
  total_cases: number;
  critical_cases: number;
  open_tasks: number;
  unread_alerts: number;
  gd_entries: number;
  pending_firs?: number;
  ipc_count?: number;
  bns_count?: number;
  court_dates_7d?: number;
  arrests_30d?: number;
  cs_rate?: number;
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
  io_name?: string;
  section?: string;
  days_pending?: number;
};

const PRIORITY_COLOR: Record<string, string> = {
  critical: "#FF2D55",
  high: "#FF9500",
  medium: "#1E90FF",
  low: "#30D158",
};

const ALERT_ICONS: Record<string, { icon: string; color: string }> = {
  critical: { icon: "⚠", color: "#FF2D55" },
  high: { icon: "◉", color: "#FF9500" },
  medium: { icon: "◈", color: "#1E90FF" },
  low: { icon: "✓", color: "#30D158" },
  warning: { icon: "⚠", color: "#FF9500" },
  info: { icon: "◈", color: "#1E90FF" },
  resolved: { icon: "✓", color: "#30D158" },
};

const QUICK_MODULES = [
  { label: "FIR Registry", href: "/cases/new" },
  { label: "Warrants", href: "/warrants" },
  { label: "Missing", href: "/missing-persons" },
  { label: "Cyber Crime", href: "/cybercrime" },
  { label: "POCSO", href: "/pocso" },
  { label: "NDPS", href: "/ndps" },
  { label: "Evidence", href: "/evidence-room" },
  { label: "Forensics", href: "/forensics" },
];

const MOCK_COURTS = [
  { time: "10:30", title: "State vs. Ramesh Kumar", court: "2nd JMFC, Vijayawada" },
  { time: "11:00", title: "State vs. Suresh Reddy", court: "Sessions Court, Guntur" },
  { time: "14:30", title: "State vs. Lakshmi Devi", court: "1st ACJ, Visakhapatnam" },
];

const MOCK_OFFICERS = [
  { name: "SI Ravi Kumar", status: "ON DUTY", statusColor: "#30D158" },
  { name: "ASI Prasad", status: "FIELD", statusColor: "#1E90FF" },
  { name: "HC Venkata Rao", status: "SICK", statusColor: "#FF2D55" },
  { name: "PC Srinivas", status: "ON DUTY", statusColor: "#30D158" },
];

type Props = {
  stats: DashboardStats | null;
  cases: CaseRow[] | null;
  err: string | null;
};

export function DashboardView({ stats, cases, err }: Props) {
  const { t } = useTranslation();
  const alerts = useAlertStore((s) => s.items);

  return (
    <div className="space-y-5">
      {/* Stat Row */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
        <StatCard
          label="CRITICAL CASES"
          value={stats?.critical_cases ?? "—"}
          accentColor="red"
          change={{ value: "+3", direction: "up" }}
          href="/alerts"
        />
        <StatCard
          label="PENDING FIRs"
          value={stats?.pending_firs ?? stats?.total_cases ?? "—"}
          sub={`IPC: ${stats?.ipc_count ?? "—"} · BNS: ${stats?.bns_count ?? "—"}`}
          accentColor="orange"
          href="/cases/new"
        />
        <StatCard
          label="COURT DATES 7D"
          value={stats?.court_dates_7d ?? "—"}
          accentColor="cyan"
          href="/court-calendar"
        />
        <StatCard
          label="ARRESTS 30D"
          value={stats?.arrests_30d ?? "—"}
          sub={`CS Rate: ${stats?.cs_rate ?? "—"}%`}
          accentColor="green"
        />
      </div>

      {/* Main content: 2 columns */}
      <div className="grid grid-cols-1 xl:grid-cols-[1fr_168px] gap-4">
        {/* Left column */}
        <div className="space-y-4">
          {/* Priority Queue */}
          <HolographicPanel title="PRIORITY QUEUE" badge={cases ? `${cases.length}` : undefined}>
            {err && (
              <div className="text-severity-critical text-small p-2 rounded" style={{ background: 'rgba(255, 45, 85, 0.08)' }}>
                {err}
              </div>
            )}

            {!cases && !err && (
              <div className="space-y-2">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="data-row p-2.5 animate-pulse">
                    <div className="h-3.5 bg-bg-elevated rounded w-2/3 mb-1.5" />
                    <div className="h-2.5 bg-bg-elevated rounded w-1/3" />
                  </div>
                ))}
              </div>
            )}

            {cases && cases.length === 0 && (
              <div className="text-center py-6">
                <p className="text-text-muted text-small">No priority cases</p>
                <Link href="/cases/new" className="text-accent-cyan text-small no-underline">
                  Register FIR →
                </Link>
              </div>
            )}

            {cases && cases.length > 0 && (
              <div>
                {cases.slice(0, 8).map((c) => (
                  <Link
                    key={c.id}
                    href={`/cases/${c.id}`}
                    className="data-row flex items-center gap-2.5 py-2.5 px-1 no-underline text-inherit group"
                  >
                    <SeverityBar score={c.priority_score} />

                    <span className="font-mono text-small text-text-muted shrink-0 w-16">
                      {c.fir_number ?? "—"}
                    </span>

                    <span className="text-small text-text-primary truncate flex-1 group-hover:text-accent-cyan transition-colors">
                      {c.title}
                    </span>

                    <span className="font-mono text-micro text-text-code shrink-0">
                      {c.section ?? c.law_applicable}
                    </span>

                    <span className="text-micro text-text-muted shrink-0 hidden lg:inline w-20 truncate">
                      {c.io_name ?? "—"}
                    </span>

                    <span className="font-mono text-micro text-text-muted shrink-0 hidden md:inline">
                      {c.days_pending ?? "—"}d
                    </span>

                    <span
                      className="font-mono text-small font-bold shrink-0 w-8 text-right"
                      style={{ color: PRIORITY_COLOR[c.priority_level] ?? "#1E90FF" }}
                    >
                      {c.priority_score}
                    </span>
                  </Link>
                ))}

                {cases.length > 8 && (
                  <Link href="/cases/new" className="block text-center py-2 text-small text-accent-cyan no-underline opacity-70 hover:opacity-100">
                    View All →
                  </Link>
                )}
              </div>
            )}
          </HolographicPanel>

          {/* Intelligence Alerts */}
          <HolographicPanel title="INTELLIGENCE ALERTS" badge="AI GENERATED" glowColor="orange">
            {alerts.length === 0 ? (
              <div className="text-text-muted text-small text-center py-4">No active alerts</div>
            ) : (
              <div>
                {alerts.slice(0, 6).map((alert) => {
                  const style = ALERT_ICONS[alert.severity] ?? ALERT_ICONS.info;
                  const timeAgo = getTimeAgo(alert.created_at);
                  return (
                    <div key={alert.id} className="data-row flex items-start gap-2.5 py-2 px-1">
                      <span style={{ color: style.color }} className="text-small shrink-0 mt-0.5">
                        {style.icon}
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className={cn(
                          "text-small leading-snug",
                          alert.is_read ? "text-text-secondary" : "text-text-primary",
                        )}>
                          {alert.title}
                        </p>
                      </div>
                      <span className="font-mono text-micro text-text-muted shrink-0">
                        {timeAgo}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </HolographicPanel>
        </div>

        {/* Right Panel */}
        <div className="space-y-4">
          {/* Today's Courts */}
          <HolographicPanel title="TODAY'S COURTS" size="sm">
            {MOCK_COURTS.map((court, i) => (
              <div key={i} className="data-row py-2 px-0.5">
                <span className="font-mono text-small text-severity-high block">{court.time}</span>
                <span className="text-small text-text-primary block leading-snug">{court.title}</span>
                <span className="text-micro text-text-muted">{court.court}</span>
              </div>
            ))}
          </HolographicPanel>

          {/* Quick Modules */}
          <HolographicPanel title="QUICK MODULES" size="sm">
            <div className="grid grid-cols-2 gap-1.5">
              {QUICK_MODULES.map((mod) => (
                <Link
                  key={mod.href}
                  href={mod.href}
                  className="no-underline text-micro font-mono text-text-secondary hover:text-accent-cyan transition-colors px-2 py-1.5 rounded text-center"
                  style={{ background: 'rgba(0, 212, 255, 0.04)', border: '0.5px solid rgba(0, 212, 255, 0.08)' }}
                >
                  {mod.label}
                </Link>
              ))}
            </div>
          </HolographicPanel>

          {/* Officer Duty */}
          <HolographicPanel title="OFFICER DUTY" size="sm">
            {MOCK_OFFICERS.map((officer, i) => (
              <div key={i} className="data-row flex items-center justify-between py-1.5 px-0.5">
                <span className="text-small text-text-secondary">{officer.name}</span>
                <span className="font-mono text-micro" style={{ color: officer.statusColor }}>
                  {officer.status}
                </span>
              </div>
            ))}
          </HolographicPanel>
        </div>
      </div>

      <AdvisoryFooter />
    </div>
  );
}

function getTimeAgo(dateStr: string): string {
  try {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return "now";
    if (mins < 60) return `${mins}m`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h`;
    return `${Math.floor(hours / 24)}d`;
  } catch {
    return "—";
  }
}

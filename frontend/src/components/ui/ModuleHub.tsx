"use client";

import { useRouter } from "next/navigation";

export interface SubSection {
  id: string;
  title: string;
  description: string;
  href: string;
  icon: string;
  color: string;
  badge?: string | number;
  urgent?: boolean;
}

export interface StatItem {
  label: string;
  value: string | number;
  color?: string;
}

export interface RecentItem {
  id: string;
  title: string;
  subtitle: string;
  href: string;
  badge?: string;
  badgeColor?: string;
  timestamp?: string;
}

interface Props {
  title: string;
  description?: string;
  icon?: string;
  accentColor?: string;
  stats?: StatItem[];
  sections: SubSection[];
  recent?: RecentItem[];
  recentTitle?: string;
  loading?: boolean;
}

export function ModuleHub({
  title,
  description,
  icon = "⬡",
  accentColor = "#00D4FF",
  stats,
  sections,
  recent,
  recentTitle = "RECENT ACTIVITY",
  loading = false,
}: Props) {
  const router = useRouter();

  return (
    <div className="space-y-5">
      {/* ── Header ── */}
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <span style={{ color: accentColor, fontSize: 20 }}>{icon}</span>
            <h1
              className="font-semibold tracking-wide uppercase"
              style={{ fontSize: 18, color: "rgba(255,255,255,0.9)" }}
            >
              {title}
            </h1>
          </div>
          {description && (
            <p className="text-[13px] text-[rgba(255,255,255,0.4)] leading-relaxed max-w-lg">
              {description}
            </p>
          )}
        </div>
        <div className="flex items-center gap-1.5 flex-shrink-0">
          <div className="w-1.5 h-1.5 rounded-full bg-[#30D158]" style={{ animation: "pulse-green 2s infinite" }} />
          <span className="font-mono text-micro text-[rgba(255,255,255,0.3)]">LIVE</span>
        </div>
      </div>

      {/* ── Stats row ── */}
      {stats && stats.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {stats.map((stat, i) => (
            <div
              key={i}
              className="rounded-xl p-3.5 space-y-1"
              style={{
                background: "rgba(7,20,38,0.8)",
                border: `0.5px solid ${stat.color ? stat.color + "22" : "rgba(0,212,255,0.1)"}`,
              }}
            >
              <div className="font-mono text-micro text-[rgba(255,255,255,0.35)] tracking-wider">
                {stat.label}
              </div>
              <div
                className="font-mono font-bold"
                style={{ fontSize: 22, color: stat.color ?? "#00D4FF" }}
              >
                {loading ? (
                  <div className="h-7 w-10 rounded" style={{ background: "rgba(0,212,255,0.08)" }} />
                ) : (
                  stat.value
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── Sub-section cards ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {sections.map((sec) => (
          <button
            key={sec.id}
            onClick={() => router.push(sec.href)}
            className="text-left rounded-xl p-4 transition-all group relative overflow-hidden"
            style={{
              background: "rgba(7,20,38,0.8)",
              border: sec.urgent
                ? `0.5px solid rgba(255,45,85,0.35)`
                : `0.5px solid rgba(0,212,255,0.1)`,
            }}
            onMouseOver={(e) => {
              (e.currentTarget as HTMLButtonElement).style.border = `0.5px solid ${sec.color}55`;
              (e.currentTarget as HTMLButtonElement).style.background = "rgba(7,20,38,0.95)";
            }}
            onMouseOut={(e) => {
              (e.currentTarget as HTMLButtonElement).style.border = sec.urgent
                ? "0.5px solid rgba(255,45,85,0.35)"
                : "0.5px solid rgba(0,212,255,0.1)";
              (e.currentTarget as HTMLButtonElement).style.background = "rgba(7,20,38,0.8)";
            }}
          >
            {/* Urgent indicator stripe */}
            {sec.urgent && (
              <div
                className="absolute top-0 left-0 right-0 h-0.5"
                style={{ background: "rgba(255,45,85,0.7)" }}
              />
            )}

            <div className="flex items-start justify-between mb-2.5">
              <span style={{ color: sec.color, fontSize: 20 }}>{sec.icon}</span>
              {sec.badge !== undefined && (
                <span
                  className="font-mono text-micro px-2 py-0.5 rounded-full"
                  style={{
                    background: `${sec.color}18`,
                    border: `0.5px solid ${sec.color}44`,
                    color: sec.color,
                  }}
                >
                  {sec.badge}
                </span>
              )}
            </div>

            <div className="text-[13px] font-medium text-[rgba(255,255,255,0.85)] mb-1">
              {sec.title}
            </div>
            <div className="text-micro text-[rgba(255,255,255,0.35)] leading-relaxed">
              {sec.description}
            </div>

            {/* Arrow on hover */}
            <div
              className="absolute bottom-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity"
              style={{ color: sec.color }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="5" y1="12" x2="19" y2="12" />
                <polyline points="12 5 19 12 12 19" />
              </svg>
            </div>
          </button>
        ))}
      </div>

      {/* ── Recent items list ── */}
      {recent && recent.length > 0 && (
        <div
          className="rounded-xl overflow-hidden"
          style={{ border: "0.5px solid rgba(0,212,255,0.1)" }}
        >
          <div
            className="px-4 py-2.5 font-mono text-micro text-[rgba(0,212,255,0.5)] tracking-wider"
            style={{ background: "rgba(0,212,255,0.03)", borderBottom: "0.5px solid rgba(0,212,255,0.08)" }}
          >
            {recentTitle}
          </div>
          {recent.map((item, i) => (
            <button
              key={item.id}
              onClick={() => router.push(item.href)}
              className="w-full text-left flex items-center gap-3 px-4 py-3 transition-colors hover:bg-[rgba(0,212,255,0.03)] group"
              style={{
                borderBottom: i < recent.length - 1 ? "0.5px solid rgba(255,255,255,0.04)" : "none",
              }}
            >
              <div className="flex-1 min-w-0">
                <div className="text-[13px] text-[rgba(255,255,255,0.8)] truncate group-hover:text-white transition-colors">
                  {item.title}
                </div>
                <div className="text-micro font-mono text-[rgba(255,255,255,0.3)] truncate">
                  {item.subtitle}
                </div>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                {item.badge && (
                  <span
                    className="font-mono text-micro px-2 py-0.5 rounded"
                    style={{
                      background: `${item.badgeColor ?? "#00D4FF"}14`,
                      border: `0.5px solid ${item.badgeColor ?? "#00D4FF"}33`,
                      color: item.badgeColor ?? "#00D4FF",
                    }}
                  >
                    {item.badge}
                  </span>
                )}
                {item.timestamp && (
                  <span className="font-mono text-micro text-[rgba(255,255,255,0.2)]">
                    {item.timestamp}
                  </span>
                )}
              </div>
            </button>
          ))}
        </div>
      )}

      {recent && recent.length === 0 && !loading && (
        <div className="text-center py-8 text-micro font-mono text-[rgba(255,255,255,0.2)]">
          NO RECENT ACTIVITY
        </div>
      )}
    </div>
  );
}

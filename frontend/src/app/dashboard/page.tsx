"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { useAuthStore } from "@/stores/authStore";
import { useRequireAuth } from "@/hooks/useRequireAuth";

// ── useCounter — cubic ease-out animation ─────────────────────────────────────

function useCounter(target: number, duration = 1100) {
  const [val, setVal] = useState(0);
  useEffect(() => {
    if (target === 0) { setVal(0); return; }
    const startTime = performance.now();
    let raf: number;
    const tick = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      setVal(Math.round(eased * target));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return val;
}

// ── LiveClock ─────────────────────────────────────────────────────────────────

function LiveClock() {
  const [time, setTime] = useState("");
  const [date, setDate] = useState("");
  useEffect(() => {
    const fmt = () => {
      const now = new Date();
      setTime(now.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }));
      setDate(now.toLocaleDateString("en-IN", { weekday: "short", day: "2-digit", month: "short", year: "numeric" }));
    };
    fmt();
    const t = setInterval(fmt, 1000);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="text-right">
      <div style={{ fontFamily: "var(--font-mono)", fontSize: 26, fontWeight: 700, color: "#00D4FF", letterSpacing: 2, lineHeight: 1 }}>
        {time || "00:00:00"}
      </div>
      <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "rgba(255,255,255,0.3)", letterSpacing: 1, marginTop: 4 }}>
        {date || "—"}
      </div>
    </div>
  );
}

// ── StatCard ──────────────────────────────────────────────────────────────────

interface StatCardProps {
  label: string;
  target: number;
  color: string;
  suffix?: string;
  trend?: string;
}

function StatCard({ label, target, color, suffix = "", trend }: StatCardProps) {
  const value = useCounter(target);
  return (
    <div
      className="rounded-xl p-5 flex flex-col gap-3"
      style={{ background: "rgba(7,20,38,0.85)", border: `0.5px solid ${color}22`, flex: 1 }}
    >
      <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "rgba(255,255,255,0.32)", letterSpacing: "1.8px", textTransform: "uppercase" }}>
        {label}
      </div>
      <div style={{ fontFamily: "var(--font-mono)", fontWeight: 700, fontSize: 48, color, lineHeight: 1 }}>
        {value}{suffix}
      </div>
      {trend && (
        <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "rgba(255,255,255,0.25)" }}>
          {trend}
        </div>
      )}
    </div>
  );
}

// ── Demo data ─────────────────────────────────────────────────────────────────

const PRIORITY_QUEUE = [
  { id: "c2", fir: "FIR/NTR/2024/002", title: "POCSO — Child Protection Act",       level: "critical", score: 100, location: "Benz Circle" },
  { id: "c1", fir: "FIR/NTR/2024/001", title: "Murder — Governorpet Main Rd",       level: "critical", score: 95,  location: "Governorpet" },
  { id: "c4", fir: "FIR/NTR/2024/004", title: "Missing Person — Kavitha Devi",      level: "high",     score: 75,  location: "Patamata" },
  { id: "c5", fir: "FIR/NTR/2024/005", title: "NDPS — Ganja Seizure 5 kg",         level: "high",     score: 70,  location: "Auto Nagar" },
  { id: "c3", fir: "FIR/NTR/2024/003", title: "UPI Fraud — Rs 4.5 Lakh",           level: "medium",   score: 65,  location: "Labbipet" },
];

const PRIORITY_COLORS: Record<string, string> = {
  critical: "#FF2D55",
  high:     "#FF9500",
  medium:   "#1E90FF",
  low:      "#30D158",
};

const ALERTS_DEMO = [
  { id: "a1", title: "POCSO Case FIR/002 — 60-day deadline in 3 days", severity: "critical", time: "08:32" },
  { id: "a2", title: "Missing person alert — Kavitha Devi — 48hr update required", severity: "high", time: "07:15" },
  { id: "a3", title: "Warrant execution pending — Srinivasa Rao", severity: "high", time: "06:00" },
];

const COURT_TODAY = [
  { id: "ct1", time: "10:30", case: "State v. Ramesh Kumar", court: "Principal District Court", type: "Charge Sheet" },
  { id: "ct2", time: "11:45", case: "State v. Mallesh & 3 others", court: "POCSO Special Court", type: "Bail Hearing" },
  { id: "ct3", time: "14:00", case: "State v. Chandra Babu", court: "Sessions Court III", type: "Evidence" },
];

const QUICK_MODULES = [
  { label: "Register FIR",       href: "/cases/new",       icon: "＋", color: "#30D158" },
  { label: "AI Command",         href: "/chat",             icon: "◈", color: "#00D4FF" },
  { label: "Priority Queue",     href: "/cases",            icon: "⚠", color: "#FF2D55" },
  { label: "Missing Persons",    href: "/missing-persons",  icon: "◉", color: "#FF9500" },
  { label: "Evidence Room",      href: "/evidence-room",    icon: "◆", color: "#1E90FF" },
  { label: "Ops Map",            href: "/map",              icon: "⊕", color: "#30D158" },
];

const OFFICERS_DEMO = [
  { name: "SI T. Narayana",       badge: "AP0034",   beat: "Beat 1 — Governorpet",  status: "on-duty" },
  { name: "ASI P. Ramadevi",      badge: "AP0041",   beat: "Beat 2 — Patamata",     status: "on-duty" },
  { name: "HC M. Venkatesh",      badge: "AP0058",   beat: "Beat 3 — Labbipet",     status: "on-duty" },
  { name: "PC G. Srinivas",       badge: "AP0072",   beat: "Beat 4 — Auto Nagar",   status: "training" },
];

// ─────────────────────────────────────────────────────────────────────────────

export default function DashboardPage() {
  const { token } = useRequireAuth();
  const user = useAuthStore((s) => s.user);

  if (!token) return null;

  const stationLabel = (user as { station_name?: string } | null)?.station_name ?? "1 Town Police Station";
  const officerName = user?.full_name ?? "Inspector K. Raju";

  return (
    <AppShell>
      <div className="space-y-5 max-w-[1400px]">

        {/* ── Station header ──────────────────────────────────────── */}
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <div className="w-2 h-2 rounded-full bg-[#30D158]" style={{ animation: "pulse-green 2s infinite" }} />
              <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "rgba(0,212,255,0.5)", letterSpacing: "2px", textTransform: "uppercase" }}>
                LIVE · COMMAND DASHBOARD
              </span>
            </div>
            <h1
              style={{ fontSize: 20, fontWeight: 700, color: "rgba(255,255,255,0.92)", letterSpacing: "0.5px", textTransform: "uppercase" }}
            >
              {stationLabel}
            </h1>
            <p style={{ fontSize: 13, color: "rgba(255,255,255,0.38)", marginTop: 2, fontFamily: "var(--font-mono)" }}>
              {officerName} · NTR District · Andhra Pradesh Police
            </p>
          </div>
          <LiveClock />
        </div>

        {/* ── Stat cards ──────────────────────────────────────────── */}
        <div className="flex gap-3">
          <StatCard label="Total Cases"        target={247}  color="#00D4FF" trend="↑ 12 this month" />
          <StatCard label="Active FIRs"        target={38}   color="#1E90FF" trend="3 critical" />
          <StatCard label="Solved This Month"  target={12}   color="#30D158" trend="68% clearance rate" />
          <StatCard label="Court Today"        target={5}    color="#FF9500" trend="Next: 10:30 AM" />
        </div>

        {/* ── Row 2: Priority Queue + AI Assistant ────────────────── */}
        <div className="grid grid-cols-5 gap-3">

          {/* Priority Queue (3/5) */}
          <div
            className="col-span-3 rounded-xl overflow-hidden"
            style={{ background: "rgba(7,20,38,0.85)", border: "0.5px solid rgba(255,45,85,0.15)" }}
          >
            <div
              className="px-4 py-3 flex items-center justify-between"
              style={{ background: "rgba(255,45,85,0.04)", borderBottom: "0.5px solid rgba(255,45,85,0.1)" }}
            >
              <div>
                <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "rgba(255,45,85,0.6)", letterSpacing: "1.5px", textTransform: "uppercase" }}>
                  PRIORITY QUEUE
                </span>
                <span
                  className="ml-3 font-mono text-[10px] px-1.5 py-0.5 rounded"
                  style={{ background: "rgba(255,45,85,0.12)", color: "#FF2D55", border: "0.5px solid rgba(255,45,85,0.3)" }}
                >
                  2 CRITICAL
                </span>
              </div>
              <Link href="/cases" style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "rgba(0,212,255,0.5)", textDecoration: "none" }}>
                VIEW ALL →
              </Link>
            </div>

            <div>
              {PRIORITY_QUEUE.map((c, i) => (
                <Link
                  key={c.id}
                  href={`/cases/${c.id}`}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    padding: "12px 16px",
                    borderBottom: i < PRIORITY_QUEUE.length - 1 ? "0.5px solid rgba(255,255,255,0.04)" : "none",
                    textDecoration: "none",
                    transition: "background 0.15s",
                  }}
                  onMouseOver={(e) => (e.currentTarget.style.background = "rgba(255,255,255,0.02)")}
                  onMouseOut={(e) => (e.currentTarget.style.background = "transparent")}
                >
                  {/* Score badge */}
                  <div
                    className="font-mono font-bold flex-shrink-0 w-8 text-right"
                    style={{ fontSize: 13, color: PRIORITY_COLORS[c.level] ?? "#00D4FF" }}
                  >
                    {c.score}
                  </div>
                  {/* Priority dot */}
                  <div
                    className="w-2 h-2 rounded-full flex-shrink-0"
                    style={{ background: PRIORITY_COLORS[c.level] ?? "#00D4FF" }}
                  />
                  <div className="flex-1 min-w-0">
                    <div style={{ fontSize: 13, color: "rgba(255,255,255,0.85)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                      {c.title}
                    </div>
                    <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "rgba(255,255,255,0.28)", marginTop: 2 }}>
                      {c.fir} · {c.location}
                    </div>
                  </div>
                  <span
                    className="font-mono text-[10px] px-2 py-0.5 rounded flex-shrink-0"
                    style={{
                      background: `${PRIORITY_COLORS[c.level] ?? "#00D4FF"}14`,
                      border: `0.5px solid ${PRIORITY_COLORS[c.level] ?? "#00D4FF"}33`,
                      color: PRIORITY_COLORS[c.level] ?? "#00D4FF",
                      textTransform: "uppercase",
                    }}
                  >
                    {c.level}
                  </span>
                </Link>
              ))}
            </div>
          </div>

          {/* AI Assistant + Quick Actions (2/5) */}
          <div className="col-span-2 flex flex-col gap-3">
            {/* AI card */}
            <Link
              href="/chat"
              style={{
                background: "linear-gradient(135deg, rgba(0,212,255,0.08), rgba(30,144,255,0.05))",
                border: "0.5px solid rgba(0,212,255,0.2)",
                borderRadius: 12,
                padding: "20px",
                textDecoration: "none",
                display: "block",
                transition: "border-color 0.2s",
              }}
              onMouseOver={(e) => ((e.currentTarget as HTMLElement).style.borderColor = "rgba(0,212,255,0.4)")}
              onMouseOut={(e) => ((e.currentTarget as HTMLElement).style.borderColor = "rgba(0,212,255,0.2)")}
            >
              <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "rgba(0,212,255,0.5)", letterSpacing: "1.5px", marginBottom: 8 }}>
                AI ASSISTANT
              </div>
              <div style={{ fontSize: 18, marginBottom: 6 }}>◈ SHER</div>
              <div style={{ fontSize: 13, color: "rgba(255,255,255,0.6)", lineHeight: 1.5 }}>
                Ask anything — draft FIR narratives, query sections, get case summaries.
              </div>
              <div
                style={{
                  marginTop: 14,
                  fontFamily: "var(--font-mono)",
                  fontSize: 10,
                  color: "#00D4FF",
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <div className="w-1.5 h-1.5 rounded-full bg-[#30D158]" style={{ animation: "pulse-green 2s infinite" }} />
                READY · Ctrl+K or type below
              </div>
            </Link>

            {/* Quick modules grid */}
            <div className="grid grid-cols-2 gap-2">
              {QUICK_MODULES.map((m) => (
                <Link
                  key={m.href}
                  href={m.href}
                  style={{
                    background: "rgba(7,20,38,0.85)",
                    border: `0.5px solid ${m.color}18`,
                    borderRadius: 10,
                    padding: "12px",
                    textDecoration: "none",
                    transition: "border-color 0.15s, background 0.15s",
                  }}
                  onMouseOver={(e) => {
                    const el = e.currentTarget as HTMLElement;
                    el.style.borderColor = `${m.color}44`;
                    el.style.background = "rgba(7,20,38,0.95)";
                  }}
                  onMouseOut={(e) => {
                    const el = e.currentTarget as HTMLElement;
                    el.style.borderColor = `${m.color}18`;
                    el.style.background = "rgba(7,20,38,0.85)";
                  }}
                >
                  <div style={{ fontSize: 16, color: m.color, marginBottom: 4 }}>{m.icon}</div>
                  <div style={{ fontSize: 11, color: "rgba(255,255,255,0.65)", lineHeight: 1.3 }}>{m.label}</div>
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* ── Row 3: Alerts + Court Today ─────────────────────────── */}
        <div className="grid grid-cols-2 gap-3">

          {/* Alerts panel */}
          <div
            className="rounded-xl overflow-hidden"
            style={{ background: "rgba(7,20,38,0.85)", border: "0.5px solid rgba(255,149,0,0.12)" }}
          >
            <div
              className="px-4 py-3 flex items-center justify-between"
              style={{ background: "rgba(255,149,0,0.03)", borderBottom: "0.5px solid rgba(255,149,0,0.08)" }}
            >
              <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "rgba(255,149,0,0.55)", letterSpacing: "1.5px" }}>
                ACTIVE ALERTS
              </span>
              <Link href="/alerts" style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "rgba(0,212,255,0.4)", textDecoration: "none" }}>
                SEE ALL →
              </Link>
            </div>
            {ALERTS_DEMO.map((a, i) => (
              <div
                key={a.id}
                style={{
                  display: "flex",
                  alignItems: "flex-start",
                  gap: 10,
                  padding: "11px 16px",
                  borderBottom: i < ALERTS_DEMO.length - 1 ? "0.5px solid rgba(255,255,255,0.04)" : "none",
                }}
              >
                <div
                  className="w-1.5 h-1.5 rounded-full flex-shrink-0 mt-1.5"
                  style={{ background: a.severity === "critical" ? "#FF2D55" : "#FF9500", animation: a.severity === "critical" ? "pulse-red 1.5s infinite" : undefined }}
                />
                <div className="flex-1 min-w-0">
                  <div style={{ fontSize: 12, color: "rgba(255,255,255,0.78)", lineHeight: 1.4 }}>{a.title}</div>
                </div>
                <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "rgba(255,255,255,0.2)", flexShrink: 0 }}>{a.time}</div>
              </div>
            ))}
          </div>

          {/* Court Today panel */}
          <div
            className="rounded-xl overflow-hidden"
            style={{ background: "rgba(7,20,38,0.85)", border: "0.5px solid rgba(30,144,255,0.12)" }}
          >
            <div
              className="px-4 py-3 flex items-center justify-between"
              style={{ background: "rgba(30,144,255,0.03)", borderBottom: "0.5px solid rgba(30,144,255,0.08)" }}
            >
              <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "rgba(30,144,255,0.55)", letterSpacing: "1.5px" }}>
                COURT HEARINGS TODAY
              </span>
              <Link href="/court-calendar" style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "rgba(0,212,255,0.4)", textDecoration: "none" }}>
                CALENDAR →
              </Link>
            </div>
            {COURT_TODAY.map((c, i) => (
              <div
                key={c.id}
                style={{
                  display: "flex",
                  alignItems: "flex-start",
                  gap: 12,
                  padding: "12px 16px",
                  borderBottom: i < COURT_TODAY.length - 1 ? "0.5px solid rgba(255,255,255,0.04)" : "none",
                }}
              >
                <div
                  style={{ fontFamily: "var(--font-mono)", fontSize: 13, fontWeight: 700, color: "#1E90FF", flexShrink: 0, minWidth: 40 }}
                >
                  {c.time}
                </div>
                <div className="min-w-0">
                  <div style={{ fontSize: 12, color: "rgba(255,255,255,0.8)" }}>{c.case}</div>
                  <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "rgba(255,255,255,0.28)", marginTop: 2 }}>
                    {c.court} · {c.type}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ── Officer Roster ───────────────────────────────────────── */}
        <div
          className="rounded-xl overflow-hidden"
          style={{ background: "rgba(7,20,38,0.85)", border: "0.5px solid rgba(0,212,255,0.08)" }}
        >
          <div
            className="px-4 py-3 flex items-center justify-between"
            style={{ background: "rgba(0,212,255,0.02)", borderBottom: "0.5px solid rgba(0,212,255,0.06)" }}
          >
            <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "rgba(0,212,255,0.45)", letterSpacing: "1.5px" }}>
              OFFICERS ON DUTY
            </span>
            <Link href="/personnel" style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "rgba(0,212,255,0.4)", textDecoration: "none" }}>
              ROSTER →
            </Link>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4">
            {OFFICERS_DEMO.map((o, i) => (
              <div
                key={o.badge}
                style={{
                  padding: "12px 16px",
                  borderRight: i < OFFICERS_DEMO.length - 1 ? "0.5px solid rgba(255,255,255,0.04)" : "none",
                }}
              >
                <div className="flex items-center gap-2 mb-1">
                  <div
                    className="w-1.5 h-1.5 rounded-full"
                    style={{ background: o.status === "on-duty" ? "#30D158" : "#FF9500", flexShrink: 0 }}
                  />
                  <span style={{ fontFamily: "var(--font-mono)", fontSize: 9, color: "rgba(255,255,255,0.25)", letterSpacing: 1 }}>
                    {o.badge}
                  </span>
                </div>
                <div style={{ fontSize: 12, color: "rgba(255,255,255,0.78)", marginBottom: 2 }}>{o.name}</div>
                <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "rgba(255,255,255,0.28)" }}>{o.beat}</div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </AppShell>
  );
}

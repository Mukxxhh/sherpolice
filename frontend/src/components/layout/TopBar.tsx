"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useAuthStore } from "@/stores/authStore";
import { useUiStore } from "@/stores/uiStore";
import { format } from "date-fns";

const RANK_SHORT: Record<string, string> = {
  DGP: "DGP", ADGP: "ADGP", IG: "IG", DIG: "DIG", SP: "SP", SSP: "SSP",
  ASP: "ASP", DSP: "DSP", Inspector: "INSP", SI: "SI", ASI: "ASI",
  HC: "HC", PC: "PC", Writer: "WR",
};

function useTime() {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  return now;
}

export function TopBar() {
  const user = useAuthStore((s) => s.user);
  const systemStatus = useUiStore((s) => s.aiDegraded ? 'degraded' : 'live');
  const setSearchOpen = useUiStore((s) => s.setSearchOpen);
  const now = useTime();

  const dateStr = format(now, "dd MMM yyyy").toUpperCase();
  const timeStr = format(now, "HH:mm:ss");
  const rankShort = RANK_SHORT[user?.rank ?? ""] ?? user?.rank ?? "—";

  return (
    <header
      className="fixed top-0 left-0 right-0 z-50 h-12 flex items-center justify-between px-4"
      style={{
        background: 'rgba(4, 13, 26, 0.92)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
        borderBottom: '1px solid rgba(0, 212, 255, 0.15)',
      }}
    >
      {/* Left: Seal + SHER + station */}
      <div className="flex items-center gap-3">
        <div className="relative w-8 h-8 shrink-0">
          <Image
            src="/ap-police-logo.svg"
            alt="AP Police"
            width={32}
            height={32}
            className="rounded-full"
          />
          <div
            className="absolute inset-0 rounded-full"
            style={{
              border: '1.5px solid rgba(0, 212, 255, 0.3)',
              animation: 'spin 20s linear infinite',
            }}
          />
        </div>
        <span className="text-accent-cyan font-semibold text-[15px] tracking-[0.2em] font-ui">
          SHER
        </span>
        {user?.station_id && (
          <span className="font-mono text-micro text-text-muted tracking-wider hidden sm:inline">
            {user.station_id}
          </span>
        )}
      </div>

      {/* Center: Status + Date + Time */}
      <div className="flex items-center gap-2.5">
        <div
          className={systemStatus === 'live' ? 'status-live' : 'w-2 h-2 rounded-full bg-severity-high'}
        />
        <span className="font-mono text-micro tracking-wider" style={{
          color: systemStatus === 'live' ? '#30D158' : '#FF9500'
        }}>
          {systemStatus === 'live' ? 'SYSTEM LIVE' : 'DEGRADED'}
        </span>
        <span className="text-text-muted text-micro">·</span>
        <span className="font-mono text-micro text-text-secondary tracking-wider">
          {dateStr}
        </span>
        <span className="text-text-muted text-micro">·</span>
        <span className="font-mono text-micro text-accent-cyan tracking-wider">
          {timeStr}
        </span>
      </div>

      {/* Right: Search + Rank + Officer + Shift */}
      <div className="flex items-center gap-3">
        {/* Search / Command Palette trigger */}
        <button
          onClick={() => setSearchOpen(true)}
          className="flex items-center gap-2 font-mono text-micro text-[rgba(255,255,255,0.35)] hover:text-[rgba(255,255,255,0.65)] transition-colors"
          style={{
            border: '1px solid rgba(255,255,255,0.1)',
            background: 'rgba(255,255,255,0.04)',
            borderRadius: 6,
            padding: '3px 8px',
          }}
          title="Search (Ctrl+K)"
        >
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.35-4.35" />
          </svg>
          <span className="hidden sm:inline">Search</span>
          <kbd
            className="hidden sm:inline font-mono text-[rgba(255,255,255,0.2)]"
            style={{ fontSize: 10 }}
          >
            ⌃K
          </kbd>
        </button>

        <span
          className="font-mono text-micro text-accent-cyan tracking-widest px-2 py-0.5 rounded"
          style={{
            border: '1px solid rgba(0, 212, 255, 0.25)',
            background: 'rgba(0, 212, 255, 0.06)',
          }}
        >
          {rankShort}
        </span>
        <span className="text-small text-text-secondary hidden md:inline">
          {user?.full_name ?? "Officer"}
        </span>
        <span className="font-mono text-micro text-text-muted hidden lg:inline">
          SHIFT A
        </span>
      </div>
    </header>
  );
}

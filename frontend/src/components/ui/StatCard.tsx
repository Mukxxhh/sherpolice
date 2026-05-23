"use client";

import Link from "next/link";
import { cn } from "@/lib/cn";

type Props = {
  label: string;
  value: number | string;
  sub?: string;
  change?: { value: string; direction: "up" | "down" };
  accentColor: "red" | "orange" | "cyan" | "green";
  href?: string;
};

const ACCENT_MAP = {
  red: {
    topBorder: '#FF2D55',
    valueColor: '#FF2D55',
  },
  orange: {
    topBorder: '#FF9500',
    valueColor: '#FF9500',
  },
  cyan: {
    topBorder: '#00D4FF',
    valueColor: '#00D4FF',
  },
  green: {
    topBorder: '#30D158',
    valueColor: '#30D158',
  },
};

export function StatCard({ label, value, sub, change, accentColor, href }: Props) {
  const accent = ACCENT_MAP[accentColor];

  const content = (
    <div
      className="holo-panel hud-corners p-4 fade-up h-full"
      style={{ borderTop: `1.5px solid ${accent.topBorder}40` }}
    >
      <div className="label-section mb-2">{label}</div>

      <div className="flex items-baseline gap-2">
        <span
          className="font-mono font-bold text-stat leading-none"
          style={{ color: accent.valueColor }}
        >
          {value ?? "—"}
        </span>

        {change && (
          <span
            className={cn(
              "font-mono text-micro flex items-center gap-0.5",
              change.direction === "up" ? "text-severity-critical" : "text-severity-low",
            )}
          >
            {change.direction === "up" ? "↑" : "↓"} {change.value}
          </span>
        )}
      </div>

      {sub && (
        <div className="font-mono text-micro text-text-muted mt-1.5">{sub}</div>
      )}
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="block no-underline text-inherit hover:opacity-90 transition-opacity">
        {content}
      </Link>
    );
  }

  return content;
}

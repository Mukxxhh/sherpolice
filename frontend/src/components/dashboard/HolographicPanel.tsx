"use client";

import Link from "next/link";
import { cn } from "@/lib/cn";

type Props = {
  title: string;
  badge?: string;
  href?: string;
  glowColor?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
  children: React.ReactNode;
};

const GLOW_MAP: Record<string, string> = {
  cyan: 'rgba(0, 212, 255, 0.25)',
  red: 'rgba(255, 45, 85, 0.25)',
  orange: 'rgba(255, 149, 0, 0.25)',
  green: 'rgba(48, 209, 88, 0.25)',
};

export function HolographicPanel({
  title,
  badge,
  href,
  glowColor = "cyan",
  size = "md",
  className,
  children,
}: Props) {
  const topColor = GLOW_MAP[glowColor] ?? GLOW_MAP.cyan;
  const padding = size === "sm" ? "p-3" : size === "lg" ? "p-5" : "p-4";

  const inner = (
    <div
      className={cn(
        "holo-panel hud-corners relative flex flex-col fade-up",
        padding,
        className,
      )}
      style={{
        borderTop: `1.5px solid ${topColor}`,
      }}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <h3 className="label-panel flex items-center gap-2">
          <span className="text-accent-cyan opacity-60">&#x2B21;</span>
          {title}
        </h3>
        {badge && (
          <span
            className="font-mono text-micro tracking-wider px-1.5 py-0.5 rounded"
            style={{
              background: 'rgba(0, 212, 255, 0.08)',
              border: '0.5px solid rgba(0, 212, 255, 0.2)',
              color: 'rgba(0, 212, 255, 0.7)',
            }}
          >
            {badge}
          </span>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 text-sm">{children}</div>
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="block h-full no-underline text-inherit hover:opacity-95">
        {inner}
      </Link>
    );
  }

  return inner;
}

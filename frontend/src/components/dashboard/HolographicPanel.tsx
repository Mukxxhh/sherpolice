"use client";

import Link from "next/link";
import { cn } from "@/lib/cn";

type Props = {
  title: string;
  href?: string;
  accent?: "cyan" | "orange" | "red" | "green";
  className?: string;
  children: React.ReactNode;
};

const ACCENT_BORDER = {
  cyan: "border-accent-cyan/40 shadow-[0_0_20px_rgba(0,212,255,0.15)]",
  orange: "border-status-warning/40",
  red: "border-status-critical/40",
  green: "border-status-success/40",
};

export function HolographicPanel({
  title,
  href,
  accent = "cyan",
  className,
  children,
}: Props) {
  const inner = (
    <div
      className={cn(
        "holo-panel p-4 h-full flex flex-col fade-up",
        ACCENT_BORDER[accent],
        className,
      )}
    >
      <h3 className="text-xs uppercase tracking-widest text-text-secondary mb-3">{title}</h3>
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

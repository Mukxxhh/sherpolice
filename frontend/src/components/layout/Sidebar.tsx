"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";
import { useAuthStore } from "@/stores/authStore";
import { useUiStore } from "@/stores/uiStore";
import { navForRank } from "@/lib/nav";
import { cn } from "@/lib/cn";

const EXTRA_LABELS: Record<string, string> = {
  "/bail-monitor": "Bail",
  "/court-calendar": "Court",
  "/warrants": "Warrants",
  "/custody": "Custody",
  "/cases/new": "New FIR",
};

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { t } = useTranslation();
  const user = useAuthStore((s) => s.user);
  const clear = useAuthStore((s) => s.clear);
  const collapsed = useUiStore((s) => s.sidebarCollapsed);
  const toggleSidebar = useUiStore((s) => s.toggleSidebar);
  const mode = useUiStore((s) => s.mode);
  const setMode = useUiStore((s) => s.setMode);
  const assistant = user?.assistant_name || "ASSISTANT";
  const items = navForRank(user?.rank_level ?? 0);

  return (
    <aside
      className={cn(
        "flex flex-col border-r border-[#1E90FF33] bg-bg-surface min-h-screen transition-all shrink-0",
        collapsed ? "w-16" : "w-56",
      )}
    >
      <div className={cn("p-4 border-b border-[#1E90FF22]", collapsed && "px-2 text-center")}>
        <Link href="/dashboard" className="flex items-center gap-2 no-underline">
          <Image
            src="/ap-police-logo.svg"
            alt="AP Police"
            width={collapsed ? 32 : 36}
            height={collapsed ? 32 : 36}
            className="shrink-0"
          />
          {!collapsed && (
            <span className="text-accent-cyan font-black tracking-[0.2em] text-lg leading-none">SHER</span>
          )}
        </Link>
        {!collapsed && (
          <div className="mt-2 text-[10px] text-text-secondary leading-snug">
            {user?.full_name}
            <br />
            {user?.rank} · AI: {assistant}
          </div>
        )}
      </div>

      <nav className="flex-1 flex flex-col gap-1 p-2 overflow-y-auto">
        {items.map((item) => {
          const label = item.labelKey.startsWith("nav.") || item.labelKey.startsWith("dashboard.")
            ? t(item.labelKey)
            : EXTRA_LABELS[item.href] ?? item.href;
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              title={label}
              className={cn(
                "rounded-lg px-3 py-2 text-sm no-underline transition-colors",
                active
                  ? "bg-accent-cyan text-bg-primary font-semibold"
                  : "text-text-secondary hover:bg-bg-elevated hover:text-white",
                collapsed && "px-2 text-center text-xs",
              )}
            >
              {collapsed ? label.charAt(0) : label}
            </Link>
          );
        })}
      </nav>

      <div className="p-2 border-t border-[#1E90FF22] space-y-1">
        <button
          type="button"
          onClick={toggleSidebar}
          className="w-full text-xs py-1.5 rounded-lg border border-[#3D4F6B] text-text-muted hover:text-white"
        >
          {collapsed ? "»" : "« Collapse"}
        </button>
        <button
          type="button"
          onClick={() => setMode(mode === "3d" ? "2d" : "3d")}
          className="w-full text-xs py-2 rounded-lg border border-[#3D4F6B] bg-bg-elevated text-text-secondary hover:text-white"
        >
          {collapsed ? (mode === "3d" ? "3" : "2") : mode === "3d" ? "Switch to 2D" : "Switch to 3D"}
        </button>
        <button
          type="button"
          onClick={() => {
            clear();
            router.replace("/login");
          }}
          className="w-full text-xs py-2 rounded-lg border border-[#3D4F6B] text-text-secondary hover:text-white"
        >
          {collapsed ? "↪" : "Log out"}
        </button>
      </div>
    </aside>
  );
}

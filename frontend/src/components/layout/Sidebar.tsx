"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";
import {
  LayoutDashboard,
  Map,
  MessageSquare,
  FileText,
  FileCheck,
  FilePlus,
  Bell,
  Users,
  Search,
  Scale,
  Calendar,
  Shield,
  LockKeyhole,
  BookOpen,
  CheckSquare,
  Gavel,
  ShieldAlert,
  Network,
  BarChart3,
  Settings,
  Layers,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Monitor,
  type LucideIcon,
} from "lucide-react";
import Image from "next/image";
import { useAuthStore } from "@/stores/authStore";
import { useUiStore } from "@/stores/uiStore";
import { navForRank } from "@/lib/nav";
import { cn } from "@/lib/cn";

const ICON_MAP: Record<string, LucideIcon> = {
  "/dashboard": LayoutDashboard,
  "/map": Map,
  "/chat": MessageSquare,
  "/documents": FileText,
  "/briefing": FileCheck,
  "/cases/new": FilePlus,
  "/alerts": Bell,
  "/persons": Users,
  "/bolo": Search,
  "/bail-monitor": Scale,
  "/court-calendar": Calendar,
  "/warrants": Shield,
  "/custody": LockKeyhole,
  "/gd": BookOpen,
  "/tasks": CheckSquare,
  "/law-reference": Gavel,
  "/pocso": ShieldAlert,
  "/gang-network": Network,
  "/statistics": BarChart3,
  "/settings": Settings,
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
  const assistant = user?.assistant_name || "SHER";
  const items = navForRank(user?.rank_level ?? 0);

  return (
    <aside
      className={cn(
        "flex flex-col border-r border-[#1E90FF22] bg-bg-surface min-h-screen transition-all duration-200 shrink-0",
        collapsed ? "w-[60px]" : "w-[220px]",
      )}
    >
      {/* Logo */}
      <div className={cn(
        "flex items-center gap-3 border-b border-[#1E90FF1A] h-16 px-4",
        collapsed && "justify-center px-0",
      )}>
        <div className="relative shrink-0">
          <Image
            src="/ap-police-logo.svg"
            alt="AP Police"
            width={32}
            height={32}
            className="rounded-full"
          />
          <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-status-success border-2 border-bg-surface" />
        </div>
        {!collapsed && (
          <div>
            <p className="text-accent-cyan font-black tracking-[0.2em] text-base leading-none">SHER</p>
            <p className="text-text-muted text-[9px] leading-tight mt-0.5 truncate max-w-[120px]">
              {user?.rank ?? "Officer"} · {assistant}
            </p>
          </div>
        )}
      </div>

      {/* Nav items */}
      <nav className="flex-1 flex flex-col gap-0.5 p-2 overflow-y-auto">
        {items.map((item) => {
          const label = t(item.labelKey, item.labelKey.split(".").at(-1) ?? item.href);
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = ICON_MAP[item.href] ?? Layers;

          return (
            <Link
              key={item.href}
              href={item.href}
              title={collapsed ? label : undefined}
              className={cn(
                "group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm no-underline transition-all duration-150",
                active
                  ? "bg-accent-cyan/15 text-accent-cyan border border-accent-cyan/30"
                  : "text-text-secondary hover:bg-bg-elevated hover:text-white border border-transparent",
                collapsed && "justify-center px-0",
              )}
            >
              <Icon
                size={17}
                strokeWidth={active ? 2.5 : 1.8}
                className={cn(
                  "shrink-0 transition-colors",
                  active ? "text-accent-cyan" : "text-text-muted group-hover:text-white",
                )}
              />
              {!collapsed && (
                <span className="truncate font-medium text-[13px]">{label}</span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Footer controls */}
      <div className={cn(
        "border-t border-[#1E90FF1A] p-2 space-y-1",
      )}>
        <button
          type="button"
          onClick={() => setMode(mode === "3d" ? "2d" : "3d")}
          title={collapsed ? (mode === "3d" ? "Switch to 2D" : "Switch to 3D") : undefined}
          className={cn(
            "group w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-xs text-text-muted hover:text-white hover:bg-bg-elevated transition-all border border-transparent",
            collapsed && "justify-center px-0",
          )}
        >
          <Monitor size={15} strokeWidth={1.8} className="shrink-0" />
          {!collapsed && <span>{mode === "3d" ? "2D Mode" : "3D Mode"}</span>}
        </button>

        <button
          type="button"
          onClick={toggleSidebar}
          title={collapsed ? "Expand sidebar" : undefined}
          className={cn(
            "group w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-xs text-text-muted hover:text-white hover:bg-bg-elevated transition-all border border-transparent",
            collapsed && "justify-center px-0",
          )}
        >
          {collapsed ? (
            <ChevronRight size={15} strokeWidth={1.8} />
          ) : (
            <>
              <ChevronLeft size={15} strokeWidth={1.8} className="shrink-0" />
              <span>Collapse</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => { clear(); router.replace("/login"); }}
          title={collapsed ? "Log out" : undefined}
          className={cn(
            "group w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-xs text-text-muted hover:text-status-critical hover:bg-[#FF2D5511] transition-all border border-transparent",
            collapsed && "justify-center px-0",
          )}
        >
          <LogOut size={15} strokeWidth={1.8} className="shrink-0" />
          {!collapsed && <span>Log out</span>}
        </button>
      </div>
    </aside>
  );
}

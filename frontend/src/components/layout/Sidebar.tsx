"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard, Map, MessageSquare, FileText, FilePlus, Bell, Users,
  Scale, Calendar, Shield, LockKeyhole, BookOpen, CheckSquare,
  Gavel, ShieldAlert, Network, BarChart3, Settings, Layers,
  ChevronLeft, ChevronRight, ChevronDown, LogOut, Car, Banknote, Vote,
  CloudLightning, UserCog, Footprints, GraduationCap, ScrollText, Package,
  Handshake, HeartHandshake, ClipboardList, FileDown, Timer, type LucideIcon,
  Fingerprint, Microscope, AlertTriangle, Building2, Siren, Eye, Search,
} from "lucide-react";
import { useAuthStore } from "@/stores/authStore";
import { useUiStore } from "@/stores/uiStore";
import { useAlertStore } from "@/stores/alertStore";
import { cn } from "@/lib/cn";

// ── Navigation structure ───────────────────────────────────────────────────────

type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  badge?: "critical" | "warning";
};

type NavSection = {
  id: string;
  label: string;
  icon: LucideIcon;
  items: NavItem[];
};

const NAV: NavSection[] = [
  {
    id: "command",
    label: "Command",
    icon: LayoutDashboard,
    items: [
      { href: "/dashboard",    label: "Dashboard",    icon: LayoutDashboard },
      { href: "/map",          label: "Ops Map",       icon: Map },
      { href: "/chat",         label: "AI Command",    icon: MessageSquare },
      { href: "/alerts",       label: "Alerts",        icon: Bell, badge: "critical" },
      { href: "/briefing",     label: "Daily Brief",   icon: ClipboardList },
      { href: "/daily-report", label: "Daily Report",  icon: FileDown },
      { href: "/statistics",   label: "Analytics",     icon: BarChart3 },
    ],
  },
  {
    id: "cases",
    label: "Cases",
    icon: FilePlus,
    items: [
      { href: "/cases",          label: "All Cases",      icon: FilePlus },
      { href: "/cases/new",      label: "Register FIR",   icon: FilePlus },
      { href: "/case-diary",     label: "Case Diary",     icon: ScrollText },
      { href: "/court-calendar", label: "Court Calendar", icon: Calendar },
      { href: "/bail-monitor",   label: "Bail Monitor",   icon: Scale },
      { href: "/warrants",       label: "Warrants",       icon: Shield },
      { href: "/remand",         label: "Remand",         icon: Timer },
      { href: "/law-reference",  label: "Law Reference",  icon: Gavel },
      { href: "/templates",      label: "Templates",      icon: FileText },
    ],
  },
  {
    id: "intelligence",
    label: "Intelligence",
    icon: Network,
    items: [
      { href: "/persons",          label: "Persons DB",      icon: Users },
      { href: "/history-sheets",   label: "History Sheets",  icon: Fingerprint },
      { href: "/bolo",             label: "BOLO",            icon: Search },
      { href: "/gang-network",     label: "Gang Network",    icon: Network },
      { href: "/missing-persons",  label: "Missing Persons", icon: Eye, badge: "warning" },
      { href: "/cybercrime",       label: "Cyber Crime",     icon: Siren },
      { href: "/ndps",             label: "NDPS",            icon: ShieldAlert },
      { href: "/pocso",            label: "POCSO",           icon: AlertTriangle },
      { href: "/financial-crime",  label: "Financial Crime", icon: Banknote },
      { href: "/anti-corruption",  label: "Anti-Corruption", icon: Building2 },
      { href: "/inter-agency",     label: "Inter-Agency",    icon: Layers },
      { href: "/traffic",          label: "Traffic",         icon: Car },
    ],
  },
  {
    id: "operations",
    label: "Operations",
    icon: LockKeyhole,
    items: [
      { href: "/custody",       label: "Custody",          icon: LockKeyhole },
      { href: "/lockup",        label: "Lockup Register",  icon: LockKeyhole },
      { href: "/evidence-room", label: "Evidence Room",    icon: Package },
      { href: "/malkhana",      label: "Malkhana",         icon: Package },
      { href: "/forensics",     label: "Forensics",        icon: Microscope },
      { href: "/inquest",       label: "Inquest",          icon: ScrollText },
      { href: "/gd",            label: "General Diary",    icon: BookOpen },
      { href: "/tasks",         label: "Tasks",            icon: CheckSquare },
    ],
  },
  {
    id: "welfare",
    label: "Welfare & Law",
    icon: HeartHandshake,
    items: [
      { href: "/victim-support",       label: "Victim Support", icon: HeartHandshake },
      { href: "/victim-compensation",  label: "Compensation",   icon: Handshake },
      { href: "/mediation",            label: "Mediation",      icon: Handshake },
    ],
  },
  {
    id: "admin",
    label: "Admin",
    icon: Settings,
    items: [
      { href: "/personnel", label: "Personnel",   icon: UserCog },
      { href: "/beats",     label: "Beat System",  icon: Footprints },
      { href: "/training",  label: "Training",     icon: GraduationCap },
      { href: "/elections", label: "Elections",    icon: Vote },
      { href: "/disaster",  label: "Disaster Mgmt", icon: CloudLightning },
      { href: "/documents", label: "Documents",    icon: FileText },
      { href: "/settings",  label: "Settings",     icon: Settings },
    ],
  },
];

// ── Which section contains the current pathname? ──────────────────────────────

function findActiveSection(pathname: string): string | null {
  for (const section of NAV) {
    if (section.items.some(
      (item) => pathname === item.href || pathname.startsWith(`${item.href}/`),
    )) {
      return section.id;
    }
  }
  return null;
}

// ─────────────────────────────────────────────────────────────────────────────

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const clear = useAuthStore((s) => s.clear);
  const collapsed = useUiStore((s) => s.sidebarCollapsed);
  const toggleSidebar = useUiStore((s) => s.toggleSidebar);
  const alertCount = useAlertStore((s) => s.items.filter((a) => !a.is_read).length);

  // Auto-expand the section that contains the current route
  const [expandedId, setExpandedId] = useState<string | null>(
    () => findActiveSection(pathname),
  );

  // Keep expanded when navigating within a section
  useEffect(() => {
    const active = findActiveSection(pathname);
    if (active) setExpandedId(active);
  }, [pathname]);

  const toggle = (id: string) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  return (
    <aside
      className={cn(
        "flex flex-col shrink-0 transition-all duration-200 overflow-hidden border-r",
        collapsed ? "w-12" : "w-52",
      )}
      style={{
        background: "rgba(4,13,26,0.96)",
        borderColor: "rgba(0,212,255,0.08)",
        height: "calc(100vh - 48px)",
        position: "sticky",
        top: 48,
        backdropFilter: "blur(8px)",
      }}
    >
      <nav className="flex-1 overflow-y-auto py-2">
        {NAV.map((section) => {
          const isExpanded = expandedId === section.id;
          const SectionIcon = section.icon;
          const hasActiveChild = section.items.some(
            (item) => pathname === item.href || pathname.startsWith(`${item.href}/`),
          );
          const childCount = section.items.length;

          return (
            <div key={section.id}>
              {/* ── Section header (parent) ─────────────────────────── */}
              <button
                type="button"
                onClick={() => toggle(section.id)}
                className={cn(
                  "w-full flex items-center gap-2 px-3 py-2 transition-all duration-150 relative",
                  hasActiveChild
                    ? "text-[#00D4FF]"
                    : "text-[rgba(255,255,255,0.45)] hover:text-[rgba(255,255,255,0.75)]",
                  isExpanded && "text-[rgba(255,255,255,0.75)]",
                  collapsed && "justify-center px-0",
                )}
                title={collapsed ? section.label : undefined}
              >
                {/* Active indicator stripe */}
                {hasActiveChild && (
                  <div
                    className="absolute left-0 top-1 bottom-1 w-0.5 rounded-full"
                    style={{ background: "#00D4FF" }}
                  />
                )}

                <SectionIcon
                  size={14}
                  strokeWidth={hasActiveChild ? 2.2 : 1.6}
                  className="shrink-0"
                />

                {!collapsed && (
                  <>
                    <span className="flex-1 text-left text-[12px] font-semibold tracking-wide uppercase">
                      {section.label}
                    </span>
                    <ChevronDown
                      size={12}
                      className="shrink-0 transition-transform duration-200"
                      style={{ transform: isExpanded ? "rotate(0deg)" : "rotate(-90deg)" }}
                    />
                  </>
                )}
              </button>

              {/* ── Children — max-height accordion ─────────────────── */}
              {!collapsed && (
                <div
                  style={{
                    maxHeight: isExpanded ? `${childCount * 34}px` : 0,
                    overflow: "hidden",
                    transition: "max-height 0.2s ease",
                  }}
                >
                  {section.items.map((item) => {
                    const active =
                      pathname === item.href || pathname.startsWith(`${item.href}/`);
                    const Icon = item.icon;
                    const showAlertBadge = item.badge === "critical" && item.href === "/alerts" && alertCount > 0;

                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        className={cn(
                          "flex items-center gap-2 pl-8 pr-3 py-[7px] no-underline transition-all duration-100 relative",
                          active
                            ? "text-[#00D4FF] bg-[rgba(0,212,255,0.06)]"
                            : "text-[rgba(255,255,255,0.38)] hover:text-[rgba(255,255,255,0.72)] hover:bg-[rgba(255,255,255,0.02)]",
                        )}
                      >
                        {/* Active child dot */}
                        {active && (
                          <div
                            className="absolute left-4 w-1 h-1 rounded-full"
                            style={{ background: "#00D4FF" }}
                          />
                        )}
                        <Icon
                          size={13}
                          strokeWidth={active ? 2 : 1.5}
                          className="shrink-0"
                        />
                        <span className="truncate text-[12px]">{item.label}</span>

                        {/* Alert badge */}
                        {showAlertBadge && (
                          <span
                            className="ml-auto font-mono text-[10px] font-bold text-white rounded-full min-w-[16px] h-[16px] flex items-center justify-center px-1"
                            style={{ background: "#FF2D55" }}
                          >
                            {alertCount > 9 ? "9+" : alertCount}
                          </span>
                        )}
                        {/* Warning badge (not alert count) */}
                        {item.badge === "warning" && !showAlertBadge && (
                          <div
                            className="ml-auto w-1.5 h-1.5 rounded-full"
                            style={{ background: "#FF9500" }}
                          />
                        )}
                      </Link>
                    );
                  })}
                </div>
              )}

              {/* ── Collapsed mode: show just icons of children ─────── */}
              {collapsed && (
                <div>
                  {section.items.map((item) => {
                    const active =
                      pathname === item.href || pathname.startsWith(`${item.href}/`);
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        title={item.label}
                        className={cn(
                          "flex justify-center py-1.5 transition-colors",
                          active
                            ? "text-[#00D4FF]"
                            : "text-[rgba(255,255,255,0.25)] hover:text-[rgba(255,255,255,0.6)]",
                        )}
                      >
                        <Icon size={13} strokeWidth={active ? 2 : 1.5} />
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {/* ── Footer ──────────────────────────────────────────────────── */}
      <div
        className="border-t py-1.5"
        style={{ borderColor: "rgba(0,212,255,0.07)" }}
      >
        <button
          type="button"
          onClick={toggleSidebar}
          className={cn(
            "w-full flex items-center gap-2 px-3 py-2 text-[rgba(255,255,255,0.28)] hover:text-[rgba(255,255,255,0.55)] transition-all text-[11px]",
            collapsed && "justify-center px-0",
          )}
        >
          {collapsed ? (
            <ChevronRight size={13} />
          ) : (
            <>
              <ChevronLeft size={13} />
              <span>Collapse</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => {
            clear();
            router.replace("/login");
          }}
          className={cn(
            "w-full flex items-center gap-2 px-3 py-2 text-[rgba(255,255,255,0.28)] hover:text-[#FF2D55] transition-all text-[11px]",
            collapsed && "justify-center px-0",
          )}
        >
          <LogOut size={13} />
          {!collapsed && <span>Log Out</span>}
        </button>
      </div>
    </aside>
  );
}

/** Rank-aware navigation (min rank_level from rbac.py). */

import { MODULES } from "@/lib/modules";

export type NavItem = {
  href: string;
  labelKey: string;
  minRank: number;
};

const CORE_HREFS = new Set([
  "/dashboard",
  "/map",
  "/chat",
  "/documents",
  "/briefing",
  "/cases/new",
  "/alerts",
  "/persons",
  "/bolo",
  "/bail-monitor",
  "/court-calendar",
  "/warrants",
  "/custody",
  "/gd",
  "/tasks",
  "/law-reference",
  "/pocso",
  "/gang-network",
  "/statistics",
  "/settings",
]);

const CORE_NAV: NavItem[] = [
  { href: "/dashboard", labelKey: "nav.dashboard", minRank: 2 },
  { href: "/map", labelKey: "nav.map", minRank: 3 },
  { href: "/chat", labelKey: "modules.chat", minRank: 3 },
  { href: "/documents", labelKey: "modules.documents", minRank: 3 },
  { href: "/briefing", labelKey: "modules.briefing", minRank: 4 },
  { href: "/cases/new", labelKey: "dashboard.new_fir", minRank: 2 },
  { href: "/alerts", labelKey: "nav.alerts", minRank: 3 },
  { href: "/persons", labelKey: "nav.persons", minRank: 4 },
  { href: "/bolo", labelKey: "nav.bolo", minRank: 5 },
  { href: "/bail-monitor", labelKey: "nav.bail", minRank: 6 },
  { href: "/court-calendar", labelKey: "nav.court", minRank: 6 },
  { href: "/warrants", labelKey: "nav.warrants", minRank: 6 },
  { href: "/custody", labelKey: "nav.custody", minRank: 5 },
  { href: "/gd", labelKey: "nav.gd", minRank: 2 },
  { href: "/tasks", labelKey: "nav.tasks", minRank: 3 },
  { href: "/law-reference", labelKey: "modules.law", minRank: 3 },
  { href: "/pocso", labelKey: "modules.pocso", minRank: 5 },
  { href: "/gang-network", labelKey: "modules.gang_network", minRank: 8 },
  { href: "/statistics", labelKey: "modules.statistics", minRank: 7 },
  { href: "/settings", labelKey: "nav.settings", minRank: 2 },
];

const EXTRA_NAV: NavItem[] = MODULES.filter((m) => !CORE_HREFS.has(`/${m.slug}`)).map((m) => ({
  href: `/${m.slug}`,
  labelKey: m.titleKey,
  minRank: m.minRank,
}));

export const NAV_ITEMS: NavItem[] = [...CORE_NAV, ...EXTRA_NAV];

export function navForRank(rankLevel: number): NavItem[] {
  const seen = new Set<string>();
  return NAV_ITEMS.filter((item) => {
    if (item.minRank > rankLevel) return false;
    if (seen.has(item.href)) return false;
    seen.add(item.href);
    return true;
  });
}

export type MapScope = "STATION" | "CIRCLE" | "DISTRICT" | "STATE";

export function mapScopeFromRank(rankLevel: number): MapScope {
  if (rankLevel >= 14) return "STATE";
  if (rankLevel >= 11) return "DISTRICT";
  if (rankLevel >= 8) return "CIRCLE";
  return "STATION";
}

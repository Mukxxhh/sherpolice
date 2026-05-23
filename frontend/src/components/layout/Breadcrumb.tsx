"use client";

import { useRouter, usePathname } from "next/navigation";

interface Crumb {
  label: string;
  href: string;
}

const LABELS: Record<string, string> = {
  dashboard: "Dashboard",
  cases: "Cases",
  warrants: "Warrants",
  "court-calendar": "Court Calendar",
  "missing-persons": "Missing Persons",
  "gang-network": "Gang Network",
  cybercrime: "Cybercrime",
  ndps: "NDPS & Special Acts",
  pocso: "POCSO Module",
  "history-sheets": "History Sheets",
  intelligence: "Intelligence",
  evidence: "Evidence Room",
  "evidence-room": "Evidence Room",
  forensics: "Forensic Guidance",
  "victim-support": "Victim Support",
  "victim-compensation": "Victim Compensation",
  elections: "Elections",
  disaster: "Disaster Response",
  personnel: "Personnel",
  "anti-corruption": "Anti-Corruption",
  "witness-protection": "Witness Protection",
  "inter-agency": "Inter-Agency",
  "financial-crime": "Financial Crime",
  traffic: "Traffic & Accidents",
  briefing: "Morning Briefing",
  map: "Live Map",
  chat: "AI Assistant",
  new: "New",
  settings: "Settings",
  gd: "General Diary",
  alerts: "Alerts",
  persons: "Persons",
  bolo: "BOLO",
  bail: "Bail Monitor",
  custody: "Custody",
  lockup: "Lockup Register",
  documents: "Documents",
  "law-reference": "Law Reference",
  statistics: "Statistics",
  training: "Training",
  templates: "Templates",
  remand: "Remand",
  inquest: "Inquest",
  malkhana: "Malkhana",
  mediation: "Mediation",
  tasks: "Tasks",
  "case-diary": "Case Diary",
  "daily-report": "Daily Report",
  stations: "Stations",
  beats: "Beats",
  onboarding: "Onboarding",
};

function buildCrumbs(pathname: string): Crumb[] {
  const parts = pathname.split("/").filter(Boolean);
  const crumbs: Crumb[] = [{ label: "Dashboard", href: "/dashboard" }];

  parts.forEach((part, i) => {
    const isId = /^[0-9a-f-]{36}$/.test(part);
    crumbs.push({
      label: isId
        ? "Detail"
        : (LABELS[part] ?? part.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())),
      href: "/" + parts.slice(0, i + 1).join("/"),
    });
  });

  return crumbs;
}

export function Breadcrumb() {
  const router = useRouter();
  const pathname = usePathname();

  if (pathname === "/dashboard" || pathname === "/login" || pathname === "/onboarding") {
    return null;
  }

  const crumbs = buildCrumbs(pathname);
  const parent = crumbs[crumbs.length - 2];

  return (
    <div className="flex items-center gap-2 px-4 py-2 border-b border-[rgba(0,212,255,0.08)] bg-[rgba(4,13,26,0.5)] flex-shrink-0">
      {/* Back button */}
      {parent && (
        <button
          onClick={() => router.push(parent.href)}
          className="flex items-center gap-1.5 text-micro font-mono text-[rgba(0,212,255,0.6)] hover:text-[#00D4FF] transition-colors mr-2 group"
        >
          <svg
            width="13"
            height="13"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          >
            <polyline points="15 18 9 12 15 6" />
          </svg>
          <span className="group-hover:underline">Back</span>
        </button>
      )}

      {parent && (
        <span className="text-[rgba(255,255,255,0.15)] text-micro">|</span>
      )}

      {/* Trail */}
      <nav className="flex items-center gap-1">
        {crumbs.map((crumb, i) => {
          const isLast = i === crumbs.length - 1;
          return (
            <span key={crumb.href} className="flex items-center gap-1">
              {i > 0 && (
                <span className="text-[rgba(255,255,255,0.2)] text-micro mx-0.5">
                  /
                </span>
              )}
              {isLast ? (
                <span className="text-micro font-mono text-[rgba(255,255,255,0.7)]">
                  {crumb.label}
                </span>
              ) : (
                <button
                  onClick={() => router.push(crumb.href)}
                  className="text-micro font-mono text-[rgba(255,255,255,0.35)] hover:text-[rgba(255,255,255,0.7)] transition-colors hover:underline"
                >
                  {crumb.label}
                </button>
              )}
            </span>
          );
        })}
      </nav>
    </div>
  );
}

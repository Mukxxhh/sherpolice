"use client";

import { useEffect, useState } from "react";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { apiFetch } from "@/lib/api";
import { ModuleHub, type SubSection, type RecentItem } from "@/components/ui/ModuleHub";

interface CaseRow {
  id: string;
  fir_number?: string | null;
  case_number?: string | null;
  title: string;
  status: string;
  priority_score: number;
  priority_level: string;
  category: string;
  incident_date: string;
}

const SECTIONS: SubSection[] = [
  {
    id: "register",
    title: "Register New FIR",
    description: "File a new First Information Report. Auto-detects BNS / IPC based on incident date.",
    href: "/cases/new",
    icon: "+",
    color: "#30D158",
  },
  {
    id: "priority",
    title: "Priority Queue",
    description: "Cases ranked by AI-computed urgency score. Critical and POCSO cases surface first.",
    href: "/cases?filter=priority",
    icon: "⚠",
    color: "#FF2D55",
    urgent: true,
  },
  {
    id: "pocso",
    title: "POCSO Module",
    description: "Child protection cases. Automatic critical priority. Strict 60-day charge-sheet tracking.",
    href: "/pocso",
    icon: "◆",
    color: "#FF2D55",
  },
  {
    id: "cybercrime",
    title: "Cybercrime Cases",
    description: "UPI fraud, sextortion, online cheating. Integrated 1930 helpline protocol.",
    href: "/cybercrime",
    icon: "⬡",
    color: "#1E90FF",
  },
  {
    id: "ndps",
    title: "NDPS Cases",
    description: "Narcotic offences. Property seizure, chain-of-custody, mandatory remand tracking.",
    href: "/ndps",
    icon: "◇",
    color: "#FF9500",
  },
  {
    id: "diary",
    title: "Case Diary",
    description: "Daily case progress log. Court submission format with auto-generated narrative.",
    href: "/case-diary",
    icon: "◈",
    color: "#00D4FF",
  },
];

const PRIORITY_COLORS: Record<string, string> = {
  critical: "#FF2D55",
  high: "#FF9500",
  medium: "#1E90FF",
  low: "#30D158",
};

export default function CasesPage() {
  const { token } = useRequireAuth();
  const [cases, setCases] = useState<CaseRow[] | null>(null);

  useEffect(() => {
    if (!token) return;
    apiFetch<CaseRow[]>("/api/v1/cases?limit=20", { token })
      .then(setCases)
      .catch(() => setCases([]));
  }, [token]);

  const total = cases?.length ?? 0;
  const critical = cases?.filter((c) => c.priority_level === "critical").length ?? 0;
  const open = cases?.filter((c) => c.status === "open").length ?? 0;
  const pocso = cases?.filter((c) => c.category === "pocso" || c.category === "is_pocso").length ?? 0;

  const recentItems: RecentItem[] = (cases ?? []).slice(0, 8).map((c) => ({
    id: c.id,
    title: c.title,
    subtitle: `${c.fir_number ?? c.case_number ?? "—"} · ${c.incident_date} · ${c.category.toUpperCase()}`,
    href: `/cases/${c.id}`,
    badge: c.priority_level.toUpperCase(),
    badgeColor: PRIORITY_COLORS[c.priority_level] ?? "#00D4FF",
  }));

  const sectionsWithBadges = SECTIONS.map((s) => {
    if (s.id === "priority") return { ...s, badge: critical > 0 ? `${critical} CRITICAL` : undefined };
    if (s.id === "pocso") return { ...s, badge: pocso > 0 ? pocso : undefined };
    return s;
  });

  return (
    <ModuleHub
      title="Cases & FIR"
      description="Central case management. Register FIRs, track priority queue, manage special-category offences."
      icon="◈"
      accentColor="#00D4FF"
      stats={[
        { label: "TOTAL CASES", value: cases === null ? "—" : total, color: "#00D4FF" },
        { label: "OPEN", value: cases === null ? "—" : open, color: "#1E90FF" },
        { label: "CRITICAL", value: cases === null ? "—" : critical, color: "#FF2D55" },
        { label: "POCSO", value: cases === null ? "—" : pocso, color: "#FF9500" },
      ]}
      sections={sectionsWithBadges}
      recent={recentItems}
      recentTitle="RECENT CASES"
      loading={cases === null}
    />
  );
}

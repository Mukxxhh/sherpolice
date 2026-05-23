"use client";

import { ModuleHub, type SubSection } from "@/components/ui/ModuleHub";

const SECTIONS: SubSection[] = [
  {
    id: "search",
    title: "Search History Sheets",
    description: "Lookup by name, alias, aadhaar, or history sheet number. Biometric cross-match.",
    href: "/history-sheets?view=search",
    icon: "⬡",
    color: "#00D4FF",
  },
  {
    id: "rowdy",
    title: "Rowdy Sheets",
    description: "Rowdy, goonda and habitual offender register. Annual review status.",
    href: "/history-sheets?type=rowdy",
    icon: "◉",
    color: "#FF9500",
    urgent: true,
  },
  {
    id: "register",
    title: "Register History Sheet",
    description: "Create new history sheet for repeat offenders. Auto-cross-links open warrants.",
    href: "/history-sheets/new",
    icon: "+",
    color: "#30D158",
  },
  {
    id: "surveillance",
    title: "Under Surveillance",
    description: "Active surveillance list. CI reporting schedule, last contact tracking.",
    href: "/history-sheets?view=surveillance",
    icon: "◆",
    color: "#FF2D55",
  },
  {
    id: "antecedents",
    title: "Criminal Antecedents",
    description: "Prior convictions, bail history, known associates, MO (modus operandi).",
    href: "/history-sheets?view=antecedents",
    icon: "◇",
    color: "#1E90FF",
  },
  {
    id: "gang",
    title: "Gang Network Link",
    description: "Associate mapping. View history sheet holder on gang network visualization.",
    href: "/gang-network",
    icon: "◈",
    color: "#1E90FF",
  },
];

export default function HistorySheetsPage() {
  return (
    <ModuleHub
      title="History Sheets"
      description="Known criminal records, rowdy sheets, habitual offender registry, and surveillance tracking."
      icon="◉"
      accentColor="#FF9500"
      stats={[
        { label: "TOTAL REGISTERED", value: "—", color: "#FF9500" },
        { label: "ROWDY SHEETS", value: "—", color: "#FF2D55" },
        { label: "UNDER SURVEILLANCE", value: "—", color: "#FF9500" },
        { label: "RECENTLY ADDED", value: "—", color: "#30D158" },
      ]}
      sections={SECTIONS}
      recentTitle="RECENTLY UPDATED RECORDS"
    />
  );
}

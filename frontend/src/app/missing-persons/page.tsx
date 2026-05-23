"use client";

import { ModuleHub, type SubSection } from "@/components/ui/ModuleHub";

const SECTIONS: SubSection[] = [
  {
    id: "register",
    title: "Register Missing Person",
    description: "File missing person report. Auto-generates BOLO alert and uploads to state portal.",
    href: "/missing-persons/new",
    icon: "+",
    color: "#30D158",
  },
  {
    id: "bolo",
    title: "Active BOLO Alerts",
    description: "Be On Lookout alerts broadcast to all stations. Filter by district, gender, age.",
    href: "/bolo",
    icon: "⚠",
    color: "#FF2D55",
    urgent: true,
  },
  {
    id: "trafficking",
    title: "Trafficking Risk Assessment",
    description: "AI-computed trafficking risk score. Auto-escalates high-risk cases to ATC unit.",
    href: "/missing-persons?view=trafficking",
    icon: "◆",
    color: "#FF9500",
  },
  {
    id: "children",
    title: "Missing Children",
    description: "Sub-16 missing persons. Child Welfare Committee notification. POCSO cross-link.",
    href: "/missing-persons?filter=children",
    icon: "◈",
    color: "#FF2D55",
  },
  {
    id: "recovered",
    title: "Recovered Persons",
    description: "Reunification tracking. Mark as recovered, update state portal, close alert.",
    href: "/missing-persons?filter=recovered",
    icon: "◉",
    color: "#30D158",
  },
  {
    id: "database",
    title: "State Database Link",
    description: "Cross-reference with AP State Missing Persons Database and NCMIS portal.",
    href: "/missing-persons?view=database",
    icon: "⬡",
    color: "#1E90FF",
  },
];

export default function MissingPersonsPage() {
  return (
    <ModuleHub
      title="Missing Persons Tracker"
      description="Missing persons registry with trafficking risk assessment. Integrated BOLO and state portal upload."
      icon="◇"
      accentColor="#FF9500"
      stats={[
        { label: "ACTIVE CASES", value: "—", color: "#FF9500" },
        { label: "CHILDREN", value: "—", color: "#FF2D55" },
        { label: "HIGH RISK", value: "—", color: "#FF2D55" },
        { label: "RECOVERED 30D", value: "—", color: "#30D158" },
      ]}
      sections={SECTIONS}
      recentTitle="RECENTLY REPORTED MISSING"
    />
  );
}

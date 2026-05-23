"use client";

import { ModuleHub, type SubSection } from "@/components/ui/ModuleHub";

const SECTIONS: SubSection[] = [
  {
    id: "roster",
    title: "Duty Roster",
    description: "Current shift assignments, beat allocation, and duty chart for all station personnel.",
    href: "/personnel?view=roster",
    icon: "◈",
    color: "#00D4FF",
  },
  {
    id: "beats",
    title: "Beat Assignment",
    description: "Geographic beat map. Assign officers to beats, track patrol coverage.",
    href: "/beats",
    icon: "◇",
    color: "#1E90FF",
  },
  {
    id: "leaves",
    title: "Leave & Absence",
    description: "Leave applications, sick leave, emergency leave. Strength chart per shift.",
    href: "/personnel?view=leaves",
    icon: "◉",
    color: "#FF9500",
  },
  {
    id: "training",
    title: "Training & Development",
    description: "Mandatory training schedules, certification tracking, refresher courses.",
    href: "/training",
    icon: "◆",
    color: "#30D158",
  },
  {
    id: "transfers",
    title: "Transfers & Orders",
    description: "Transfer notices, joining reports, posting orders from district HQ.",
    href: "/personnel?view=transfers",
    icon: "⬡",
    color: "#FF9500",
  },
  {
    id: "acr",
    title: "ACR & Conduct",
    description: "Annual Confidential Reports, commendations, and conduct record.",
    href: "/personnel?view=acr",
    icon: "⊕",
    color: "#1E90FF",
  },
];

export default function PersonnelPage() {
  return (
    <ModuleHub
      title="Personnel Management"
      description="Duty roster, beat allocation, leave management, training schedule, and transfer orders."
      icon="◉"
      accentColor="#00D4FF"
      stats={[
        { label: "TOTAL STRENGTH", value: "—", color: "#00D4FF" },
        { label: "ON DUTY", value: "—", color: "#30D158" },
        { label: "ON LEAVE", value: "—", color: "#FF9500" },
        { label: "TRAINING", value: "—", color: "#1E90FF" },
      ]}
      sections={SECTIONS}
      recentTitle="RECENT ORDERS & NOTICES"
    />
  );
}

"use client";

import { ModuleHub, type SubSection } from "@/components/ui/ModuleHub";

const SECTIONS: SubSection[] = [
  {
    id: "log",
    title: "Log New Evidence",
    description: "Enter new Malkhana property. Auto-generates MO number, assigns custodian.",
    href: "/evidence-room/new",
    icon: "+",
    color: "#30D158",
  },
  {
    id: "malkhana",
    title: "Malkhana Register",
    description: "Full inventory of seized property. Condition checks, court submission tracking.",
    href: "/malkhana",
    icon: "◈",
    color: "#00D4FF",
  },
  {
    id: "digital",
    title: "Digital Evidence",
    description: "Device hash verification, forensic analysis requests, data extraction logs.",
    href: "/evidence-room?type=digital",
    icon: "⬡",
    color: "#1E90FF",
  },
  {
    id: "narcotics",
    title: "NDPS Seized Items",
    description: "Drug seizure inventory. Weight, type, source. Court exhibit status.",
    href: "/evidence-room?type=narcotics",
    icon: "◇",
    color: "#FF9500",
  },
  {
    id: "weapons",
    title: "Weapons & Arms",
    description: "Seized arms and ammunition register. Ballistics report linkage.",
    href: "/evidence-room?type=weapons",
    icon: "◉",
    color: "#FF2D55",
    urgent: true,
  },
  {
    id: "disposal",
    title: "Disposal & Return",
    description: "Court-ordered disposal, property return to complainant, destruction certificates.",
    href: "/evidence-room?view=disposal",
    icon: "◆",
    color: "#FF9500",
  },
];

export default function EvidenceRoomPage() {
  return (
    <ModuleHub
      title="Evidence Room"
      description="Malkhana property register, digital evidence custody, seized items tracking and disposal."
      icon="◉"
      accentColor="#00D4FF"
      stats={[
        { label: "TOTAL ITEMS", value: "—", color: "#00D4FF" },
        { label: "PENDING COURT", value: "—", color: "#FF9500" },
        { label: "DIGITAL DEVICES", value: "—", color: "#1E90FF" },
        { label: "DISPOSAL DUE", value: "—", color: "#FF2D55" },
      ]}
      sections={SECTIONS}
      recentTitle="RECENTLY LOGGED EVIDENCE"
    />
  );
}

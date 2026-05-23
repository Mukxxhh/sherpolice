"use client";

import { ModuleHub, type SubSection } from "@/components/ui/ModuleHub";

const SECTIONS: SubSection[] = [
  {
    id: "upi",
    title: "UPI & Payment Fraud",
    description: "Online banking cheating, QR code scams, fake payment links. File 1930 helpline case.",
    href: "/cybercrime?type=upi",
    icon: "◈",
    color: "#FF9500",
    urgent: true,
  },
  {
    id: "sextortion",
    title: "Sextortion / Blackmail",
    description: "Sextortion, morphed images, blackmail over WhatsApp. Victim support integrated.",
    href: "/cybercrime?type=sextortion",
    icon: "◆",
    color: "#FF2D55",
    urgent: true,
  },
  {
    id: "phishing",
    title: "Phishing & Identity Theft",
    description: "OTP fraud, KYC fraud, SIM swapping, fake government portals.",
    href: "/cybercrime?type=phishing",
    icon: "⬡",
    color: "#1E90FF",
  },
  {
    id: "social",
    title: "Social Media Offences",
    description: "Fake profiles, defamation, hate speech, rumour spreading. IT Act sections.",
    href: "/cybercrime?type=social-media",
    icon: "◇",
    color: "#1E90FF",
  },
  {
    id: "helpline",
    title: "1930 Helpline Protocol",
    description: "Initiate cyber fraud complaint on National Cybercrime Portal. Golden hour freeze.",
    href: "/cybercrime?type=helpline",
    icon: "⊕",
    color: "#30D158",
  },
  {
    id: "evidence",
    title: "Digital Evidence",
    description: "Hash verification, chain of custody, forensic analysis request for digital devices.",
    href: "/cybercrime?type=evidence",
    icon: "◉",
    color: "#00D4FF",
  },
];

export default function CybercrimePage() {
  return (
    <ModuleHub
      title="Cybercrime Investigation"
      description="Online fraud, sextortion, UPI scams, social media offences. 1930 helpline protocol integrated."
      icon="⬡"
      accentColor="#1E90FF"
      stats={[
        { label: "ACTIVE CASES", value: "—", color: "#1E90FF" },
        { label: "UPI FRAUD", value: "—", color: "#FF9500" },
        { label: "CRITICAL", value: "—", color: "#FF2D55" },
        { label: "RESOLVED 30D", value: "—", color: "#30D158" },
      ]}
      sections={SECTIONS}
      recentTitle="RECENT CYBER CASES"
    />
  );
}

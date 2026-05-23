"use client";

import { Network } from "lucide-react";
import { ModulePage } from "@/components/ModulePage";

export default function GangNetworkPage() {
  return (
    <ModulePage
      slug="gang-network"
      title="Intelligence — Gang Network"
      description="Pattern analysis, MO matching, and network visualization"
      icon={Network}
    />
  );
}

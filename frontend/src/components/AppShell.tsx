"use client";

import { CommandShell } from "@/components/layout/CommandShell";
import { AdvisoryFooter } from "@/components/AdvisoryBanner";

export function AppShell({ children }: { children: React.ReactNode }) {
  return <CommandShell>{children}</CommandShell>;
}

export { AdvisoryFooter };

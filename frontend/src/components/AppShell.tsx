"use client";

import { Sidebar } from "@/components/layout/Sidebar";
import { AdvisoryFooter } from "@/components/AdvisoryBanner";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-bg-primary text-white flex">
      <Sidebar />
      <main className="flex-1 p-4 md:p-6 overflow-x-hidden">{children}</main>
    </div>
  );
}

export { AdvisoryFooter };

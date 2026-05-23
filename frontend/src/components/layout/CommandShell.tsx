"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { TopBar } from "./TopBar";
import { Sidebar } from "./Sidebar";
import { AIInputBar } from "./AIInputBar";
import { Breadcrumb } from "./Breadcrumb";
import { CommandPalette } from "./CommandPalette";
import { BackgroundCanvas } from "./BackgroundCanvas";
import { useUiStore } from "@/stores/uiStore";

export function CommandShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();

  // Global keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Alt+← → navigate back
      if (e.altKey && e.key === "ArrowLeft") {
        e.preventDefault();
        router.back();
      }
      // Ctrl+K / Cmd+K → open command palette
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        useUiStore.getState().setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [router]);

  return (
    <>
      {/* CSS-animated background — fixed, -z-10, zero dependencies */}
      <BackgroundCanvas />

      {/* Command palette overlay — z-[200] */}
      <CommandPalette />

      {/* Shell UI — z-10 sits above the canvas */}
      <div className="relative z-10 min-h-screen bg-transparent text-text-primary">
        <TopBar />

        <div className="flex" style={{ paddingTop: 48 }}>
          <Sidebar />

          <main
            className="flex-1 flex flex-col overflow-x-hidden overflow-y-auto"
            style={{
              paddingBottom: 52,
              minHeight: "calc(100vh - 48px)",
            }}
          >
            {/* Breadcrumb trail + back button */}
            <Breadcrumb />

            <div className="p-5 flex-1">
              {children}
            </div>
          </main>
        </div>

        <AIInputBar />
      </div>
    </>
  );
}

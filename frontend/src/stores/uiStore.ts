import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { PerfTier } from "@/lib/hardware";

export type UiMode = "3d" | "2d";

type UiState = {
  mode: UiMode;
  perfTier: PerfTier;
  aiDegraded: boolean;
  sidebarCollapsed: boolean;
  setMode: (mode: UiMode) => void;
  setPerfTier: (tier: PerfTier) => void;
  setAiDegraded: (v: boolean) => void;
  toggleSidebar: () => void;
};

export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      mode: "3d",
      perfTier: "high",
      aiDegraded: false,
      sidebarCollapsed: false,
      setMode: (mode) => {
        if (typeof window !== "undefined") {
          localStorage.setItem("sher_ui_mode", mode === "2d" ? "2d" : "3d");
        }
        set({ mode });
      },
      setPerfTier: (perfTier) => set({ perfTier }),
      setAiDegraded: (aiDegraded) => set({ aiDegraded }),
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
    }),
    { name: "sher-ui" },
  ),
);

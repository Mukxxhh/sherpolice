import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { PerfTier } from "@/lib/hardware";

export type UiMode = "3d" | "2d";
export type SystemStatus = "live" | "degraded" | "offline";

type UiState = {
  mode: UiMode;
  perfTier: PerfTier;
  aiDegraded: boolean;
  sidebarCollapsed: boolean;
  activeModule: string;
  alertCount: number;
  systemStatus: SystemStatus;
  searchOpen: boolean;
  setMode: (mode: UiMode) => void;
  setPerfTier: (tier: PerfTier) => void;
  setAiDegraded: (v: boolean) => void;
  toggleSidebar: () => void;
  setSidebarCollapsed: (v: boolean) => void;
  setActiveModule: (module: string) => void;
  setAlertCount: (count: number) => void;
  setSystemStatus: (status: SystemStatus) => void;
  setSearchOpen: (open: boolean) => void;
};

export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      mode: "2d",
      perfTier: "high",
      aiDegraded: false,
      sidebarCollapsed: false,
      activeModule: "dashboard",
      alertCount: 0,
      systemStatus: "live",
      searchOpen: false,
      setMode: (mode) => {
        if (typeof window !== "undefined") {
          localStorage.setItem("sher_ui_mode", mode === "2d" ? "2d" : "3d");
        }
        set({ mode });
      },
      setPerfTier: (perfTier) => set({ perfTier }),
      setAiDegraded: (aiDegraded) => set({ aiDegraded, systemStatus: aiDegraded ? "degraded" : "live" }),
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
      setActiveModule: (activeModule) => set({ activeModule }),
      setAlertCount: (alertCount) => set({ alertCount }),
      setSystemStatus: (systemStatus) => set({ systemStatus }),
      setSearchOpen: (searchOpen) => set({ searchOpen }),
    }),
    { name: "sher-ui" },
  ),
);

import { create } from "zustand";
import { persist } from "zustand/middleware";

export type SherUser = {
  id: string;
  badge_number: string;
  full_name: string;
  rank: string;
  rank_level: number;
  station_id: string | null;
  assistant_name: string | null;
  preferred_language: string;
  mfa_enabled: boolean;
};

type AuthState = {
  token: string | null;
  user: SherUser | null;
  setSession: (token: string, user: SherUser) => void;
  clear: () => void;
};

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      setSession: (token, user) => set({ token, user }),
      clear: () => set({ token: null, user: null }),
    }),
    { name: "sher-auth" },
  ),
);

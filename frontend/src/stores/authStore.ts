import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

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
    {
      name: "sher-auth",
      // sessionStorage — clears when the browser tab/window is closed.
      // Forces re-login on every new browser session, which is correct
      // behaviour for a police command platform.
      storage: createJSONStorage(() => sessionStorage),
    },
  ),
);

// ── JWT expiry helper (client-side, no crypto) ────────────────────────────────
// Decodes the payload segment of a JWT and returns whether it has expired.

export function isTokenExpired(token: string): boolean {
  try {
    const payload = JSON.parse(atob(token.split(".")[1]));
    // `exp` is Unix seconds; Date.now() is milliseconds
    return typeof payload.exp === "number" && Date.now() >= payload.exp * 1000;
  } catch {
    return true; // malformed → treat as expired
  }
}

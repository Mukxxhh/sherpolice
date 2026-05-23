"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuthStore, isTokenExpired } from "@/stores/authStore";

export function useRequireAuth() {
  const router = useRouter();
  const token = useAuthStore((s) => s.token);
  const user = useAuthStore((s) => s.user);
  const clear = useAuthStore((s) => s.clear);

  // Zustand persist (sessionStorage) takes one microtask to rehydrate.
  // Track hydration so we never redirect before auth state is known.
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const unsub = useAuthStore.persist.onFinishHydration(() => setHydrated(true));
    if (useAuthStore.persist.hasHydrated()) setHydrated(true);
    return unsub;
  }, []);

  useEffect(() => {
    if (!hydrated) return;

    // No token at all → send to login
    if (!token) {
      router.replace("/login");
      return;
    }

    // Token present but expired → clear and send to login
    if (isTokenExpired(token)) {
      clear();
      router.replace("/login");
      return;
    }

    // Token valid but assistant not configured → onboarding
    if (user && !user.assistant_name) {
      router.replace("/onboarding");
    }
  }, [hydrated, token, user, router, clear]);

  return { token: hydrated && token && !isTokenExpired(token) ? token : null, user, hydrated };
}

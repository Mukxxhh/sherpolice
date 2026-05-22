"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { I18nextProvider } from "react-i18next";
import { Toaster } from "react-hot-toast";
import i18n, { setAppLanguage } from "@/lib/i18n";
import { useAuthStore } from "@/stores/authStore";
import { flushQueue } from "@/lib/offlineQueue";
import { getApiBase } from "@/lib/api";
import { useUiStore } from "@/stores/uiStore";

function AuthHydration({ children }: { children: React.ReactNode }) {
  const user = useAuthStore((s) => s.user);
  const token = useAuthStore((s) => s.token);
  const setAiDegraded = useUiStore((s) => s.setAiDegraded);

  useEffect(() => {
    if (user?.preferred_language) setAppLanguage(user.preferred_language);
  }, [user?.preferred_language]);

  useEffect(() => {
    if (!token) return;
    const base = getApiBase();
    const check = async () => {
      try {
        const url = base ? `${base}/api/v1/health/degraded` : "/api/v1/health/degraded";
        const res = await fetch(url, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const data = (await res.json()) as { mode?: string };
          setAiDegraded(data.mode === "degraded");
        }
      } catch {
        setAiDegraded(true);
      }
    };
    void check();
  }, [token, setAiDegraded]);

  useEffect(() => {
    if (!token || typeof window === "undefined") return;
    const onOnline = () => {
      const base = getApiBase();
      void flushQueue((path, init) =>
        fetch(base ? `${base}${path}` : path, {
          ...init,
          headers: {
            ...Object.fromEntries(new Headers(init.headers).entries()),
            Authorization: `Bearer ${token}`,
          },
        }),
      );
    };
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, [token]);

  return <>{children}</>;
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { staleTime: 30_000, retry: 1 },
        },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <I18nextProvider i18n={i18n}>
        <AuthHydration>
          {children}
          <Toaster position="top-right" toastOptions={{ style: { background: "#0A1628", color: "#fff" } }} />
        </AuthHydration>
      </I18nextProvider>
    </QueryClientProvider>
  );
}

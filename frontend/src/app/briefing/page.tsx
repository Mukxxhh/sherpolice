"use client";

import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { AppShell, AdvisoryFooter } from "@/components/AppShell";
import { AdvisoryBanner } from "@/components/AdvisoryBanner";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { useAuthStore } from "@/stores/authStore";
import { apiFetch } from "@/lib/api";

type BriefingData = {
  date: string;
  stats: Record<string, number>;
  narrative: string;
  llm_provider: string;
  degraded: boolean;
  assistant_display: string;
};

export default function BriefingPage() {
  const { t } = useTranslation();
  const { token } = useRequireAuth();
  const user = useAuthStore((s) => s.user);
  const [data, setData] = useState<BriefingData | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    apiFetch<BriefingData>("/api/v1/briefing/morning", { token })
      .then(setData)
      .catch((e) => setErr(e instanceof Error ? e.message : "Load failed"));
  }, [token]);

  const assistant = user?.assistant_name || data?.assistant_display || "ASSISTANT";

  if (!token) return null;

  return (
    <AppShell>
      <h1 className="text-xl font-bold text-accent-cyan">{t("modules.briefing", "Morning briefing")}</h1>
      <AdvisoryBanner />
      <p className="text-text-secondary text-sm">
        {assistant} · {data?.date ?? "…"}
      </p>
      {err && <p className="text-status-critical text-sm">{err}</p>}
      {!data && !err && <div className="animate-pulse h-32 holo-panel mt-4" />}
      {data && (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-4">
            {Object.entries(data.stats).map(([k, v]) => (
              <div key={k} className="holo-panel p-3 text-center">
                <div className="text-2xl font-bold text-accent-cyan">{v}</div>
                <div className="text-[10px] text-text-muted uppercase">{k.replace(/_/g, " ")}</div>
              </div>
            ))}
          </div>
          <div className="holo-panel p-4 mt-4 text-sm whitespace-pre-wrap">
            <p className="text-[10px] text-text-muted mb-2">
              {data.llm_provider}
              {data.degraded ? " · degraded" : ""}
            </p>
            {data.narrative}
          </div>
        </>
      )}
      <AdvisoryFooter />
    </AppShell>
  );
}

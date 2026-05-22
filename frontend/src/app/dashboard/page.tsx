"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { DashboardView, type CaseRow, type DashboardStats } from "@/components/dashboard/DashboardView";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { apiFetch } from "@/lib/api";
import { useAlertStore } from "@/stores/alertStore";
import { useAuthStore } from "@/stores/authStore";
import { useWebSocket } from "@/hooks/useWebSocket";

export default function DashboardPage() {
  const { token } = useRequireAuth();
  const user = useAuthStore((s) => s.user);
  const stationId = user?.station_id ?? null;
  const { lastMessage, connected } = useWebSocket(stationId, token);
  const setAlerts = useAlertStore((s) => s.setItems);
  const [cases, setCases] = useState<CaseRow[] | null>(null);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    Promise.all([
      apiFetch<CaseRow[]>("/api/v1/cases/priority-queue?limit=10", { token }),
      apiFetch<DashboardStats>("/api/v1/statistics/station", { token }),
      apiFetch<{ items: { id: string; title: string; severity: string; is_read: boolean; created_at: string }[] }>(
        "/api/v1/alerts/active",
        { token },
      ).catch(() => ({ items: [] })),
    ])
      .then(([c, s, a]) => {
        setCases(c);
        setStats(s);
        setAlerts(
          (a.items ?? []).map((x) => ({
            id: x.id,
            title: x.title,
            severity: x.severity,
            is_read: x.is_read,
            created_at: x.created_at,
          })),
        );
      })
      .catch((e) => setErr(e instanceof Error ? e.message : "Failed to load"));
  }, [token, setAlerts]);

  if (!token) return null;

  return (
    <AppShell>
      {connected && (
        <p className="text-[10px] text-status-success mb-2">
          Live feed connected
          {lastMessage?.type === "heartbeat" ? " · heartbeat" : ""}
        </p>
      )}
      <DashboardView stats={stats} cases={cases} err={err} />
    </AppShell>
  );
}

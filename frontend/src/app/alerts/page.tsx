"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AppShell, AdvisoryFooter } from "@/components/AppShell";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { apiFetch } from "@/lib/api";

type AlertItem = {
  id: string;
  alert_type: string;
  severity: string;
  title: string;
  message: string;
  case_id: string | null;
  is_read: boolean;
  created_at: string;
};

const btnSmall = {
  padding: "6px 10px",
  borderRadius: 8,
  border: "none",
  background: "#00D4FF",
  color: "#050A14",
  cursor: "pointer",
  fontSize: 12,
  fontWeight: 600,
} as const;

export default function AlertsPage() {
  const { token } = useRequireAuth();
  const [data, setData] = useState<{ count: number; items: AlertItem[] } | null>(null);

  function load() {
    if (!token) return;
    apiFetch<{ count: number; items: AlertItem[] }>("/api/v1/alerts/active", { token })
      .then(setData)
      .catch(() => setData({ count: 0, items: [] }));
  }

  useEffect(load, [token]);

  async function markRead(id: string) {
    if (!token) return;
    await apiFetch(`/api/v1/alerts/${id}/read`, { method: "POST", token });
    load();
  }

  if (!token) return null;

  return (
    <AppShell>
      <h1 style={{ marginTop: 0 }}>Alerts</h1>
      <p style={{ color: "#8E9BB5", fontSize: 14 }}>Station alerts — priority cases, Zero FIR transfers, POCSO.</p>
      {!data ? <p style={{ color: "#8E9BB5" }}>Loading…</p> : null}
      {data?.items.length === 0 ? <p style={{ color: "#8E9BB5" }}>No active alerts.</p> : null}
      {data?.items.map((a) => {
        const border = a.severity === "critical" ? "#FF2D55" : a.severity === "high" ? "#FF9500" : "#3D4F6B";
        return (
          <div
            key={a.id}
            style={{
              padding: 12,
              marginBottom: 10,
              borderRadius: 10,
              border: `1px solid ${border}`,
              background: "#0A1628",
              opacity: a.is_read ? 0.85 : 1,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
              <div style={{ flex: 1 }}>
                <strong>{a.title}</strong>
                <p style={{ fontSize: 13, color: "#8E9BB5", margin: "6px 0 0" }}>{a.message}</p>
              </div>
              {!a.is_read ? (
                <button type="button" onClick={() => markRead(a.id)} style={btnSmall}>
                  Mark read
                </button>
              ) : null}
            </div>
            <p style={{ fontSize: 12, color: "#8E9BB5", marginTop: 8, marginBottom: 0 }}>
              {a.alert_type} · {a.severity} · {new Date(a.created_at).toLocaleString()}
              {a.case_id ? (
                <>
                  {" · "}
                  <Link href={`/cases/${a.case_id}`} style={{ color: "#00D4FF" }}>
                    View case
                  </Link>
                </>
              ) : null}
            </p>
          </div>
        );
      })}
      <AdvisoryFooter />
    </AppShell>
  );
}

"use client";

import { useEffect, useState } from "react";
import { AppShell, AdvisoryFooter } from "@/components/AppShell";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { apiFetch } from "@/lib/api";

type CourtRow = {
  id: string;
  court_name: string | null;
  hearing_date: string;
  purpose: string | null;
  status: string;
};

const field = { padding: 10, borderRadius: 8, border: "1px solid #3D4F6B", background: "#0A1628", color: "#fff", minWidth: 140 } as const;

export default function CourtCalendarPage() {
  const { token } = useRequireAuth();
  const [rows, setRows] = useState<CourtRow[] | null>(null);
  const [court, setCourt] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [purpose, setPurpose] = useState("");

  function load() {
    if (!token) return;
    apiFetch<CourtRow[]>("/api/v1/court-dates/upcoming?days=30", { token })
      .then(setRows)
      .catch(() => setRows([]));
  }

  useEffect(load, [token]);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    await apiFetch("/api/v1/court-dates", {
      method: "POST",
      token,
      body: JSON.stringify({ court_name: court || null, hearing_date: date, purpose: purpose || null }),
    });
    setCourt("");
    setPurpose("");
    load();
  }

  if (!token) return null;
  const today = new Date().toISOString().slice(0, 10);

  return (
    <AppShell>
      <h1 style={{ marginTop: 0 }}>Court calendar</h1>
      <form onSubmit={create} style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 20 }}>
        <input placeholder="Court name" value={court} onChange={(e) => setCourt(e.target.value)} style={field} />
        <input type="date" required value={date} onChange={(e) => setDate(e.target.value)} style={field} />
        <input placeholder="Purpose" value={purpose} onChange={(e) => setPurpose(e.target.value)} style={field} />
        <button type="submit" style={{ padding: "10px 14px", borderRadius: 8, border: "none", background: "#00D4FF", cursor: "pointer" }}>
          Add hearing
        </button>
      </form>
      {!rows ? <p style={{ color: "#8E9BB5" }}>Loading…</p> : null}
      {rows?.map((c) => {
        const isToday = c.hearing_date === today;
        return (
          <div
            key={c.id}
            style={{
              padding: 12,
              marginBottom: 8,
              borderRadius: 10,
              border: `1px solid ${isToday ? "#FF9500" : "#3D4F6B"}`,
              background: "#0A1628",
            }}
          >
            <strong>{c.court_name || "Court"}</strong>
            <div style={{ fontSize: 12, color: isToday ? "#FF9500" : "#8E9BB5", marginTop: 4 }}>
              {c.hearing_date} · {c.purpose || c.status}
              {isToday ? " · TODAY" : ""}
            </div>
          </div>
        );
      })}
      <AdvisoryFooter />
    </AppShell>
  );
}

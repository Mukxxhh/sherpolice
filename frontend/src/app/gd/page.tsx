"use client";

import { useEffect, useState } from "react";
import { AppShell, AdvisoryFooter } from "@/components/AppShell";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { apiFetch } from "@/lib/api";

type GdRow = {
  id: string;
  gd_number: string;
  entry_type: string | null;
  summary: string;
  entry_date: string;
  created_at: string;
};

export default function GdPage() {
  const { token } = useRequireAuth();
  const [entries, setEntries] = useState<GdRow[] | null>(null);
  const [summary, setSummary] = useState("");
  const [entryType, setEntryType] = useState("COMPLAINT");
  const [error, setError] = useState<string | null>(null);

  function load() {
    if (!token) return;
    apiFetch<GdRow[]>("/api/v1/gd", { token }).then(setEntries).catch(() => setEntries([]));
  }

  useEffect(load, [token]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setError(null);
    try {
      await apiFetch("/api/v1/gd", {
        method: "POST",
        token,
        body: JSON.stringify({ summary, entry_type: entryType }),
      });
      setSummary("");
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed");
    }
  }

  if (!token) return null;

  return (
    <AppShell>
      <h1 style={{ marginTop: 0 }}>General Diary</h1>
      <form onSubmit={onSubmit} style={{ maxWidth: 560, marginBottom: 24 }}>
        <select
          value={entryType}
          onChange={(e) => setEntryType(e.target.value)}
          style={{ padding: 8, borderRadius: 8, background: "#0A1628", color: "#fff", border: "1px solid #3D4F6B" }}
        >
          <option value="COMPLAINT">Complaint</option>
          <option value="PATROL_REPORT">Patrol report</option>
          <option value="ARREST_INFO">Arrest info</option>
          <option value="OTHER">Other</option>
        </select>
        <textarea
          required
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
          rows={3}
          placeholder="GD entry summary…"
          style={{
            display: "block",
            width: "100%",
            marginTop: 8,
            padding: 10,
            borderRadius: 8,
            border: "1px solid #3D4F6B",
            background: "#0A1628",
            color: "#fff",
            boxSizing: "border-box" as const,
          }}
        />
        {error ? <p style={{ color: "#FF2D55", fontSize: 13 }}>{error}</p> : null}
        <button type="submit" style={{ marginTop: 8, padding: "8px 14px", borderRadius: 8, border: "none", background: "#00D4FF", cursor: "pointer" }}>
          Add GD entry
        </button>
      </form>
      {!entries ? <p style={{ color: "#8E9BB5" }}>Loading…</p> : null}
      {entries?.map((g) => (
        <div key={g.id} style={{ padding: 12, marginBottom: 8, borderRadius: 10, border: "1px solid #3D4F6B", background: "#0A1628" }}>
          <div style={{ fontSize: 12, color: "#00D4FF" }}>
            {g.gd_number} · {g.entry_type} · {g.entry_date}
          </div>
          <div style={{ marginTop: 6 }}>{g.summary}</div>
        </div>
      ))}
      <AdvisoryFooter />
    </AppShell>
  );
}

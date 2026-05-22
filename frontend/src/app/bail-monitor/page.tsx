"use client";

import { useEffect, useState } from "react";
import { AppShell, AdvisoryFooter } from "@/components/AppShell";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { apiFetch } from "@/lib/api";

type BailRow = {
  id: string;
  accused_name: string | null;
  bail_type: string;
  conditions: string;
  granted_date: string;
  review_date: string | null;
  status: string;
};

export default function BailMonitorPage() {
  const { token } = useRequireAuth();
  const [rows, setRows] = useState<BailRow[] | null>(null);
  const [name, setName] = useState("");
  const [conditions, setConditions] = useState("");
  const [granted, setGranted] = useState(new Date().toISOString().slice(0, 10));
  const [review, setReview] = useState("");

  function load() {
    if (!token) return;
    apiFetch<BailRow[]>("/api/v1/bail?status=active", { token }).then(setRows).catch(() => setRows([]));
  }

  useEffect(load, [token]);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    await apiFetch("/api/v1/bail", {
      method: "POST",
      token,
      body: JSON.stringify({
        accused_name: name,
        conditions,
        granted_date: granted,
        review_date: review || null,
        bail_type: "regular",
      }),
    });
    setName("");
    setConditions("");
    load();
  }

  async function markViolated(id: string) {
    if (!token) return;
    await apiFetch(`/api/v1/bail/${id}`, {
      method: "PATCH",
      token,
      body: JSON.stringify({ status: "violated", violation_notes: "Flagged from bail monitor" }),
    });
    load();
  }

  if (!token) return null;
  const today = new Date().toISOString().slice(0, 10);

  return (
    <AppShell>
      <h1 style={{ marginTop: 0 }}>Bail monitor</h1>
      <p style={{ color: "#8E9BB5", fontSize: 14 }}>Track bail conditions and review dates.</p>
      <form onSubmit={create} style={{ display: "grid", gap: 8, maxWidth: 520, marginBottom: 20 }}>
        <input required placeholder="Accused name" value={name} onChange={(e) => setName(e.target.value)} style={field} />
        <textarea required placeholder="Conditions" value={conditions} onChange={(e) => setConditions(e.target.value)} rows={3} style={field} />
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <label style={label}>
            Granted
            <input type="date" value={granted} onChange={(e) => setGranted(e.target.value)} style={field} />
          </label>
          <label style={label}>
            Review (optional)
            <input type="date" value={review} onChange={(e) => setReview(e.target.value)} style={field} />
          </label>
        </div>
        <button type="submit" style={{ padding: "10px 14px", borderRadius: 8, border: "none", background: "#00D4FF", cursor: "pointer", width: "fit-content" }}>
          Add bail record
        </button>
      </form>
      {!rows ? <p style={{ color: "#8E9BB5" }}>Loading…</p> : null}
      {rows?.map((b) => {
        const overdue = Boolean(b.review_date && b.review_date < today);
        return (
          <div key={b.id} style={{ padding: 12, marginBottom: 8, borderRadius: 10, border: `1px solid ${overdue ? "#FF2D55" : "#3D4F6B"}`, background: "#0A1628" }}>
            <strong>{b.accused_name || "Unknown"}</strong>
            <p style={{ fontSize: 13, color: "#8E9BB5", margin: "6px 0" }}>{b.conditions}</p>
            <div style={{ fontSize: 12, color: overdue ? "#FF2D55" : "#8E9BB5" }}>
              {b.bail_type} · granted {b.granted_date}
              {b.review_date ? ` · review ${b.review_date}` : ""}
              {overdue ? " · REVIEW OVERDUE" : ""}
            </div>
            <button
              type="button"
              onClick={() => markViolated(b.id)}
              style={{ marginTop: 8, padding: "6px 10px", borderRadius: 8, border: "none", background: "#FF2D55", color: "#fff", cursor: "pointer" }}
            >
              Flag violation
            </button>
          </div>
        );
      })}
      <AdvisoryFooter />
    </AppShell>
  );
}

const field = { width: "100%", padding: 10, borderRadius: 8, border: "1px solid #3D4F6B", background: "#0A1628", color: "#fff", boxSizing: "border-box" as const };
const label = { fontSize: 12, color: "#8E9BB5", display: "block" };

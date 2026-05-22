"use client";

import { useEffect, useState } from "react";
import { AppShell, AdvisoryFooter } from "@/components/AppShell";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { apiFetch } from "@/lib/api";

type BoloRow = {
  id: string;
  subject_name: string;
  description: string;
  alert_level: string;
  status: string;
  last_seen_location: string | null;
};

const input = {
  flex: 1,
  minWidth: 160,
  padding: 10,
  borderRadius: 8,
  border: "1px solid #3D4F6B",
  background: "#0A1628",
  color: "#fff",
} as const;

export default function BoloPage() {
  const { token } = useRequireAuth();
  const [rows, setRows] = useState<BoloRow[] | null>(null);
  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");
  const [location, setLocation] = useState("");

  function load() {
    if (!token) return;
    apiFetch<BoloRow[]>("/api/v1/bolo?status=active", { token }).then(setRows).catch(() => setRows([]));
  }

  useEffect(load, [token]);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    await apiFetch("/api/v1/bolo", {
      method: "POST",
      token,
      body: JSON.stringify({
        subject_name: name,
        description: desc,
        last_seen_location: location || null,
        alert_level: "high",
      }),
    });
    setName("");
    setDesc("");
    setLocation("");
    load();
  }

  async function resolve(id: string) {
    if (!token) return;
    await apiFetch(`/api/v1/bolo/${id}/resolve`, { method: "POST", token });
    load();
  }

  if (!token) return null;

  return (
    <AppShell>
      <h1 style={{ marginTop: 0 }}>BOLO</h1>
      <p style={{ color: "#8E9BB5", fontSize: 14 }}>Be On Look Out — active subjects for your station.</p>
      <form onSubmit={create} style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 20 }}>
        <input required placeholder="Subject name" value={name} onChange={(e) => setName(e.target.value)} style={input} />
        <input required placeholder="Description" value={desc} onChange={(e) => setDesc(e.target.value)} style={{ ...input, minWidth: 220 }} />
        <input placeholder="Last seen" value={location} onChange={(e) => setLocation(e.target.value)} style={input} />
        <button type="submit" style={{ padding: "10px 14px", borderRadius: 8, border: "none", background: "#00D4FF", cursor: "pointer" }}>
          Issue BOLO
        </button>
      </form>
      {!rows ? <p style={{ color: "#8E9BB5" }}>Loading…</p> : null}
      {rows?.map((b) => (
        <div key={b.id} style={{ padding: 12, marginBottom: 8, borderRadius: 10, border: "1px solid #FF9500", background: "#0A1628" }}>
          <strong>{b.subject_name}</strong>
          <p style={{ fontSize: 13, color: "#8E9BB5", margin: "6px 0" }}>{b.description}</p>
          <div style={{ fontSize: 12, color: "#8E9BB5" }}>
            {b.alert_level} · {b.status}
            {b.last_seen_location ? ` · ${b.last_seen_location}` : ""}
          </div>
          <button type="button" onClick={() => resolve(b.id)} style={{ marginTop: 8, padding: "6px 10px", borderRadius: 8, border: "none", background: "#30D158", cursor: "pointer" }}>
            Mark located
          </button>
        </div>
      ))}
      <AdvisoryFooter />
    </AppShell>
  );
}

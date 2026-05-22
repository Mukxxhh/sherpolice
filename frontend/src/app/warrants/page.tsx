"use client";

import { useEffect, useState } from "react";
import { AppShell, AdvisoryFooter } from "@/components/AppShell";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { apiFetch } from "@/lib/api";

type WarrantRow = {
  id: string;
  warrant_type: string | null;
  accused_name: string | null;
  status: string;
  execution_deadline: string | null;
};

const field = { padding: 10, borderRadius: 8, border: "1px solid #3D4F6B", background: "#0A1628", color: "#fff", minWidth: 140 } as const;

export default function WarrantsPage() {
  const { token } = useRequireAuth();
  const [rows, setRows] = useState<WarrantRow[] | null>(null);
  const [type, setType] = useState("arrest");
  const [name, setName] = useState("");
  const [deadline, setDeadline] = useState("");

  function load() {
    if (!token) return;
    apiFetch<WarrantRow[]>("/api/v1/warrants", { token }).then(setRows).catch(() => setRows([]));
  }

  useEffect(load, [token]);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    await apiFetch("/api/v1/warrants", {
      method: "POST",
      token,
      body: JSON.stringify({
        warrant_type: type,
        accused_name: name,
        execution_deadline: deadline || null,
      }),
    });
    setName("");
    setDeadline("");
    load();
  }

  async function markExecuted(id: string) {
    if (!token) return;
    await apiFetch(`/api/v1/warrants/${id}`, { method: "PATCH", token, body: JSON.stringify({ status: "executed" }) });
    load();
  }

  if (!token) return null;
  const today = new Date().toISOString().slice(0, 10);

  return (
    <AppShell>
      <h1 style={{ marginTop: 0 }}>Warrants</h1>
      <form onSubmit={create} style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 20 }}>
        <select value={type} onChange={(e) => setType(e.target.value)} style={field}>
          <option value="arrest">Arrest</option>
          <option value="search">Search</option>
          <option value="proclamation">Proclamation</option>
        </select>
        <input required placeholder="Accused name" value={name} onChange={(e) => setName(e.target.value)} style={field} />
        <input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} style={field} />
        <button type="submit" style={{ padding: "10px 14px", borderRadius: 8, border: "none", background: "#00D4FF", cursor: "pointer" }}>
          Add warrant
        </button>
      </form>
      {!rows ? <p style={{ color: "#8E9BB5" }}>Loading…</p> : null}
      {rows?.map((w) => {
        const overdue = Boolean(w.execution_deadline && w.execution_deadline < today);
        return (
          <div key={w.id} style={{ padding: 12, marginBottom: 8, borderRadius: 10, border: `1px solid ${overdue ? "#FF2D55" : "#3D4F6B"}`, background: "#0A1628" }}>
            <strong>{w.accused_name || "Unknown accused"}</strong>
            <div style={{ fontSize: 12, color: overdue ? "#FF2D55" : "#8E9BB5", marginTop: 4 }}>
              {w.warrant_type} · {w.status}
              {w.execution_deadline ? ` · due ${w.execution_deadline}` : ""}
              {overdue ? " · OVERDUE" : ""}
            </div>
            {w.status === "pending" ? (
              <button type="button" onClick={() => markExecuted(w.id)} style={{ marginTop: 8, padding: "6px 10px", borderRadius: 8, border: "none", background: "#30D158", cursor: "pointer" }}>
                Mark executed
              </button>
            ) : null}
          </div>
        );
      })}
      <AdvisoryFooter />
    </AppShell>
  );
}

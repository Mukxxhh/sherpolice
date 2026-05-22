"use client";

import Link from "next/link";
import { useState } from "react";
import { AppShell, AdvisoryFooter } from "@/components/AppShell";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { apiFetch } from "@/lib/api";

type PersonRow = { id: string; full_name: string; address: string | null; gender: string | null };

export default function PersonsPage() {
  const { token } = useRequireAuth();
  const [q, setQ] = useState("");
  const [rows, setRows] = useState<PersonRow[] | null>(null);
  const [name, setName] = useState("");
  const [father, setFather] = useState("");

  async function search(e: React.FormEvent) {
    e.preventDefault();
    if (!token || q.length < 2) return;
    setRows(null);
    const res = await apiFetch<PersonRow[]>(`/api/v1/persons/search?q=${encodeURIComponent(q)}`, { token }).catch(() => []);
    setRows(res);
  }

  async function create(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    const p = await apiFetch<PersonRow>("/api/v1/persons", {
      method: "POST",
      token,
      body: JSON.stringify({ full_name: name, father_name: father || null }),
    });
    setName("");
    setFather("");
    setRows([p]);
  }

  if (!token) return null;

  return (
    <AppShell>
      <h1 style={{ marginTop: 0 }}>Persons</h1>
      <p style={{ color: "#8E9BB5", fontSize: 14 }}>Search or register persons; link them from a case detail page.</p>
      <form onSubmit={search} style={{ display: "flex", gap: 8, marginBottom: 16 }}>
        <input required minLength={2} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name or father" style={field} />
        <button type="submit" style={btn}>Search</button>
      </form>
      <form onSubmit={create} style={{ display: "grid", gap: 8, maxWidth: 400, marginBottom: 24 }}>
        <h2 style={{ margin: 0, fontSize: "1rem" }}>Register new person</h2>
        <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" style={field} />
        <input value={father} onChange={(e) => setFather(e.target.value)} placeholder="Father name" style={field} />
        <button type="submit" style={btn}>Create</button>
      </form>
      {rows === null ? null : rows.length === 0 ? <p style={{ color: "#8E9BB5" }}>No matches.</p> : null}
      {rows?.map((p) => (
        <div key={p.id} style={{ padding: 12, marginBottom: 8, borderRadius: 10, border: "1px solid #3D4F6B", background: "#0A1628" }}>
          <strong>{p.full_name}</strong>
          <div style={{ fontSize: 12, color: "#8E9BB5", marginTop: 4 }}>
            ID {p.id.slice(0, 8)}… {p.gender ? `· ${p.gender}` : ""} {p.address ? `· ${p.address}` : ""}
          </div>
        </div>
      ))}
      <p style={{ fontSize: 13, color: "#8E9BB5" }}>
        To link a person to a case, open the <Link href="/dashboard" style={{ color: "#00D4FF" }}>case</Link> and use the link form.
      </p>
      <AdvisoryFooter />
    </AppShell>
  );
}

const field = { flex: 1, minWidth: 180, padding: 10, borderRadius: 8, border: "1px solid #3D4F6B", background: "#0A1628", color: "#fff" } as const;
const btn = { padding: "10px 14px", borderRadius: 8, border: "none", background: "#00D4FF", cursor: "pointer" } as const;

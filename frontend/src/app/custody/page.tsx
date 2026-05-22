"use client";

import { useEffect, useState } from "react";
import { AppShell, AdvisoryFooter } from "@/components/AppShell";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { apiFetch } from "@/lib/api";

type Tab = "lockup" | "inquest" | "malkhana";

type LockupRow = { id: string; detainee_name: string; cell_number: string | null; in_time: string; status: string };
type InquestRow = { id: string; deceased_name: string; inquest_date: string; status: string; magistrate_name: string | null };
type MalkhanaRow = { id: string; item_description: string; seized_date: string; storage_location: string | null; status: string };

const field = { width: "100%", padding: 10, borderRadius: 8, border: "1px solid #3D4F6B", background: "#0A1628", color: "#fff", boxSizing: "border-box" as const };
const card = { padding: 12, marginBottom: 8, borderRadius: 10, border: "1px solid #3D4F6B", background: "#0A1628" } as const;

export default function CustodyPage() {
  const { token } = useRequireAuth();
  const [tab, setTab] = useState<Tab>("lockup");
  const [lockup, setLockup] = useState<LockupRow[]>([]);
  const [inquest, setInquest] = useState<InquestRow[]>([]);
  const [malkhana, setMalkhana] = useState<MalkhanaRow[]>([]);
  const [name, setName] = useState("");
  const [extra, setExtra] = useState("");
  const [loadErr, setLoadErr] = useState<string | null>(null);

  function load() {
    if (!token) return;
    setLoadErr(null);
    Promise.allSettled([
      apiFetch<LockupRow[]>("/api/v1/custody/lockup", { token }),
      apiFetch<InquestRow[]>("/api/v1/custody/inquest", { token }),
      apiFetch<MalkhanaRow[]>("/api/v1/custody/malkhana", { token }),
    ]).then(([lr, ir, mr]) => {
      if (lr.status === "fulfilled") setLockup(lr.value);
      if (ir.status === "fulfilled") setInquest(ir.value);
      if (mr.status === "fulfilled") setMalkhana(mr.value);
      const errs = [lr, ir, mr]
        .filter((r) => r.status === "rejected")
        .map((r) => (r as PromiseRejectedResult).reason instanceof Error ? (r as PromiseRejectedResult).reason.message : "Load failed");
      if (errs.length) setLoadErr(errs.join("; "));
    });
  }

  useEffect(load, [token]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    if (tab === "lockup") {
      await apiFetch("/api/v1/custody/lockup", { method: "POST", token, body: JSON.stringify({ detainee_name: name, cell_number: extra || null }) });
    } else if (tab === "inquest") {
      await apiFetch("/api/v1/custody/inquest", {
        method: "POST",
        token,
        body: JSON.stringify({
          deceased_name: name,
          inquest_date: extra || new Date().toISOString().slice(0, 10),
        }),
      });
    } else {
      await apiFetch("/api/v1/custody/malkhana", {
        method: "POST",
        token,
        body: JSON.stringify({ item_description: name, storage_location: extra || null }),
      });
    }
    setName("");
    setExtra("");
    load();
  }

  async function releaseLockup(id: string) {
    if (!token) return;
    await apiFetch(`/api/v1/custody/lockup/${id}/release`, { method: "POST", token });
    load();
  }

  if (!token) return null;

  return (
    <AppShell>
      <h1 style={{ marginTop: 0 }}>Custody registers</h1>
      {loadErr && <p style={{ color: "#FF2D55", fontSize: 13, marginBottom: 8 }}>⚠️ {loadErr}</p>}
      <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
        {(["lockup", "inquest", "malkhana"] as Tab[]).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            style={{
              padding: "8px 12px",
              borderRadius: 8,
              border: "1px solid #3D4F6B",
              background: tab === t ? "#00D4FF" : "#0A1628",
              color: tab === t ? "#050A14" : "#fff",
              cursor: "pointer",
              textTransform: "capitalize",
            }}
          >
            {t}
          </button>
        ))}
      </div>
      <form onSubmit={submit} style={{ display: "grid", gap: 8, maxWidth: 480, marginBottom: 20 }}>
        <input
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={tab === "malkhana" ? "Item description" : tab === "inquest" ? "Deceased name" : "Detainee name"}
          style={field}
        />
        <input
          value={extra}
          onChange={(e) => setExtra(e.target.value)}
          placeholder={tab === "lockup" ? "Cell number" : tab === "inquest" ? "Inquest date" : "Storage location"}
          style={field}
        />
        <button type="submit" style={{ padding: "10px 14px", borderRadius: 8, border: "none", background: "#00D4FF", cursor: "pointer", width: "fit-content" }}>
          Add entry
        </button>
      </form>
      {tab === "lockup" &&
        lockup.map((r) => (
          <div key={r.id} style={card}>
            <strong>{r.detainee_name}</strong>
            <p style={{ fontSize: 12, color: "#8E9BB5", margin: "4px 0" }}>
              {r.cell_number || "—"} · in {new Date(r.in_time).toLocaleString()}
            </p>
            <button type="button" onClick={() => releaseLockup(r.id)} style={{ padding: "6px 10px", borderRadius: 8, border: "none", background: "#30D158", cursor: "pointer" }}>
              Release
            </button>
          </div>
        ))}
      {tab === "inquest" &&
        inquest.map((r) => (
          <div key={r.id} style={card}>
            <strong>{r.deceased_name}</strong>
            <p style={{ fontSize: 12, color: "#8E9BB5", margin: "4px 0" }}>
              {r.inquest_date} · {r.status}
              {r.magistrate_name ? ` · ${r.magistrate_name}` : ""}
            </p>
          </div>
        ))}
      {tab === "malkhana" &&
        malkhana.map((r) => (
          <div key={r.id} style={card}>
            <strong>{r.item_description}</strong>
            <p style={{ fontSize: 12, color: "#8E9BB5", margin: "4px 0" }}>
              Seized {r.seized_date} · {r.storage_location || "—"}
            </p>
          </div>
        ))}
      <AdvisoryFooter />
    </AppShell>
  );
}

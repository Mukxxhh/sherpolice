"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { AppShell, AdvisoryFooter } from "@/components/AppShell";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { apiFetch } from "@/lib/api";

type CaseDetail = {
  id: string;
  fir_number: string | null;
  case_number: string | null;
  station_id: string;
  title: string;
  incident_date: string;
  law_applicable: string;
  sections_charged: string[] | null;
  category: string | null;
  priority_score: number;
  priority_level: string;
  status: string;
  location: string | null;
  is_pocso: boolean;
  charge_sheet_deadline: string | null;
  charge_sheet_status: string | null;
  transfer_history: { type?: string; to_station_id?: string; reason?: string }[] | null;
};

type CasePerson = { id: string; person_id: string; full_name: string; role: string; bail_status: string | null };
type Station = { id: string; code: string; name: string };

export default function CaseDetailPage() {
  const params = useParams<{ id: string }>();
  const { token } = useRequireAuth();
  const [caseData, setCaseData] = useState<CaseDetail | null>(null);
  const [persons, setPersons] = useState<CasePerson[]>([]);
  const [stations, setStations] = useState<Station[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [personId, setPersonId] = useState("");
  const [role, setRole] = useState("accused");
  const [targetStation, setTargetStation] = useState("");
  const [transferReason, setTransferReason] = useState("");

  function reload() {
    if (!token || !params?.id) return;
    apiFetch<CaseDetail>(`/api/v1/cases/${params.id}`, { token })
      .then(setCaseData)
      .catch((e) => setErr(e instanceof Error ? e.message : "Failed to load"));
    apiFetch<CasePerson[]>(`/api/v1/cases/${params.id}/persons`, { token }).then(setPersons).catch(() => setPersons([]));
  }

  useEffect(() => {
    reload();
    if (!token) return;
    apiFetch<{ items: Station[] }>("/api/v1/stations/ap", { token })
      .then((r) => setStations(r.items))
      .catch(() => setStations([]));
  }, [token, params?.id]);

  async function linkPerson(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !params?.id || !personId) return;
    await apiFetch(`/api/v1/persons/cases/${params.id}/link`, {
      method: "POST",
      token,
      body: JSON.stringify({ person_id: personId, role }),
    });
    setPersonId("");
    reload();
  }

  async function transferZeroFir(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !params?.id || !targetStation) return;
    await apiFetch(`/api/v1/cases/${params.id}/transfer-zero-fir`, {
      method: "POST",
      token,
      body: JSON.stringify({ target_station_id: targetStation, reason: transferReason }),
    });
    setTransferReason("");
    reload();
  }

  if (!token) return null;

  const today = new Date().toISOString().slice(0, 10);
  const csOverdue = Boolean(caseData?.charge_sheet_deadline && caseData.charge_sheet_deadline < today);

  return (
    <AppShell>
      <Link href="/dashboard" style={{ color: "#8E9BB5", fontSize: 13 }}>
        ← Back to dashboard
      </Link>
      {err ? <p style={{ color: "#FF2D55" }}>{err}</p> : null}
      {!caseData ? (
        <p style={{ color: "#8E9BB5" }}>Loading case…</p>
      ) : (
        <div style={{ marginTop: 16, maxWidth: 720 }}>
          <h1 style={{ margin: "8px 0", color: "#00D4FF" }}>{caseData.title}</h1>
          <span
            style={{
              display: "inline-block",
              padding: "4px 10px",
              borderRadius: 8,
              background: caseData.priority_level === "critical" ? "#FF2D5533" : "#00D4FF22",
              color: caseData.priority_level === "critical" ? "#FF2D55" : "#00D4FF",
              fontSize: 12,
              fontWeight: 700,
            }}
          >
            {caseData.priority_level.toUpperCase()} · score {caseData.priority_score}
          </span>
          <dl style={{ marginTop: 20, display: "grid", gap: 10, fontSize: 14 }}>
            <div>
              <dt style={{ color: "#8E9BB5" }}>Case number</dt>
              <dd style={{ margin: "4px 0 0" }}>{caseData.case_number}</dd>
            </div>
            <div>
              <dt style={{ color: "#8E9BB5" }}>FIR</dt>
              <dd style={{ margin: "4px 0 0" }}>{caseData.fir_number || "—"}</dd>
            </div>
            <div>
              <dt style={{ color: "#8E9BB5" }}>Status</dt>
              <dd style={{ margin: "4px 0 0" }}>{caseData.status}</dd>
            </div>
            <div>
              <dt style={{ color: "#8E9BB5" }}>Charge sheet deadline</dt>
              <dd style={{ margin: "4px 0 0", color: csOverdue ? "#FF2D55" : undefined }}>
                {caseData.charge_sheet_deadline || "—"} {csOverdue ? "(OVERDUE)" : ""}
              </dd>
            </div>
          </dl>

          <section style={{ marginTop: 24 }}>
            <h2 style={{ fontSize: "1rem" }}>Linked persons</h2>
            {persons.length === 0 ? <p style={{ color: "#8E9BB5", fontSize: 13 }}>No persons linked.</p> : null}
            {persons.map((p) => (
              <div key={p.id} style={{ padding: 8, marginBottom: 6, border: "1px solid #3D4F6B", borderRadius: 8 }}>
                {p.full_name} · <em>{p.role}</em>
              </div>
            ))}
            <form onSubmit={linkPerson} style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
              <input
                required
                value={personId}
                onChange={(e) => setPersonId(e.target.value)}
                placeholder="Person UUID (from /persons)"
                style={field}
              />
              <select value={role} onChange={(e) => setRole(e.target.value)} style={field}>
                <option value="accused">Accused</option>
                <option value="victim">Victim</option>
                <option value="witness">Witness</option>
                <option value="complainant">Complainant</option>
              </select>
              <button type="submit" style={btn}>
                Link
              </button>
            </form>
          </section>

          <section style={{ marginTop: 24 }}>
            <h2 style={{ fontSize: "1rem" }}>Zero FIR transfer</h2>
            <form onSubmit={transferZeroFir} style={{ display: "grid", gap: 8, maxWidth: 480 }}>
              <select required value={targetStation} onChange={(e) => setTargetStation(e.target.value)} style={field}>
                <option value="">Target station</option>
                {stations
                  .filter((s) => s.id !== caseData.station_id)
                  .map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
              </select>
              <textarea required value={transferReason} onChange={(e) => setTransferReason(e.target.value)} placeholder="Reason for transfer" rows={2} style={field} />
              <button type="submit" style={btn}>
                Transfer Zero FIR
              </button>
            </form>
            {caseData.transfer_history && caseData.transfer_history.length > 0 ? (
              <ul style={{ fontSize: 12, color: "#8E9BB5", marginTop: 10 }}>
                {caseData.transfer_history.map((t, i) => (
                  <li key={i}>
                    {t.type}: {t.reason?.slice(0, 80)}
                  </li>
                ))}
              </ul>
            ) : null}
          </section>
        </div>
      )}
      <AdvisoryFooter />
    </AppShell>
  );
}

const field = { padding: 10, borderRadius: 8, border: "1px solid #3D4F6B", background: "#0A1628", color: "#fff", minWidth: 140 } as const;
const btn = { padding: "10px 14px", borderRadius: 8, border: "none", background: "#00D4FF", cursor: "pointer" } as const;

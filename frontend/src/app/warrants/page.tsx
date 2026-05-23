"use client";

import { useEffect, useState } from "react";
import { Shield } from "lucide-react";
import { ModulePage } from "@/components/ModulePage";
import { HolographicPanel } from "@/components/dashboard/HolographicPanel";
import { SeverityBar } from "@/components/ui/SeverityBar";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { apiFetch } from "@/lib/api";

type WarrantRow = {
  id: string;
  warrant_type: string | null;
  accused_name: string | null;
  status: string;
  execution_deadline: string | null;
};

const STATUS_COLOR: Record<string, { color: string; score: number }> = {
  pending: { color: "#FF9500", score: 70 },
  executed: { color: "#30D158", score: 20 },
  expired: { color: "#FF2D55", score: 95 },
};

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

  const today = new Date().toISOString().slice(0, 10);

  return (
    <ModulePage
      slug="warrants"
      title="Warrant Tracker"
      description="Active warrants with execution status and deadline monitoring"
      icon={Shield}
    >
      {/* Create form */}
      <HolographicPanel title="ISSUE WARRANT" size="sm">
        <form onSubmit={create} className="flex flex-wrap gap-2 items-end">
          <div>
            <label className="label-section block mb-1">TYPE</label>
            <select value={type} onChange={(e) => setType(e.target.value)} className="field-input text-micro py-1.5">
              <option value="arrest">Arrest</option>
              <option value="search">Search</option>
              <option value="proclamation">Proclamation</option>
            </select>
          </div>
          <div className="flex-1 min-w-[140px]">
            <label className="label-section block mb-1">ACCUSED</label>
            <input
              required
              placeholder="Accused name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="field-input text-micro py-1.5"
            />
          </div>
          <div>
            <label className="label-section block mb-1">DEADLINE</label>
            <input
              type="date"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className="field-input text-micro py-1.5"
            />
          </div>
          <button
            type="submit"
            className="font-mono text-micro px-3 py-1.5 rounded tracking-wider"
            style={{ background: 'linear-gradient(135deg, #1E90FF, #00D4FF)', color: '#040D1A' }}
          >
            ADD
          </button>
        </form>
      </HolographicPanel>

      {/* Warrant list */}
      <HolographicPanel title="ACTIVE WARRANTS" badge={rows ? `${rows.length}` : undefined}>
        {!rows && (
          <div className="animate-pulse space-y-2">
            {[1, 2, 3].map((i) => <div key={i} className="h-8 bg-bg-elevated rounded" />)}
          </div>
        )}

        {rows && rows.length === 0 && (
          <div className="text-center py-6 text-text-muted text-micro">No warrants on record</div>
        )}

        {rows?.map((w) => {
          const overdue = Boolean(w.execution_deadline && w.execution_deadline < today && w.status === "pending");
          const st = STATUS_COLOR[w.status] ?? STATUS_COLOR.pending;

          return (
            <div key={w.id} className="data-row flex items-center gap-2.5 py-2.5 px-1">
              <SeverityBar score={overdue ? 95 : st.score} />

              <div className="flex-1 min-w-0">
                <span className="text-micro text-text-primary block">
                  {w.accused_name || "Unknown accused"}
                </span>
                <span className="font-mono text-micro text-text-muted">
                  {w.warrant_type?.toUpperCase()} · {w.status.toUpperCase()}
                  {w.execution_deadline ? ` · DUE ${w.execution_deadline}` : ""}
                  {overdue && <span className="text-severity-critical ml-1">OVERDUE</span>}
                </span>
              </div>

              {w.status === "pending" && (
                <button
                  type="button"
                  onClick={() => markExecuted(w.id)}
                  className="font-mono text-micro px-2 py-1 rounded text-severity-low transition-colors"
                  style={{ background: 'rgba(48, 209, 88, 0.1)', border: '0.5px solid rgba(48, 209, 88, 0.25)' }}
                >
                  EXECUTED
                </button>
              )}
            </div>
          );
        })}
      </HolographicPanel>
    </ModulePage>
  );
}

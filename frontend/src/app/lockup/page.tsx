"use client";

import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";
import { AppShell, AdvisoryFooter } from "@/components/AppShell";
import { AdvisoryBanner } from "@/components/AdvisoryBanner";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { apiFetch } from "@/lib/api";

type LockupItem = {
  id: string;
  detainee_name: string;
  cell_number: string | null;
  status: string;
  in_time: string | null;
};

type LockupResponse = {
  items: LockupItem[];
  rights_banner: string;
};

export default function LockupPage() {
  const { t } = useTranslation();
  const { token } = useRequireAuth();
  const [data, setData] = useState<LockupResponse | null>(null);
  const [name, setName] = useState("");
  const [cell, setCell] = useState("A-1");

  function load() {
    if (!token) return;
    apiFetch<LockupResponse>("/api/v1/modules/lockup/entries", { token })
      .then(setData)
      .catch(() => setData({ items: [], rights_banner: "" }));
  }

  useEffect(load, [token]);

  async function onAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    try {
      await apiFetch("/api/v1/modules/lockup/entries", {
        method: "POST",
        token,
        body: JSON.stringify({ detainee_name: name, cell_number: cell }),
      });
      toast.success(t("toast.saved", "Saved"));
      setName("");
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed");
    }
  }

  async function release(id: string) {
    if (!token) return;
    try {
      await apiFetch(`/api/v1/modules/lockup/entries/${id}/release`, { method: "POST", token, body: "{}" });
      toast.success(t("toast.released", "Released"));
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Release failed");
    }
  }

  if (!token) return null;

  return (
    <AppShell>
      <h1 className="text-xl font-bold text-accent-cyan">{t("modules.lockup", "Lock-up")}</h1>
      <AdvisoryBanner />
      {data?.rights_banner && (
        <div className="bg-status-warning/10 border border-status-warning/30 rounded-xl px-4 py-3 text-xs text-status-warning">
          BNSS s.47A — {data.rights_banner}
        </div>
      )}
      <form onSubmit={onAdd} className="flex flex-wrap gap-2 my-4">
        <input
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={t("lockup.name", "Detainee name")}
          className="field-input"
        />
        <input value={cell} onChange={(e) => setCell(e.target.value)} placeholder="Cell" className="field-input max-w-[100px]" />
        <button type="submit" className="px-4 py-2 rounded-xl bg-accent-cyan text-bg-primary font-bold text-sm">
          {t("lockup.add", "Add arrest")}
        </button>
      </form>
      {!data ? (
        <div className="animate-pulse h-24 holo-panel" />
      ) : data.items.length === 0 ? (
        <p className="text-text-secondary text-sm">{t("empty.lockup", "No detainees in lock-up. / లాకప్ ఖాళీగా ఉంది.")}</p>
      ) : (
        <ul className="space-y-2">
          {data.items.map((it) => (
            <li key={it.id} className="holo-panel p-3 flex justify-between items-center gap-2">
              <div>
                <strong>{it.detainee_name}</strong>
                <p className="text-xs text-text-secondary">
                  {it.cell_number} · {it.status} · {it.in_time?.slice(0, 16) ?? "—"}
                </p>
              </div>
              {it.status === "in_custody" && (
                <button type="button" onClick={() => release(it.id)} className="text-xs px-3 py-1 rounded-lg bg-status-ok/20 text-status-ok">
                  {t("lockup.release", "Release")}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      <AdvisoryFooter />
    </AppShell>
  );
}

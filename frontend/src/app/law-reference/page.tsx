"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";
import { AppShell, AdvisoryFooter } from "@/components/AppShell";
import { AdvisoryBanner } from "@/components/AdvisoryBanner";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { apiFetch } from "@/lib/api";

type LawItem = {
  id: string;
  law_type: string;
  section_number: string;
  section_name: string;
  severity_score: number | null;
};

export default function LawReferencePage() {
  const { t } = useTranslation();
  const { token } = useRequireAuth();
  const [q, setQ] = useState("theft");
  const [law, setLaw] = useState("");
  const [items, setItems] = useState<LawItem[] | null>(null);
  const [statute, setStatute] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function search() {
    if (!token) return;
    setLoading(true);
    try {
      const params = new URLSearchParams({ q });
      if (law) params.set("law", law);
      const res = await apiFetch<{ items: LawItem[]; count: number }>(`/api/v1/law/search?${params}`, { token });
      setItems(res.items);
      if (items === null && res.count === 0) {
        toast(t("empty.law", "No sections found"));
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Search failed");
      setItems([]);
    } finally {
      setLoading(false);
    }
  }

  async function checkApplicable() {
    if (!token) return;
    const today = new Date().toISOString().slice(0, 10);
    const res = await apiFetch<{ offence_statute: string }>(`/api/v1/law/applicable?incident_date=${today}`, { token });
    setStatute(res.offence_statute);
  }

  if (!token) return null;

  return (
    <AppShell>
      <h1 className="text-xl font-bold text-accent-cyan">{t("modules.law", "Law reference")}</h1>
      <AdvisoryBanner />
      <div className="flex flex-wrap gap-2 mt-4">
        <input value={q} onChange={(e) => setQ(e.target.value)} className="field-input flex-1 min-w-[200px]" placeholder="379, theft, POCSO…" />
        <select value={law} onChange={(e) => setLaw(e.target.value)} className="field-input max-w-[120px]">
          <option value="">All</option>
          <option value="BNS">BNS</option>
          <option value="IPC">IPC</option>
        </select>
        <button type="button" onClick={search} disabled={loading} className="px-4 py-2 rounded-xl bg-accent-cyan text-bg-primary font-bold text-sm">
          {loading ? "…" : t("law.search", "Search")}
        </button>
        <button type="button" onClick={checkApplicable} className="px-4 py-2 rounded-xl border border-border text-sm">
          IPC vs BNS today
        </button>
      </div>
      {statute && <p className="text-sm text-accent-cyan mt-2">Applicable statute for today: {statute}</p>}
      {!items && !loading && <p className="text-text-secondary text-sm mt-4">{t("empty.law_hint", "Search IPC/BNS from seeded database.")}</p>}
      {items?.length === 0 && <p className="text-text-secondary text-sm mt-4">{t("empty.law", "No sections found. / సెక్షన్లు కనిపించలేదు.")}</p>}
      <ul className="space-y-2 mt-4">
        {items?.map((row) => (
          <li key={row.id} className="holo-panel p-3 text-sm">
            <span className="text-accent-cyan font-mono">
              {row.law_type} §{row.section_number}
            </span>
            <div className="font-medium mt-1">{row.section_name}</div>
          </li>
        ))}
      </ul>
      <AdvisoryFooter />
    </AppShell>
  );
}

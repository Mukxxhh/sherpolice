"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { AppShell, AdvisoryFooter } from "@/components/AppShell";
import { AdvisoryBanner } from "@/components/AdvisoryBanner";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { apiFetch } from "@/lib/api";
import { useAuthStore } from "@/stores/authStore";
import { useUiStore } from "@/stores/uiStore";

type ChatResponse = {
  answer: string;
  tier: string;
  provider: string;
  degraded: boolean;
  advisory: string;
};

export default function ChatPage() {
  const { t } = useTranslation();
  const { token } = useRequireAuth();
  const user = useAuthStore((s) => s.user);
  const aiDegraded = useUiStore((s) => s.aiDegraded);
  const [message, setMessage] = useState("");
  const [tier, setTier] = useState("CASE_FACT");
  const [reply, setReply] = useState<ChatResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const assistant = user?.assistant_name || "ASSISTANT";

  async function send() {
    if (!token || !message.trim()) return;
    setLoading(true);
    setErr(null);
    try {
      const res = await apiFetch<ChatResponse>("/api/v1/query/chat", {
        method: "POST",
        token,
        body: JSON.stringify({ message, tier }),
      });
      setReply(res);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Chat failed");
    } finally {
      setLoading(false);
    }
  }

  if (!token) return null;

  return (
    <AppShell>
      <div className="space-y-4 max-w-2xl">
        <h1 className="text-xl font-bold text-accent-cyan">{t("modules.chat", "AI Command")}</h1>
        <AdvisoryBanner />
        {(aiDegraded || reply?.degraded) && (
          <div className="bg-[#FF950022] border border-[#FF950044] rounded-xl px-4 py-3 text-status-warning text-xs">
            Degraded AI mode — responses are rule-based. Set GROQ_API_KEY for full LLM.
          </div>
        )}
        <p className="text-text-secondary text-sm">
          {assistant} · Three-tier advisory · Tier 1 uses station documents only
        </p>
        <select
          value={tier}
          onChange={(e) => setTier(e.target.value)}
          className="field-input max-w-xs"
        >
          <option value="CASE_FACT">CASE_FACT (station docs)</option>
          <option value="SECTION_LOOKUP">SECTION_LOOKUP (law DB)</option>
          <option value="PROTOCOL_CHECKLIST">PROTOCOL_CHECKLIST (playbooks)</option>
        </select>
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          rows={4}
          className="field-input w-full"
          placeholder="Ask about case facts, sections, or protocol…"
        />
        <button
          type="button"
          disabled={loading}
          onClick={send}
          className="px-4 py-2 rounded-xl bg-accent-cyan text-bg-primary font-bold text-sm disabled:opacity-50"
        >
          {loading ? "…" : "Send"}
        </button>
        {err && <p className="text-status-critical text-sm">{err}</p>}
        {reply && (
          <div className="holo-panel p-4 text-sm whitespace-pre-wrap">
            <p className="text-[10px] text-text-muted mb-2">
              {reply.tier} · {reply.provider}
            </p>
            {reply.answer}
          </div>
        )}
        <AdvisoryFooter />
      </div>
    </AppShell>
  );
}

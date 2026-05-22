"use client";

import { useEffect, useRef, useState } from "react";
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

type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
  tier?: string;
  provider?: string;
  degraded?: boolean;
};

const TIER_LABELS: Record<string, string> = {
  CASE_FACT: "Case Facts",
  SECTION_LOOKUP: "Section Lookup",
  PROTOCOL_CHECKLIST: "Protocol",
};

export default function ChatPage() {
  const { t } = useTranslation();
  const { token } = useRequireAuth();
  const user = useAuthStore((s) => s.user);
  const aiDegraded = useUiStore((s) => s.aiDegraded);

  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [tier, setTier] = useState("CASE_FACT");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const assistant = user?.assistant_name || "SHER";

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  async function send() {
    const text = input.trim();
    if (!token || !text || loading) return;

    const userMsg: Message = {
      id: crypto.randomUUID(),
      role: "user",
      content: text,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);
    setErr(null);

    try {
      const history = messages.map((m) => ({ role: m.role, content: m.content }));
      const res = await apiFetch<ChatResponse>("/api/v1/query/chat", {
        method: "POST",
        token,
        body: JSON.stringify({ message: text, tier, history }),
      });

      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content: res.answer,
          tier: res.tier,
          provider: res.provider,
          degraded: res.degraded,
        },
      ]);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Chat failed");
      setMessages((prev) => prev.filter((m) => m.id !== userMsg.id));
    } finally {
      setLoading(false);
    }
  }

  function handleKey(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  }

  if (!token) return null;

  return (
    <AppShell>
      <div className="flex flex-col h-[calc(100vh-6rem)] max-w-2xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-3 flex-shrink-0">
          <div>
            <h1 className="text-xl font-bold text-accent-cyan">
              {t("modules.chat", "AI Command")}
            </h1>
            <p className="text-text-secondary text-xs mt-0.5">
              {assistant} · Three-tier advisory
            </p>
          </div>
          <select
            value={tier}
            onChange={(e) => setTier(e.target.value)}
            className="field-input text-xs py-1.5 px-3"
          >
            <option value="CASE_FACT">Case Facts</option>
            <option value="SECTION_LOOKUP">Section Lookup</option>
            <option value="PROTOCOL_CHECKLIST">Protocol Checklist</option>
          </select>
        </div>

        <AdvisoryBanner />

        {aiDegraded && (
          <div className="my-2 bg-[#FF950022] border border-[#FF950044] rounded-xl px-3 py-2 text-status-warning text-xs flex-shrink-0">
            Degraded AI mode — configure GROQ_API_KEY in Vercel for full LLM responses.
          </div>
        )}

        {/* Messages */}
        <div className="flex-1 overflow-y-auto space-y-3 py-3 pr-1">
          {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full text-text-muted text-sm gap-2">
              <span className="text-3xl">⚡</span>
              <p className="font-medium text-text-secondary">Ask {assistant}</p>
              <p className="text-xs text-center max-w-xs">
                Case facts, law sections, or step-by-step protocols — select a
                tier above and type your query.
              </p>
            </div>
          )}

          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm ${
                  msg.role === "user"
                    ? "bg-accent-cyan text-bg-primary font-medium rounded-br-sm"
                    : "holo-panel rounded-bl-sm"
                }`}
              >
                {msg.role === "assistant" && (
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className="text-[10px] text-text-muted font-mono">
                      {TIER_LABELS[msg.tier ?? ""] ?? msg.tier}
                    </span>
                    {msg.degraded ? (
                      <span className="text-[10px] text-status-warning">
                        · rule-engine
                      </span>
                    ) : (
                      msg.provider && (
                        <span className="text-[10px] text-status-ok">
                          · {msg.provider}
                        </span>
                      )
                    )}
                  </div>
                )}
                <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex justify-start">
              <div className="holo-panel rounded-2xl rounded-bl-sm px-4 py-3">
                <div className="flex gap-1 items-center h-4">
                  <span className="w-1.5 h-1.5 rounded-full bg-accent-cyan animate-bounce [animation-delay:0ms]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-accent-cyan animate-bounce [animation-delay:150ms]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-accent-cyan animate-bounce [animation-delay:300ms]" />
                </div>
              </div>
            </div>
          )}

          {err && (
            <p className="text-status-critical text-xs text-center py-1">{err}</p>
          )}

          <div ref={bottomRef} />
        </div>

        {/* Input */}
        <div className="flex-shrink-0 pt-2 border-t border-[#ffffff10]">
          <div className="flex gap-2 items-end">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKey}
              rows={2}
              className="field-input flex-1 resize-none text-sm"
              placeholder={`Ask about ${TIER_LABELS[tier]?.toLowerCase() ?? "case facts"}… (Enter to send, Shift+Enter for newline)`}
              disabled={loading}
            />
            <button
              type="button"
              disabled={loading || !input.trim()}
              onClick={send}
              className="px-4 py-2.5 rounded-xl bg-accent-cyan text-bg-primary font-bold text-sm disabled:opacity-40 transition-opacity flex-shrink-0"
            >
              Send
            </button>
          </div>
          {messages.length > 0 && (
            <button
              type="button"
              onClick={() => setMessages([])}
              className="mt-1.5 text-[10px] text-text-muted hover:text-text-secondary transition-colors"
            >
              Clear conversation
            </button>
          )}
        </div>

        <div className="flex-shrink-0 mt-2">
          <AdvisoryFooter />
        </div>
      </div>
    </AppShell>
  );
}

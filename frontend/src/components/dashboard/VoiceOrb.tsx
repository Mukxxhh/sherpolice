"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import { apiFetch } from "@/lib/api";
import { useAuthStore } from "@/stores/authStore";
import { useChatStore } from "@/stores/chatStore";
import { useUiStore } from "@/stores/uiStore";
import { AdvisoryBanner } from "@/components/AdvisoryBanner";
import { cn } from "@/lib/cn";

export function VoiceOrb({ className, compact }: { className?: string; compact?: boolean }) {
  const { t } = useTranslation();
  const token = useAuthStore((s) => s.token);
  const user = useAuthStore((s) => s.user);
  const assistant = user?.assistant_name || "ASSISTANT";
  const aiDegraded = useUiStore((s) => s.aiDegraded);
  const { isListening, setListening, addMessage, setSending, isSending } = useChatStore();
  const [draft, setDraft] = useState("");

  async function sendMessage(text: string) {
    if (!token || !text.trim()) return;
    addMessage({ role: "user", content: text.trim() });
    setSending(true);
    try {
      const res = await apiFetch<{
        status: string;
        detail?: string;
        advisory?: string;
      }>("/api/v1/ai/chat", {
        method: "POST",
        token,
        body: JSON.stringify({ message: text.trim() }),
      });
      addMessage({
        role: "assistant",
        content:
          res.status === "stub"
            ? `${assistant}: ${res.detail ?? "AI pipeline pending Phase 5."}`
            : String(res.detail ?? "OK"),
        tier: 1,
        advisory: res.advisory,
      });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "AI unavailable");
      addMessage({
        role: "system",
        content: "AI services degraded. Your message was queued if offline.",
        tier: 1,
      });
    } finally {
      setSending(false);
      setDraft("");
    }
  }

  if (compact) {
    return (
      <button
        type="button"
        disabled={isSending || aiDegraded}
        onClick={() => setListening(!isListening)}
        className={cn(
          "w-8 h-8 rounded-full border border-accent-cyan/50 flex items-center justify-center",
          isListening && "bg-accent-cyan/20 pulse-ring",
          (isSending || aiDegraded) && "opacity-40 cursor-not-allowed",
        )}
        aria-label={`Talk to ${assistant}`}
      >
        <span className="text-sm">🎙</span>
      </button>
    );
  }

  return (
    <div className={cn("flex flex-col items-center gap-3", className)}>
      <button
        type="button"
        disabled={isSending || aiDegraded}
        onClick={() => {
          setListening(!isListening);
          if (!isListening && draft) void sendMessage(draft);
        }}
        className={cn(
          "w-20 h-20 rounded-full border-2 border-accent-cyan flex items-center justify-center pulse-ring",
          isListening && "bg-accent-cyan/20",
          (isSending || aiDegraded) && "opacity-50 cursor-not-allowed",
        )}
        aria-label={`Talk to ${assistant}`}
      >
        <span className="text-2xl">🎙</span>
      </button>
      <p className="text-xs text-text-secondary text-center">
        {assistant}
        {aiDegraded ? " · degraded" : ""}
      </p>
      <input
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && void sendMessage(draft)}
        placeholder={t("login.submit")}
        className="w-full max-w-xs text-xs bg-bg-elevated border border-[#1E90FF33] rounded-lg px-3 py-2 text-white"
      />
      <AdvisoryBanner />
    </div>
  );
}

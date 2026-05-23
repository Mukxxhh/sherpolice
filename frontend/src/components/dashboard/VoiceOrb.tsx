"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/authStore";
import { useUiStore } from "@/stores/uiStore";
import { cn } from "@/lib/cn";

export function VoiceOrb({ className, compact }: { className?: string; compact?: boolean }) {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const assistant = user?.assistant_name || "ASSISTANT";
  const aiDegraded = useUiStore((s) => s.aiDegraded);
  const [isListening, setListening] = useState(false);

  const goToChat = () => router.push("/chat");

  if (compact) {
    return (
      <button
        type="button"
        disabled={aiDegraded}
        onClick={goToChat}
        className={cn(
          "w-8 h-8 rounded-full border border-accent-cyan/50 flex items-center justify-center",
          isListening && "bg-accent-cyan/20 pulse-ring",
          aiDegraded && "opacity-40 cursor-not-allowed",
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
        disabled={aiDegraded}
        onClick={() => {
          setListening(!isListening);
          goToChat();
        }}
        className={cn(
          "w-20 h-20 rounded-full border-2 border-accent-cyan flex items-center justify-center pulse-ring",
          isListening && "bg-accent-cyan/20",
          aiDegraded && "opacity-50 cursor-not-allowed",
        )}
        aria-label={`Talk to ${assistant}`}
      >
        <span className="text-2xl">🎙</span>
      </button>
      <p className="text-xs text-text-secondary text-center">
        {assistant}
        {aiDegraded ? " · degraded" : ""}
      </p>
      <button
        onClick={goToChat}
        className="w-full max-w-xs text-xs bg-bg-elevated border border-[#1E90FF33] rounded-lg px-3 py-2 text-white text-left opacity-60 hover:opacity-100 transition-opacity"
      >
        Click to open AI Assistant →
      </button>
    </div>
  );
}

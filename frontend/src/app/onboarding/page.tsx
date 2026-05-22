"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { apiFetch } from "@/lib/api";
import { useAuthStore, type SherUser } from "@/stores/authStore";
import { AdvisoryBanner } from "@/components/AdvisoryBanner";

export default function OnboardingPage() {
  const { t } = useTranslation();
  const router = useRouter();
  const token = useAuthStore((s) => s.token);
  const user = useAuthStore((s) => s.user);
  const setSession = useAuthStore((s) => s.setSession);
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!token) {
      router.replace("/login");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const updated = await apiFetch<SherUser>("/api/v1/settings/assistant-name", {
        method: "PUT",
        token,
        body: JSON.stringify({ assistant_name: name.trim() || "ASSISTANT" }),
      });
      if (user) setSession(token, { ...user, assistant_name: updated.assistant_name });
      router.replace("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen grid place-items-center bg-bg-primary p-6">
      <form onSubmit={onSubmit} className="holo-panel w-full max-w-md p-6 space-y-4">
        <h1 className="text-accent-cyan text-lg font-bold m-0">{t("onboarding.title")}</h1>
        <p className="text-text-secondary text-sm">
          Choose any name for your AI helper. Default display: ASSISTANT.
        </p>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={t("onboarding.placeholder")}
          maxLength={100}
          className="field-input"
        />
        {error && <p className="text-status-critical text-sm">{error}</p>}
        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 rounded-xl bg-gradient-to-r from-accent-cyan to-accent-blue text-bg-primary font-bold"
        >
          {loading ? "…" : t("login.submit")}
        </button>
        <AdvisoryBanner />
      </form>
    </main>
  );
}

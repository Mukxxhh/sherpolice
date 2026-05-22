"use client";

import { useEffect, useState } from "react";
import { AppShell, AdvisoryFooter } from "@/components/AppShell";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { apiFetch } from "@/lib/api";
import { assessHardware, type HardwareResult } from "@/lib/hardware";
import { useAuthStore, type SherUser } from "@/stores/authStore";
import { useUiStore, type UiMode } from "@/stores/uiStore";

export default function SettingsPage() {
  const { token, user } = useRequireAuth();
  const setSession = useAuthStore((s) => s.setSession);
  const { mode, setMode, perfTier } = useUiStore();
  const [assistantName, setAssistantName] = useState(user?.assistant_name || "");
  const [language, setLanguage] = useState(user?.preferred_language || "te");
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [hw, setHw] = useState<HardwareResult | null>(null);
  const [health, setHealth] = useState<Record<string, string> | null>(null);
  const [mfaSecret, setMfaSecret] = useState<string | null>(null);
  const [mfaUri, setMfaUri] = useState<string | null>(null);
  const [mfaCode, setMfaCode] = useState("");
  const [disablePassword, setDisablePassword] = useState("");

  useEffect(() => {
    if (user) {
      setAssistantName(user.assistant_name || "");
      setLanguage(user.preferred_language || "te");
    }
  }, [user]);

  useEffect(() => {
    assessHardware().then(setHw);
    if (!token) return;
    apiFetch<Record<string, string>>("/api/v1/health/degraded", { token })
      .then(setHealth)
      .catch(() => setHealth(null));
  }, [token]);

  async function saveAssistant() {
    if (!token || !user) return;
    setError(null);
    try {
      const updated = await apiFetch<SherUser>("/api/v1/settings/assistant-name", {
        method: "PUT",
        token,
        body: JSON.stringify({ assistant_name: assistantName.trim() || "ASSISTANT" }),
      });
      setSession(token, { ...user, assistant_name: updated.assistant_name });
      setMsg("Assistant name saved.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Save failed");
    }
  }

  async function saveLanguage() {
    if (!token || !user) return;
    setError(null);
    try {
      const updated = await apiFetch<SherUser>("/api/v1/settings/language", {
        method: "PUT",
        token,
        body: JSON.stringify({ preferred_language: language }),
      });
      setSession(token, { ...user, preferred_language: updated.preferred_language });
      setMsg("Language saved.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Save failed");
    }
  }

  async function toggleMode(next: UiMode) {
    setMode(next); // update local Zustand + localStorage immediately
    // Also persist to backend so the preference survives on other devices/sessions
    if (token) {
      try {
        await apiFetch("/api/v1/settings/ui-mode", {
          method: "PUT",
          token,
          body: JSON.stringify({ ui_mode: next }),  // field is ui_mode not mode
        });
      } catch {
        // Non-critical — localStorage is the source of truth for ui-mode
      }
    }
    setMsg(next === "2d" ? "2D mode enabled." : "3D mode enabled.");
  }

  if (!token) return null;

  const fieldStyle = {
    width: "100%",
    maxWidth: 400,
    marginTop: 6,
    padding: "10px 12px",
    borderRadius: 8,
    border: "1px solid #3D4F6B",
    background: "#0A1628",
    color: "#fff",
    boxSizing: "border-box" as const,
  };

  return (
    <AppShell>
      <h1 className="text-2xl font-bold text-accent-cyan mt-0">Settings</h1>
      {msg ? <p className="text-status-success text-sm">{msg}</p> : null}
      {error ? <p className="text-status-critical text-sm">{error}</p> : null}

      <section className="mt-6 holo-panel p-4 max-w-lg">
        <h2 className="text-sm text-text-secondary uppercase tracking-widest">System info</h2>
        <ul className="text-sm mt-3 space-y-1 text-text-secondary">
          <li>UI mode: <strong className="text-white">{mode}</strong></li>
          <li>Perf tier: <strong className="text-white">{perfTier}</strong></li>
          <li>FPS benchmark: <strong className="text-white">{hw?.fps ?? "—"}</strong></li>
          <li>WebGL: <strong className="text-white">{hw?.webglSupported ? "yes" : "no"}</strong></li>
          <li>GPU: <span className="text-xs">{hw?.gpuRenderer ?? "—"}</span></li>
          {health && (
            <>
              <li>Groq: {health.groq}</li>
              <li>Ollama: {health.ollama}</li>
              <li>Qdrant: {health.qdrant}</li>
              <li>Platform: {health.mode}</li>
            </>
          )}
        </ul>
        <div className="flex gap-2 mt-4">
          <button
            type="button"
            onClick={() => toggleMode("3d")}
            className={`px-3 py-2 rounded-lg text-xs font-bold ${mode === "3d" ? "bg-accent-cyan text-bg-primary" : "border border-[#3D4F6B]"}`}
          >
            3D mode
          </button>
          <button
            type="button"
            onClick={() => toggleMode("2d")}
            className={`px-3 py-2 rounded-lg text-xs font-bold ${mode === "2d" ? "bg-status-warning text-bg-primary" : "border border-[#3D4F6B]"}`}
          >
            2D fallback
          </button>
        </div>
      </section>

      <section className="mt-6">
        <h2 className="text-sm text-text-secondary">AI assistant</h2>
        <input value={assistantName} onChange={(e) => setAssistantName(e.target.value)} style={fieldStyle} />
        <button type="button" onClick={saveAssistant} className="mt-2 px-3 py-2 rounded-lg bg-accent-cyan text-bg-primary text-sm font-bold">
          Save assistant name
        </button>
      </section>

      {user && user.rank_level >= 6 ? (
        <section className="mt-6 max-w-lg">
          <h2 className="text-sm text-text-secondary">Two-factor authentication (SI+)</h2>
          <p className="text-sm text-text-secondary">Status: {user.mfa_enabled ? "Enabled" : "Not enabled"}</p>
          {!user.mfa_enabled ? (
            <>
              <button
                type="button"
                onClick={async () => {
                  if (!token) return;
                  try {
                    const res = await apiFetch<{ secret: string; provisioning_uri: string }>(
                      "/api/v1/auth/mfa/setup",
                      { method: "POST", token },
                    );
                    setMfaSecret(res.secret);
                    setMfaUri(res.provisioning_uri);
                  } catch (e) {
                    setError(e instanceof Error ? e.message : "MFA setup failed");
                  }
                }}
                className="mt-2 px-3 py-2 rounded-lg bg-accent-blue text-white text-sm"
              >
                Start MFA setup
              </button>
              {mfaUri ? <p className="text-[10px] break-all text-text-muted mt-2">{mfaUri}</p> : null}
              <input
                value={mfaCode}
                onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="6-digit code"
                style={{ ...fieldStyle, marginTop: 8 }}
              />
              <button
                type="button"
                onClick={async () => {
                  if (!token || !user) return;
                  try {
                    const updated = await apiFetch<SherUser>("/api/v1/auth/mfa/enable", {
                      method: "POST",
                      token,
                      body: JSON.stringify({ code: mfaCode }),
                    });
                    setSession(token, { ...user, mfa_enabled: updated.mfa_enabled });
                    setMsg("MFA enabled.");
                  } catch (e) {
                    setError(e instanceof Error ? e.message : "Invalid code");
                  }
                }}
                className="mt-2 px-3 py-2 rounded-lg bg-accent-cyan text-bg-primary text-sm font-bold"
              >
                Confirm MFA
              </button>
            </>
          ) : (
            <>
              <input
                type="password"
                value={disablePassword}
                onChange={(e) => setDisablePassword(e.target.value)}
                placeholder="Password"
                style={{ ...fieldStyle, marginTop: 8 }}
              />
              <input
                value={mfaCode}
                onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="MFA code"
                style={{ ...fieldStyle, marginTop: 8 }}
              />
              <button
                type="button"
                onClick={async () => {
                  if (!token || !user) return;
                  try {
                    const updated = await apiFetch<SherUser>("/api/v1/auth/mfa/disable", {
                      method: "POST",
                      token,
                      body: JSON.stringify({ password: disablePassword, code: mfaCode }),
                    });
                    setSession(token, { ...user, mfa_enabled: updated.mfa_enabled });
                    setMsg("MFA disabled.");
                  } catch (e) {
                    setError(e instanceof Error ? e.message : "Could not disable MFA");
                  }
                }}
                className="mt-2 px-3 py-2 rounded-lg bg-status-critical text-white text-sm"
              >
                Disable MFA
              </button>
            </>
          )}
        </section>
      ) : null}

      <section className="mt-6">
        <h2 className="text-sm text-text-secondary">Language</h2>
        <select value={language} onChange={(e) => setLanguage(e.target.value)} style={fieldStyle}>
          <option value="te">Telugu</option>
          <option value="en">English</option>
          <option value="hi">Hindi</option>
        </select>
        <button type="button" onClick={saveLanguage} className="mt-2 px-3 py-2 rounded-lg bg-accent-blue text-white text-sm">
          Save language
        </button>
      </section>
      <AdvisoryFooter />
    </AppShell>
  );
}

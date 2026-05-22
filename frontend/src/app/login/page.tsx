"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import { useTranslation } from "react-i18next";
import { apiFetch } from "@/lib/api";
import { assessHardware } from "@/lib/hardware";
import { useAuthStore, type SherUser } from "@/stores/authStore";
import { useUiStore } from "@/stores/uiStore";

const LoginScene3D = dynamic(() => import("@/components/3d/LoginScene3D"), {
  ssr: false,
  loading: () => <div className="fixed inset-0 bg-bg-primary" />,
});

type StationOption = { id: string; code: string; name: string; district: string };

function HardwareModal({ onContinue2D }: { onContinue2D: () => void }) {
  const { t } = useTranslation();
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-bg-primary p-4 overflow-y-auto">
      <div className="holo-panel max-w-lg w-full p-8 space-y-5 my-8">
        <h2 className="text-status-warning font-bold text-lg uppercase tracking-wider">
          ⚠️ {t("hardware.title")}
        </h2>
        <p className="text-text-secondary text-sm leading-relaxed">
          SHER uses a 3D holographic interface. WebGL or FPS benchmark failed on this device.
        </p>
        <button
          type="button"
          onClick={onContinue2D}
          className="w-full py-3 rounded-xl bg-gradient-to-r from-accent-blue to-accent-cyan text-bg-primary font-bold text-sm"
        >
          {t("hardware.continue_2d")}
        </button>
      </div>
    </div>
  );
}

function LoginForm({ is3D }: { is3D: boolean }) {
  const { t } = useTranslation();
  const router = useRouter();
  const setSession = useAuthStore((s) => s.setSession);
  const [badge, setBadge] = useState("");
  const [password, setPassword] = useState("");
  const [stationId, setStationId] = useState("");
  const [stations, setStations] = useState<StationOption[]>([]);
  const [mfaCode, setMfaCode] = useState("");
  const [mfaChallenge, setMfaChallenge] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    apiFetch<{ items: StationOption[] }>("/api/v1/stations/ap/public")
      .then((r) => setStations(r.items ?? []))
      .catch(() => setStations([]));
  }, []);

  async function finishLogin(accessToken: string) {
    const meRes = await apiFetch<{ user: SherUser; advisory: string }>("/api/v1/auth/me", {
      token: accessToken,
    });
    if (stationId) localStorage.setItem("sher_preferred_station", stationId);
    setSession(accessToken, meRes.user);
    router.push(!meRes.user.assistant_name ? "/onboarding" : "/dashboard");
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mfaChallenge) {
        const tokenRes = await apiFetch<{ access_token: string }>("/api/v1/auth/mfa/verify", {
          method: "POST",
          body: JSON.stringify({ mfa_challenge_token: mfaChallenge, code: mfaCode }),
        });
        await finishLogin(tokenRes.access_token);
        return;
      }

      const loginRes = await apiFetch<{
        access_token?: string | null;
        mfa_required?: boolean;
        mfa_challenge_token?: string | null;
      }>("/api/v1/auth/login", {
        method: "POST",
        body: JSON.stringify({
          badge_number: badge,
          password,
          ...(stationId ? { station_id: stationId } : {}),
        }),
      });

      if (loginRes.mfa_required && loginRes.mfa_challenge_token) {
        setMfaChallenge(loginRes.mfa_challenge_token);
        setPassword("");
        return;
      }
      if (!loginRes.access_token) throw new Error("Login failed");
      await finishLogin(loginRes.access_token);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Invalid badge number or password");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="holo-panel p-8 w-full max-w-sm space-y-5 glow-cyan">
      <div className="text-center space-y-1">
        <div className="flex justify-center mb-2">
          <Image
            src="/ap-police-logo.svg"
            alt="Andhra Pradesh Police"
            width={64}
            height={64}
            priority
          />
        </div>
        <div className="text-5xl font-black tracking-[0.35em] text-accent-cyan text-glow select-none">
          SHER
        </div>
        <div className="text-[11px] text-text-secondary tracking-[0.2em] uppercase">
          {t("app.title")}
        </div>
        {!is3D && (
          <span className="text-[10px] text-status-warning bg-[#FF950011] border border-[#FF950033] rounded-full px-3 py-0.5 inline-block">
            {t("login.2d_mode")}
          </span>
        )}
      </div>

      <div className="h-px bg-gradient-to-r from-transparent via-[#00D4FF44] to-transparent" />

      <form onSubmit={onSubmit} className="space-y-4">
        <Field label={t("login.badge")}>
          <input
            type="text"
            value={badge}
            onChange={(e) => setBadge(e.target.value)}
            placeholder="AP000001"
            required
            autoComplete="username"
            className="field-input"
          />
        </Field>

        {stations.length > 0 && (
          <Field label={t("login.station")}>
            <select
              value={stationId}
              onChange={(e) => setStationId(e.target.value)}
              className="field-input"
            >
              <option value="">— default from badge —</option>
              {stations.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.code} — {s.name} ({s.district})
                </option>
              ))}
            </select>
          </Field>
        )}

        {!mfaChallenge ? (
          <Field label={t("login.password")}>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
              className="field-input"
            />
          </Field>
        ) : (
          <Field label={t("login.mfa")}>
            <input
              type="text"
              inputMode="numeric"
              value={mfaCode}
              onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              required
              className="field-input tracking-[0.4em]"
            />
          </Field>
        )}

        {error && (
          <div className="bg-[#FF2D5511] border border-[#FF2D5533] rounded-xl px-4 py-3 text-status-critical text-xs">
            ⚠️ {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 rounded-xl bg-gradient-to-r from-accent-blue to-accent-cyan text-bg-primary font-bold text-sm uppercase tracking-widest disabled:opacity-50"
        >
          {loading ? "…" : t("login.submit")}
        </button>
      </form>

      <p className="text-center text-[10px] text-text-muted leading-relaxed">{t("advisory.short")}</p>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-[11px] text-text-secondary uppercase tracking-widest mb-1.5">
        {label}
      </label>
      {children}
    </div>
  );
}

export default function LoginPage() {
  const setPerfTier = useUiStore((s) => s.setPerfTier);
  const setMode = useUiStore((s) => s.setMode);
  const [state, setState] = useState<{
    checked: boolean;
    supported: boolean;
    perf: "high" | "medium" | "low";
    use2D: boolean;
    fps: number | null;
  }>({ checked: false, supported: true, perf: "high", use2D: false, fps: null });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const stored = localStorage.getItem("sher_ui_mode");
      if (stored === "2d") {
        setMode("2d");
        setState({ checked: true, supported: false, perf: "low", use2D: true, fps: null });
        return;
      }
      const hw = await assessHardware();
      if (cancelled) return;
      setPerfTier(hw.perf);
      const use2D = !hw.webglSupported || hw.perf === "low";
      if (use2D) setMode("2d");
      else setMode("3d");
      setState({
        checked: true,
        supported: hw.webglSupported,
        perf: hw.perf,
        use2D,
        fps: hw.fps,
      });
    })();
    return () => {
      cancelled = true;
    };
  }, [setPerfTier, setMode]);

  const force2D = () => {
    localStorage.setItem("sher_ui_mode", "2d");
    setMode("2d");
    setState((s) => ({ ...s, use2D: true }));
  };

  if (!state.checked) return <div className="fixed inset-0 bg-bg-primary" />;
  if (!state.supported && !state.use2D) return <HardwareModal onContinue2D={force2D} />;

  if (state.use2D) {
    return (
      <div className="min-h-screen bg-bg-primary flex items-center justify-center p-6">
        <LoginForm is3D={false} />
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-bg-primary">
      <LoginScene3D perf={state.perf} />
      <div className="absolute inset-0 flex items-center justify-center p-4">
        <LoginForm is3D />
      </div>
      {state.fps !== null && state.fps < 30 && (
        <div className="absolute bottom-5 left-1/2 -translate-x-1/2 text-xs text-status-warning">
          FPS ~{state.fps} —{" "}
          <button type="button" className="underline" onClick={force2D}>
            Switch to 2D
          </button>
        </div>
      )}
    </div>
  );
}

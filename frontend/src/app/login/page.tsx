"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { apiFetch } from "@/lib/api";
import { useAuthStore, type SherUser } from "@/stores/authStore";
import { useUiStore } from "@/stores/uiStore";

type StationOption = { id: string; code: string; name: string; district: string };

function StarField() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId: number;
    const stars: { x: number; y: number; size: number; speed: number; opacity: number }[] = [];

    function resize() {
      canvas!.width = window.innerWidth;
      canvas!.height = window.innerHeight;
    }
    resize();

    for (let i = 0; i < 150; i++) {
      stars.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        size: Math.random() * 1.5 + 0.5,
        speed: Math.random() * 0.3 + 0.05,
        opacity: Math.random() * 0.6 + 0.2,
      });
    }

    function draw() {
      ctx!.clearRect(0, 0, canvas!.width, canvas!.height);
      for (const star of stars) {
        ctx!.beginPath();
        ctx!.arc(star.x, star.y, star.size, 0, Math.PI * 2);
        ctx!.fillStyle = `rgba(255, 255, 255, ${star.opacity})`;
        ctx!.fill();
        star.y -= star.speed;
        star.x += star.speed * 0.3;
        if (star.y < -5) {
          star.y = canvas!.height + 5;
          star.x = Math.random() * canvas!.width;
        }
        if (star.x > canvas!.width + 5) {
          star.x = -5;
        }
      }
      animId = requestAnimationFrame(draw);
    }

    draw();
    window.addEventListener("resize", resize);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none"
      style={{ zIndex: 0 }}
    />
  );
}

function LoginForm() {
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
  const [scanning, setScanning] = useState(false);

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

    setScanning(true);
    setTimeout(() => {
      router.push(!meRes.user.assistant_name ? "/onboarding" : "/dashboard");
    }, 1300);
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
    <div className="relative z-10 flex flex-col items-center gap-6">
      {/* AP Police Seal */}
      <div className="relative">
        <div
          className="w-24 h-24 rounded-full flex items-center justify-center"
          style={{
            border: '1.5px solid rgba(0, 212, 255, 0.3)',
            background: 'rgba(0, 212, 255, 0.03)',
          }}
        >
          <Image
            src="/ap-police-logo.svg"
            alt="Andhra Pradesh Police"
            width={64}
            height={64}
            priority
          />
        </div>
        <div
          className="absolute inset-[-4px] rounded-full"
          style={{
            border: '1px solid rgba(0, 212, 255, 0.15)',
            animation: 'spin 30s linear infinite',
          }}
        />
      </div>

      {/* Title */}
      <div className="text-center space-y-2">
        <h1 className="text-[32px] font-semibold tracking-[0.35em] text-accent-cyan text-glow font-ui select-none">
          SHER
        </h1>
        <p className="font-mono text-micro text-text-secondary tracking-[0.2em] uppercase leading-relaxed">
          DIRECTIONAL HUB FOR REAL-TIME<br />UNIFIED VIGILANCE & ANALYSIS
        </p>
        <p className="font-mono text-micro text-text-muted tracking-[0.15em] uppercase">
          ANDHRA PRADESH POLICE · CONFIDENTIAL SYSTEM
        </p>
      </div>

      {/* Login Card */}
      <div
        className="w-full max-w-sm hud-corners relative overflow-hidden"
        style={{
          background: 'rgba(7, 20, 38, 0.8)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          border: '0.5px solid rgba(0, 212, 255, 0.2)',
          borderRadius: 8,
          padding: 32,
        }}
      >
        {scanning && <div className="auth-scan" />}

        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label className="label-section block mb-1.5">BADGE NUMBER</label>
            <input
              type="text"
              value={badge}
              onChange={(e) => setBadge(e.target.value)}
              placeholder="AP000001"
              required
              autoComplete="username"
              className="field-input"
            />
          </div>

          {stations.length > 0 && (
            <div>
              <label className="label-section block mb-1.5">STATION</label>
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
            </div>
          )}

          {!mfaChallenge ? (
            <div>
              <label className="label-section block mb-1.5">PASSWORD</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
                className="field-input"
              />
            </div>
          ) : (
            <div>
              <label className="label-section block mb-1.5">MFA CODE</label>
              <input
                type="text"
                inputMode="numeric"
                value={mfaCode}
                onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                required
                className="field-input tracking-[0.4em] text-center"
              />
            </div>
          )}

          {error && (
            <div
              className="text-micro text-severity-critical px-3 py-2.5 rounded"
              style={{ background: 'rgba(255, 45, 85, 0.08)', border: '0.5px solid rgba(255, 45, 85, 0.2)' }}
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading || scanning}
            className="w-full py-2.5 rounded font-mono text-micro uppercase tracking-[0.25em] font-semibold transition-all disabled:opacity-50"
            style={{
              background: 'linear-gradient(135deg, #1E90FF, #00D4FF)',
              color: '#040D1A',
            }}
          >
            {loading ? "VERIFYING..." : scanning ? "AUTHENTICATED" : "AUTHENTICATE"}
          </button>
        </form>

        <p className="font-mono text-micro text-text-muted text-center mt-4 tracking-wider">
          MFA REQUIRED FOR SI AND ABOVE
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  const setPerfTier = useUiStore((s) => s.setPerfTier);
  const setMode = useUiStore((s) => s.setMode);

  useEffect(() => {
    setMode("2d");
    setPerfTier("high");
  }, [setMode, setPerfTier]);

  return (
    <div className="min-h-screen bg-bg-base flex items-center justify-center p-6 relative overflow-hidden">
      <StarField />

      {/* Grid overlay */}
      <div
        className="fixed inset-0 pointer-events-none opacity-30"
        style={{
          backgroundImage: `
            linear-gradient(rgba(0, 212, 255, 0.03) 1px, transparent 1px),
            linear-gradient(90deg, rgba(0, 212, 255, 0.03) 1px, transparent 1px)
          `,
          backgroundSize: '40px 40px',
        }}
      />

      <LoginForm />
    </div>
  );
}

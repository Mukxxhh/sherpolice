"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore, isTokenExpired } from "@/stores/authStore";

export default function HomePage() {
  const router = useRouter();
  const token = useAuthStore((s) => s.token);
  const clear = useAuthStore((s) => s.clear);
  const [hydrated, setHydrated] = useState(false);

  // Wait for sessionStorage rehydration before deciding where to send the user
  useEffect(() => {
    const unsub = useAuthStore.persist.onFinishHydration(() => setHydrated(true));
    if (useAuthStore.persist.hasHydrated()) setHydrated(true);
    return unsub;
  }, []);

  useEffect(() => {
    if (!hydrated) return;

    const valid = token && !isTokenExpired(token);

    if (!valid) {
      // No token or expired — clear any stale session and go to login
      if (token) clear();
      router.replace("/login");
    } else {
      router.replace("/dashboard");
    }
  }, [hydrated, token, router, clear]);

  // Splash screen while determining destination
  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#040D1A",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 14,
      }}
    >
      {/* Animated seal ring */}
      <div
        style={{
          width: 56,
          height: 56,
          borderRadius: "50%",
          border: "1.5px solid rgba(0,212,255,0.25)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          position: "relative",
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: -4,
            borderRadius: "50%",
            border: "1px solid rgba(0,212,255,0.12)",
            animation: "seal-rotate 8s linear infinite",
            borderTopColor: "rgba(0,212,255,0.5)",
          }}
        />
        <span style={{ color: "#00D4FF", fontSize: 20, fontWeight: 700, letterSpacing: 1 }}>
          AP
        </span>
      </div>

      <div
        style={{
          fontFamily: "var(--font-mono, monospace)",
          fontSize: 22,
          fontWeight: 900,
          letterSpacing: "0.35em",
          color: "#00D4FF",
        }}
      >
        SHER
      </div>
      <div
        style={{
          fontFamily: "var(--font-mono, monospace)",
          color: "rgba(255,255,255,0.25)",
          fontSize: 11,
          letterSpacing: "0.2em",
          textTransform: "uppercase",
        }}
      >
        Andhra Pradesh Police
      </div>

      {/* Subtle loading dots */}
      <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
        {[0, 0.2, 0.4].map((delay, i) => (
          <div
            key={i}
            style={{
              width: 4,
              height: 4,
              borderRadius: "50%",
              background: "rgba(0,212,255,0.4)",
              animation: `blink 1.2s ${delay}s ease-in-out infinite`,
            }}
          />
        ))}
      </div>
    </div>
  );
}

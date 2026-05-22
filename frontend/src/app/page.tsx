"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/authStore";

export default function HomePage() {
  const router = useRouter();
  const token = useAuthStore((s) => s.token);

  useEffect(() => {
    // Wait one tick for Zustand to rehydrate from localStorage
    const id = setTimeout(() => {
      router.replace(token ? "/dashboard" : "/login");
    }, 50);
    return () => clearTimeout(id);
  }, [token, router]);

  // Dark loading screen while deciding where to redirect
  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#050A14",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 12,
      }}
    >
      <div
        style={{
          fontSize: "2rem",
          fontWeight: 900,
          letterSpacing: "0.3em",
          color: "#00D4FF",
        }}
      >
        SHER
      </div>
      <div style={{ color: "#3D4F6B", fontSize: 13 }}>
        Andhra Pradesh Police Command Intelligence
      </div>
    </div>
  );
}

"use client";

import { useRouter } from "next/navigation";

export default function NotFound() {
  const router = useRouter();

  return (
    <div className="min-h-screen bg-[#040D1A] flex flex-col items-center justify-center px-4">
      {/* Grid background */}
      <div
        className="fixed inset-0 pointer-events-none opacity-40"
        style={{
          backgroundImage:
            "linear-gradient(rgba(0,212,255,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(0,212,255,0.04) 1px, transparent 1px)",
          backgroundSize: "40px 40px",
        }}
      />

      <div className="relative z-10 text-center space-y-6 max-w-md">
        {/* Large 404 */}
        <div
          className="font-mono font-bold leading-none"
          style={{
            fontSize: "clamp(72px, 15vw, 120px)",
            color: "rgba(0,212,255,0.15)",
            textShadow: "0 0 40px rgba(0,212,255,0.1)",
          }}
        >
          404
        </div>

        {/* Icon */}
        <div className="flex justify-center">
          <div className="w-16 h-16 rounded-full border border-[rgba(0,212,255,0.3)] bg-[rgba(0,212,255,0.05)] flex items-center justify-center">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="rgba(0,212,255,0.6)" strokeWidth="1.5">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
          </div>
        </div>

        <div className="space-y-2">
          <div className="text-[18px] font-semibold text-white tracking-wide">
            Page Not Found
          </div>
          <div className="text-[13px] font-mono text-[rgba(255,255,255,0.4)] leading-relaxed">
            The module you requested does not exist or has been moved to a different location in the system.
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <button
            onClick={() => router.push("/dashboard")}
            className="px-5 py-2.5 rounded-lg text-[13px] font-mono font-medium tracking-wide transition-all"
            style={{
              background: "rgba(0,212,255,0.12)",
              border: "1px solid rgba(0,212,255,0.3)",
              color: "#00D4FF",
            }}
            onMouseOver={(e) => {
              (e.currentTarget as HTMLButtonElement).style.background = "rgba(0,212,255,0.2)";
            }}
            onMouseOut={(e) => {
              (e.currentTarget as HTMLButtonElement).style.background = "rgba(0,212,255,0.12)";
            }}
          >
            RETURN TO DASHBOARD
          </button>
          <button
            onClick={() => router.back()}
            className="px-5 py-2.5 rounded-lg text-[13px] font-mono text-[rgba(255,255,255,0.45)] transition-all"
            style={{
              border: "1px solid rgba(255,255,255,0.1)",
            }}
            onMouseOver={(e) => {
              (e.currentTarget as HTMLButtonElement).style.color = "rgba(255,255,255,0.75)";
            }}
            onMouseOut={(e) => {
              (e.currentTarget as HTMLButtonElement).style.color = "rgba(255,255,255,0.45)";
            }}
          >
            GO BACK
          </button>
        </div>

        {/* Bottom label */}
        <div className="pt-4 font-mono text-micro text-[rgba(255,255,255,0.18)] tracking-widest">
          SHER · ANDHRA PRADESH POLICE COMMAND SYSTEM
        </div>
      </div>
    </div>
  );
}

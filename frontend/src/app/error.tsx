"use client";

import { useEffect } from "react";

interface Props {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function GlobalError({ error, reset }: Props) {
  useEffect(() => {
    console.error("[SHER Error]", error);
  }, [error]);

  return (
    <div className="min-h-screen bg-[#040D1A] flex flex-col items-center justify-center px-4">
      <div
        className="fixed inset-0 pointer-events-none opacity-30"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,45,85,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(255,45,85,0.04) 1px, transparent 1px)",
          backgroundSize: "40px 40px",
        }}
      />

      <div className="relative z-10 text-center space-y-6 max-w-md">
        {/* Icon */}
        <div className="flex justify-center">
          <div
            className="w-16 h-16 rounded-full flex items-center justify-center"
            style={{
              border: "1px solid rgba(255,45,85,0.4)",
              background: "rgba(255,45,85,0.07)",
            }}
          >
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="rgba(255,45,85,0.8)" strokeWidth="1.5">
              <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
              <line x1="12" y1="9" x2="12" y2="13" />
              <line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
          </div>
        </div>

        <div className="space-y-2">
          <div className="text-[18px] font-semibold text-white tracking-wide">
            System Error
          </div>
          <div className="text-[13px] font-mono text-[rgba(255,255,255,0.4)] leading-relaxed">
            An unexpected error occurred in the SHER system. The incident has been logged.
          </div>
          {error.digest && (
            <div className="text-micro font-mono text-[rgba(255,45,85,0.5)]">
              Ref: {error.digest}
            </div>
          )}
        </div>

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <button
            onClick={reset}
            className="px-5 py-2.5 rounded-lg text-[13px] font-mono font-medium tracking-wide transition-all"
            style={{
              background: "rgba(255,45,85,0.1)",
              border: "1px solid rgba(255,45,85,0.3)",
              color: "#FF2D55",
            }}
            onMouseOver={(e) => {
              (e.currentTarget as HTMLButtonElement).style.background = "rgba(255,45,85,0.18)";
            }}
            onMouseOut={(e) => {
              (e.currentTarget as HTMLButtonElement).style.background = "rgba(255,45,85,0.1)";
            }}
          >
            RETRY
          </button>
          <button
            onClick={() => window.location.replace("/dashboard")}
            className="px-5 py-2.5 rounded-lg text-[13px] font-mono text-[rgba(255,255,255,0.45)] transition-all"
            style={{ border: "1px solid rgba(255,255,255,0.1)" }}
            onMouseOver={(e) => {
              (e.currentTarget as HTMLButtonElement).style.color = "rgba(255,255,255,0.75)";
            }}
            onMouseOut={(e) => {
              (e.currentTarget as HTMLButtonElement).style.color = "rgba(255,255,255,0.45)";
            }}
          >
            GO TO DASHBOARD
          </button>
        </div>

        <div className="pt-4 font-mono text-micro text-[rgba(255,255,255,0.18)] tracking-widest">
          SHER · ANDHRA PRADESH POLICE COMMAND SYSTEM
        </div>
      </div>
    </div>
  );
}

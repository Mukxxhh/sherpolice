"use client";

// ── Deterministic pseudo-random particles (no Math.random = SSR-safe) ────────
const PARTICLES = Array.from({ length: 40 }, (_, i) => {
  const driftMap = ["particle-drift-a", "particle-drift-b", "particle-drift-c"] as const;
  return {
    id: i,
    x: (i * 37 + 13) % 100,
    y: (i * 71 + 23) % 100,
    size: ((i * 3) % 3) + 1,
    delay: ((i * 4) % 80) / 10,
    duration: 6 + ((i * 7) % 8),
    opacity: (15 + ((i * 11) % 30)) / 100,
    drift: driftMap[i % 3],
  };
});

// ── Ashoka Chakra spokes ──────────────────────────────────────────────────────
const CHAKRA_SPOKES = Array.from({ length: 24 }, (_, i) => {
  const angle = ((i * 360) / 24) * (Math.PI / 180);
  const cx = 10;
  const cy = 10;
  const innerR = 3.5;
  const outerR = 8.5;
  return {
    key: i,
    x1: cx + innerR * Math.cos(angle - Math.PI / 2),
    y1: cy + innerR * Math.sin(angle - Math.PI / 2),
    x2: cx + outerR * Math.cos(angle - Math.PI / 2),
    y2: cy + outerR * Math.sin(angle - Math.PI / 2),
  };
});

export function BackgroundCanvas() {
  return (
    <div
      aria-hidden="true"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: -10,
        pointerEvents: "none",
        overflow: "hidden",
        background: "#040D1A",
      }}
    >
      {/* ── Glow orbs ─────────────────────────────────────────────────── */}
      <div
        style={{
          position: "absolute",
          top: "15%",
          left: "55%",
          width: 700,
          height: 700,
          background: "radial-gradient(circle, rgba(0,212,255,0.05) 0%, transparent 65%)",
          borderRadius: "50%",
          transform: "translate(-50%,-50%)",
          animation: "glow-pulse 8s ease-in-out infinite",
        }}
      />
      <div
        style={{
          position: "absolute",
          top: "72%",
          left: "22%",
          width: 500,
          height: 500,
          background: "radial-gradient(circle, rgba(30,144,255,0.06) 0%, transparent 65%)",
          borderRadius: "50%",
          transform: "translate(-50%,-50%)",
          animation: "glow-pulse 12s ease-in-out infinite 4s",
        }}
      />
      <div
        style={{
          position: "absolute",
          top: "50%",
          left: "85%",
          width: 300,
          height: 300,
          background: "radial-gradient(circle, rgba(48,209,88,0.04) 0%, transparent 65%)",
          borderRadius: "50%",
          transform: "translate(-50%,-50%)",
          animation: "glow-pulse 10s ease-in-out infinite 2s",
        }}
      />

      {/* ── AP Police Seal — top-right, slowly rotating ───────────────── */}
      <div
        style={{
          position: "absolute",
          top: 32,
          right: 56,
          width: 160,
          height: 160,
          opacity: 0.1,
          animation: "seal-rotate 120s linear infinite",
        }}
      >
        <svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" fill="none">
          {/* Dashed outer ring */}
          <circle cx="100" cy="100" r="96" stroke="#00D4FF" strokeWidth="1" strokeDasharray="5 3" />
          <circle cx="100" cy="100" r="84" stroke="#00D4FF" strokeWidth="0.5" />
          {/* Decorative dots on ring */}
          {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => {
            const rad = (deg * Math.PI) / 180;
            return (
              <circle
                key={deg}
                cx={100 + 90 * Math.cos(rad)}
                cy={100 + 90 * Math.sin(rad)}
                r="2.5"
                fill="#00D4FF"
              />
            );
          })}
          {/* Top arc text path */}
          <defs>
            <path id="seal-top-arc" d="M 10,100 A 90,90 0 1,1 190,100" />
            <path id="seal-bot-arc" d="M 10,100 A 90,90 0 0,0 190,100" />
          </defs>
          <text fontFamily="monospace" fontSize="9.5" fill="#00D4FF" letterSpacing="2.8">
            <textPath href="#seal-top-arc" startOffset="7%">ANDHRA PRADESH POLICE</textPath>
          </text>
          <text fontFamily="monospace" fontSize="8" fill="#00D4FF" letterSpacing="2">
            <textPath href="#seal-bot-arc" startOffset="16%">SEWA · SURAKSHA · NYAYA</textPath>
          </text>
          {/* Shield */}
          <path
            d="M100 34 L136 52 L142 86 L100 128 L58 86 L64 52 Z"
            stroke="#00D4FF"
            strokeWidth="1.5"
            fill="rgba(0,212,255,0.07)"
          />
          {/* 8-pointed star on top of shield */}
          <polygon
            points="100,26 103.5,35 113,35 105.5,41 108,50 100,44.5 92,50 94.5,41 87,35 96.5,35"
            fill="#00D4FF"
            opacity="0.9"
          />
          {/* AP monogram */}
          <text
            x="100"
            y="84"
            textAnchor="middle"
            fontFamily="monospace"
            fontSize="20"
            fontWeight="700"
            fill="#00D4FF"
          >
            AP
          </text>
          <text
            x="100"
            y="98"
            textAnchor="middle"
            fontFamily="monospace"
            fontSize="6.5"
            letterSpacing="3"
            fill="#00D4FF"
          >
            POLICE
          </text>
          {/* Inner decorative lines */}
          <line x1="72" y1="106" x2="128" y2="106" stroke="#00D4FF" strokeWidth="0.5" opacity="0.6" />
        </svg>
      </div>

      {/* ── Second seal — bottom-left, counter-rotate, more transparent ── */}
      <div
        style={{
          position: "absolute",
          bottom: 32,
          left: 48,
          width: 100,
          height: 100,
          opacity: 0.05,
          animation: "seal-rotate 180s linear infinite reverse",
        }}
      >
        <svg viewBox="0 0 200 200" fill="none">
          <circle cx="100" cy="100" r="96" stroke="#00D4FF" strokeWidth="1.5" strokeDasharray="6 4" />
          <circle cx="100" cy="100" r="70" stroke="#00D4FF" strokeWidth="0.8" />
          <circle cx="100" cy="100" r="44" stroke="#00D4FF" strokeWidth="0.5" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
            const rad = (deg * Math.PI) / 180;
            return (
              <line
                key={deg}
                x1={100 + 44 * Math.cos(rad)}
                y1={100 + 44 * Math.sin(rad)}
                x2={100 + 70 * Math.cos(rad)}
                y2={100 + 70 * Math.sin(rad)}
                stroke="#00D4FF"
                strokeWidth="0.8"
              />
            );
          })}
        </svg>
      </div>

      {/* ── Indian Flag — bottom-right corner, gently waving ─────────── */}
      <div
        style={{
          position: "absolute",
          bottom: 70,
          right: 64,
          opacity: 0.18,
          display: "flex",
          alignItems: "flex-start",
          gap: 0,
        }}
      >
        {/* Flag pole */}
        <div
          style={{
            width: 2,
            height: 54,
            background: "linear-gradient(180deg, rgba(220,180,90,0.8), rgba(220,180,90,0.3))",
            borderRadius: 1,
            flexShrink: 0,
          }}
        />
        {/* Flag body — three bands */}
        <div
          style={{
            transformOrigin: "left center",
            animation: "flag-wave 5s ease-in-out infinite",
          }}
        >
          {/* Saffron */}
          <div style={{ width: 72, height: 13, background: "#FF9933" }} />
          {/* White with chakra */}
          <div
            style={{
              width: 72,
              height: 13,
              background: "#FFFFFF",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <svg width="20" height="20" viewBox="0 0 20 20">
              <circle cx="10" cy="10" r="8.5" stroke="#000080" strokeWidth="1.2" fill="none" />
              <circle cx="10" cy="10" r="2" fill="#000080" />
              {CHAKRA_SPOKES.map((s) => (
                <line
                  key={s.key}
                  x1={s.x1}
                  y1={s.y1}
                  x2={s.x2}
                  y2={s.y2}
                  stroke="#000080"
                  strokeWidth="0.7"
                />
              ))}
            </svg>
          </div>
          {/* Green */}
          <div style={{ width: 72, height: 13, background: "#138808" }} />
        </div>
      </div>

      {/* ── Grid overlay (very subtle) ────────────────────────────────── */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage: `
            linear-gradient(rgba(0,212,255,0.025) 1px, transparent 1px),
            linear-gradient(90deg, rgba(0,212,255,0.025) 1px, transparent 1px)
          `,
          backgroundSize: "60px 60px",
        }}
      />

      {/* ── Particles ────────────────────────────────────────────────── */}
      {PARTICLES.map((p) => (
        <div
          key={p.id}
          style={{
            position: "absolute",
            left: `${p.x}%`,
            top: `${p.y}%`,
            width: p.size,
            height: p.size,
            borderRadius: "50%",
            background: p.id % 5 === 0 ? "#1E90FF" : "#00D4FF",
            opacity: p.opacity,
            animation: `${p.drift} ${p.duration}s ${p.delay}s infinite ease-in-out alternate`,
          }}
        />
      ))}
    </div>
  );
}

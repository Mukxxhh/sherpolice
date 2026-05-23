/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ["class"],
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        bg: {
          base: "#040D1A",
          primary: "#040D1A",
          surface: "#071426",
          panel: "#0A1F3D",
          elevated: "#0D2347",
        },
        accent: {
          cyan: "#00D4FF",
          blue: "#1E90FF",
          "cyan-dim": "rgba(0, 212, 255, 0.08)",
        },
        border: {
          subtle: "rgba(0, 212, 255, 0.08)",
          default: "rgba(0, 212, 255, 0.15)",
          strong: "rgba(0, 212, 255, 0.35)",
          glow: "rgba(0, 212, 255, 0.6)",
        },
        severity: {
          critical: "#FF2D55",
          "critical-bg": "rgba(255, 45, 85, 0.12)",
          high: "#FF9500",
          "high-bg": "rgba(255, 149, 0, 0.12)",
          medium: "#1E90FF",
          "medium-bg": "rgba(30, 144, 255, 0.12)",
          low: "#30D158",
          "low-bg": "rgba(48, 209, 88, 0.1)",
        },
        status: {
          critical: "#FF2D55",
          warning: "#FF9500",
          success: "#30D158",
          info: "#00D4FF",
        },
        text: {
          primary: "#E2E8F0",
          secondary: "rgba(255, 255, 255, 0.55)",
          muted: "rgba(255, 255, 255, 0.3)",
          accent: "#00D4FF",
          code: "rgba(0, 212, 255, 0.8)",
        },
      },
      fontSize: {
        'display': ['36px', { lineHeight: '1.1', fontWeight: '600' }],
        'heading': ['22px', { lineHeight: '1.2', fontWeight: '600' }],
        'subheading': ['18px', { lineHeight: '1.3', fontWeight: '500' }],
        'body': ['14px', { lineHeight: '1.6' }],
        'small': ['12px', { lineHeight: '1.5' }],
        'micro': ['11px', { lineHeight: '1.4' }],
        'mono-data': ['13px', { lineHeight: '1.4' }],
        'stat': ['28px', { lineHeight: '1', fontWeight: '700' }],
      },
      fontFamily: {
        ui: ["Space Grotesk", "Inter", "sans-serif"],
        mono: ["JetBrains Mono", "Fira Code", "Courier New", "monospace"],
      },
      animation: {
        "pulse-slow": "pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        "float": "float 6s ease-in-out infinite",
        "glow": "glow 2s ease-in-out infinite alternate",
        "scan": "scan 2s linear infinite",
        "pulse-red": "pulse-red 1.5s infinite",
        "pulse-green": "pulse-green 2s infinite",
        "pulse-cyan": "pulse-cyan 2s infinite",
        "grid-drift": "grid-drift 60s linear infinite",
      },
      keyframes: {
        float: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-10px)" },
        },
        glow: {
          "0%": { boxShadow: "0 0 5px #00D4FF, 0 0 10px #00D4FF" },
          "100%": { boxShadow: "0 0 20px #00D4FF, 0 0 40px #00D4FF, 0 0 80px #00D4FF" },
        },
        scan: {
          "0%": { transform: "translateY(-100%)" },
          "100%": { transform: "translateY(100vh)" },
        },
        "pulse-red": {
          "0%, 100%": { boxShadow: "0 0 4px #FF2D55" },
          "50%": { boxShadow: "0 0 12px #FF2D55, 0 0 24px rgba(255,45,85,0.3)" },
        },
        "pulse-green": {
          "0%, 100%": { boxShadow: "0 0 4px #30D158" },
          "50%": { boxShadow: "0 0 12px #30D158, 0 0 24px rgba(48,209,88,0.3)" },
        },
        "pulse-cyan": {
          "0%, 100%": { boxShadow: "0 0 4px #00D4FF" },
          "50%": { boxShadow: "0 0 12px #00D4FF, 0 0 24px rgba(0,212,255,0.3)" },
        },
        "grid-drift": {
          "0%": { backgroundPosition: "0 0" },
          "100%": { backgroundPosition: "40px 40px" },
        },
      },
      backdropBlur: {
        xs: "2px",
      },
    },
  },
  plugins: [],
};

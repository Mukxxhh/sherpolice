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
          primary: "#050A14",
          surface: "#0A1628",
          elevated: "#0F1E38",
        },
        accent: {
          cyan: "#00D4FF",
          blue: "#1E90FF",
        },
        status: {
          critical: "#FF2D55",
          warning: "#FF9500",
          success: "#30D158",
          info: "#00D4FF",
        },
        text: {
          primary: "#FFFFFF",
          secondary: "#8E9BB5",
          muted: "#3D4F6B",
        },
      },
      fontFamily: {
        mono: ["JetBrains Mono", "Fira Code", "monospace"],
      },
      animation: {
        "pulse-slow": "pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        "float": "float 6s ease-in-out infinite",
        "glow": "glow 2s ease-in-out infinite alternate",
        "scan": "scan 2s linear infinite",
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
      },
      backdropBlur: {
        xs: "2px",
      },
    },
  },
  plugins: [],
};

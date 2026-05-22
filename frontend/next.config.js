/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // "standalone" is needed for Docker self-hosted only; Vercel manages its own bundling
  ...(process.env.NEXT_STANDALONE === "1" ? { output: "standalone" } : {}),
  async rewrites() {
    if (process.env.NEXT_PUBLIC_API_URL) return [];
    // In production (Vercel) without a configured backend URL, let Next.js API routes handle /api/*
    if (process.env.NODE_ENV === "production") return [];
    return [
      {
        source: "/api/:path*",
        destination: `${process.env.INTERNAL_API_URL || "http://127.0.0.1:8000"}/api/:path*`,
      },
    ];
  },
};

module.exports = nextConfig;

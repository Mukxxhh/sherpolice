/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,

  // Packages that must run in Node.js runtime (not bundled for edge)
  serverExternalPackages: ["bcryptjs", "@neondatabase/serverless"],

  // Better tree-shaking for heavy icon/UI libs
  experimental: {
    optimizePackageImports: ["lucide-react", "@radix-ui/react-dialog", "recharts"],
  },

  // Security + caching headers
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-DNS-Prefetch-Control", value: "on" },
        ],
      },
      {
        source: "/api/:path*",
        headers: [{ key: "Cache-Control", value: "no-store" }],
      },
      {
        source: "/_next/static/(.*)",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
    ];
  },

  // Dev proxy to Python backend (ignored on Vercel)
  async rewrites() {
    if (process.env.NEXT_PUBLIC_API_URL) return [];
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

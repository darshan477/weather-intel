import type { NextConfig } from "next";

/**
 * Everything is served from a single origin in development: the browser only
 * talks to the Next.js server, which proxies API, health and docs to the
 * FastAPI backend. No second URL or CORS setup is needed.
 */
const BACKEND_ORIGIN = (process.env.BACKEND_URL || "http://127.0.0.1:8000").replace(/\/$/, "");

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  agentRules: false,
  turbopack: {
    // The repository root has another lockfile; keep the workspace scoped here.
    root: process.cwd(),
  },
  experimental: {
    optimizePackageImports: ["lucide-react", "framer-motion"],
  },
  async rewrites() {
    return [
      { source: "/api/v1/:path*", destination: `${BACKEND_ORIGIN}/api/v1/:path*` },
      { source: "/health", destination: `${BACKEND_ORIGIN}/health` },
      { source: "/docs", destination: `${BACKEND_ORIGIN}/docs` },
      { source: "/redoc", destination: `${BACKEND_ORIGIN}/redoc` },
      { source: "/openapi.json", destination: `${BACKEND_ORIGIN}/openapi.json` },
    ];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};

export default nextConfig;

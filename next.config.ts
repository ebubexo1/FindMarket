import type { NextConfig } from "next";

/**
 * The browser never talks to Express directly: /api/* is rewritten to the
 * Node.js API tier so cookies stay same-origin and CORS stays out of the
 * client bundle. Server components call API_ORIGIN directly.
 */
const API_ORIGIN = process.env.API_ORIGIN ?? "http://127.0.0.1:4000";

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  reactStrictMode: true,
  // Dynamic pages stream metadata into <body> by default, which crawlers and
  // audits that only inspect <head> miss. Match every user agent so metadata is
  // resolved before the shell flushes and description/social tags stay in <head>.
  htmlLimitedBots: /.*/,
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${API_ORIGIN}/api/:path*`,
      },
      {
        source: "/uploads/:path*",
        destination: `${API_ORIGIN}/uploads/:path*`,
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
        ],
      },
    ];
  },
};

export default nextConfig;

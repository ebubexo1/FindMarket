import path from "node:path";
import dotenv from "dotenv";

// The API process is started with tsx, so load env files explicitly.
// .env.local wins over .env, matching Next.js precedence.
const root = process.cwd();
dotenv.config({ path: path.join(root, ".env") });
dotenv.config({ path: path.join(root, ".env.local"), override: true });

function int(value: string | undefined, fallback: number): number {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export const config = {
  nodeEnv: process.env.NODE_ENV ?? "development",
  port: int(process.env.API_PORT, 4000),
  // Loopback keeps the API private when Next proxies to it on the same host.
  // Set API_HOST=0.0.0.0 only when a separate web host must reach it directly.
  host: process.env.API_HOST ?? "127.0.0.1",
  mongoUri: process.env.MONGODB_URI ?? "mongodb://127.0.0.1:27017/findmarket",
  webOrigin: process.env.WEB_ORIGIN ?? "http://localhost:3000",
  sessionTtlSeconds: int(process.env.SESSION_TTL_SECONDS, 60 * 60 * 24 * 30),
  searchCacheTtlSeconds: int(process.env.SEARCH_CACHE_TTL_SECONDS, 60),
  freshnessDays: int(process.env.LISTING_FRESHNESS_DAYS, 7),
  redisUrl: process.env.REDIS_URL ?? "",
  // Web context is best-effort: turn it off for offline installs, or raise the
  // timeout on slow networks.
  searchWebLookup: process.env.SEARCH_WEB_LOOKUP !== "off",
  webLookupTimeoutMs: int(process.env.WEB_LOOKUP_TIMEOUT_MS, 2000),
  uploadMaxBytes: int(process.env.UPLOAD_MAX_MB, 10) * 1024 * 1024,
  // Laplacian variance below this reads as blurry. Raise it for stricter
  // checks, lower it if good phone photos are being rejected.
  uploadMinSharpness: int(process.env.UPLOAD_MIN_SHARPNESS, 15),
  // Persistent volumes on a host usually mount outside the repo, so production
  // can point uploads at /data/uploads while local development keeps ./uploads.
  uploadDir: process.env.UPLOAD_DIR
    ? path.resolve(root, process.env.UPLOAD_DIR)
    : path.join(root, "uploads"),
} as const;

export const isProduction = config.nodeEnv === "production";

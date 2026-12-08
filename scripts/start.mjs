/**
 * Production entrypoint.
 *
 * Runs the Express API first on its private port, waits until it is listening,
 * then starts Next.js on the port the host injects ($PORT, or 3000). Next
 * rewrites /api/* and /uploads/* to the API, so only the web port is public.
 *
 * Using a script instead of shell syntax keeps the same command working on
 * Windows, Linux and container hosts.
 */
import { spawn } from "node:child_process";
import path from "node:path";
import dotenv from "dotenv";

const root = process.cwd();

// Match the API's own precedence so .env.local overrides .env locally. Hosts
// normally inject plain environment variables, which dotenv never overrides.
dotenv.config({ path: path.join(root, ".env") });
dotenv.config({ path: path.join(root, ".env.local"), override: true });

const webPort = process.env.PORT || "3000";
const apiPort = process.env.API_PORT || "4000";
const apiHost = process.env.API_HOST || "127.0.0.1";
const probeHost = apiHost === "0.0.0.0" || apiHost === "::" ? "127.0.0.1" : apiHost;

// Prefer API_ORIGIN because that is exactly what the Next rewrite targets. It
// also keeps the probe correct when the host maps the API differently.
let probeBase = `http://${probeHost}:${apiPort}`;
if (process.env.API_ORIGIN) {
  try {
    probeBase = new URL(process.env.API_ORIGIN).origin;
  } catch {
    // Ignore malformed values and fall back to host/port.
  }
}

const nextBin = path.join(root, "node_modules", "next", "dist", "bin", "next");
const tsxBin = path.join(root, "node_modules", "tsx", "dist", "cli.mjs");

const children = [];
let stopping = false;

function spawnChild(label, args) {
  const child = spawn(process.execPath, args, { cwd: root, stdio: "inherit" });
  child.on("exit", (code) => {
    if (stopping) return;
    console.error(
      JSON.stringify({ level: "error", msg: "start_child_exited", child: label, exitCode: code }),
    );
    stop();
    process.exitCode = code ?? 1;
  });
  children.push(child);
  return child;
}

function stop(signal = "SIGTERM") {
  if (stopping) return;
  stopping = true;
  for (const child of children) {
    if (child.exitCode === null) child.kill(signal);
  }
  setTimeout(() => {
    for (const child of children) {
      if (child.exitCode === null) child.kill("SIGKILL");
    }
  }, 10_000).unref();
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitForApi(timeoutMs = 30_000) {
  const startedAt = Date.now();
  while (Date.now() - startedAt < timeoutMs) {
    if (children[0].exitCode !== null) return false;
    try {
      // A 503 (database down) still proves the API is listening, so read the
      // body rather than checking res.ok. Verify it is FindMarket and not some
      // unrelated process that happens to own the port.
      const res = await fetch(`${probeBase}/api/health`, {
        signal: AbortSignal.timeout(1_500),
      });
      const body = await res.json().catch(() => null);
      if (body?.data?.status === "ok" || body?.data?.status === "degraded") return true;
    } catch {
      // Not listening yet.
    }
    await sleep(400);
  }
  return false;
}

const api = spawnChild("api", [tsxBin, "server/index.ts"]);
const ready = await waitForApi();

if (!ready) {
  console.error(
    JSON.stringify({
      level: "error",
      msg: "api_not_ready",
      hint: "The API did not become healthy, so Next.js was not started. Check MONGODB_URI, the database credentials and Atlas network access, then redeploy.",
    }),
  );
  stop();
  process.exit(1);
}

spawnChild("web", [nextBin, "start", "-p", webPort, "-H", process.env.WEB_HOST || "0.0.0.0"]);

process.on("SIGINT", () => stop("SIGINT"));
process.on("SIGTERM", () => stop("SIGTERM"));

// Keep the entrypoint alive until a signal arrives; child exits trigger stop().
void api;

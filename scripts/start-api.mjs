/**
 * API-only entrypoint.
 *
 * Use this when Next.js runs on a different host (for example Vercel) and the
 * Express API runs on Render/Railway. A standalone service must bind to the
 * port the host injects ($PORT) and listen publicly, so API_PORT and API_HOST
 * default differently from the combined `npm start` entrypoint.
 */
import { spawn } from "node:child_process";
import path from "node:path";
import dotenv from "dotenv";

const root = process.cwd();

// Same precedence as server/config.ts, so local runs match the combined mode.
dotenv.config({ path: path.join(root, ".env") });
dotenv.config({ path: path.join(root, ".env.local"), override: true });

const port = process.env.API_PORT || process.env.PORT || "4000";

const env = {
  ...process.env,
  API_PORT: port,
  API_HOST: process.env.API_HOST || "0.0.0.0",
};

const tsxBin = path.join(root, "node_modules", "tsx", "dist", "cli.mjs");

const child = spawn(process.execPath, [tsxBin, "server/index.ts"], {
  cwd: root,
  stdio: "inherit",
  env,
});

child.on("exit", (code) => {
  process.exitCode = code ?? 1;
});

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => {
    if (child.exitCode === null) child.kill(signal);
  });
}

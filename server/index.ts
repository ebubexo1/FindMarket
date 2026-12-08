import { randomUUID } from "node:crypto";
import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import { initCache } from "./cache";
import { config } from "./config";
import { connectDb, dbState, disconnectDb } from "./db";
import { errorHandler, fail, ok } from "./http";
import merchantRoutes from "./routes/merchant";
import publicRoutes from "./routes/public";
import uploadRoutes from "./routes/uploads";

async function main(): Promise<void> {
  await connectDb();
  await initCache();

  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", 1);

  app.use((req, res, next) => {
    const requestId = req.header("x-request-id") ?? randomUUID();
    res.locals.requestId = requestId;
    res.setHeader("x-request-id", requestId);

    const startedAt = performance.now();
    res.on("finish", () => {
      console.log(
        JSON.stringify({
          level: "info",
          type: "request",
          requestId,
          method: req.method,
          path: req.originalUrl,
          status: res.statusCode,
          durationMs: Math.round(performance.now() - startedAt),
        }),
      );
    });
    next();
  });

  app.use(
    cors({
      origin: config.webOrigin,
      credentials: true,
      methods: ["GET", "POST", "OPTIONS"],
    }),
  );
  app.use(express.json({ limit: "100kb" }));
  app.use(cookieParser());

  // Merchant photos are written by the upload route and served from the API
  // tier, so they work in dev and in the production build alike.
  app.use(
    "/uploads",
    express.static(config.uploadDir, {
      index: false,
      dotfiles: "deny",
      maxAge: "7d",
      immutable: true,
    }),
  );

  app.get("/api/health", (_req, res) => {
    const db = dbState();
    const healthy = db === "up";
    res.status(healthy ? 200 : 503);
    ok(res, {
      status: healthy ? "ok" : "degraded",
      database: db,
      uptimeSeconds: Math.round(process.uptime()),
      freshnessDays: config.freshnessDays,
      version: "1.0.0",
    });
  });

  app.use("/api/merchant", merchantRoutes);
  app.use("/api/uploads", uploadRoutes);
  app.use("/api", publicRoutes);

  app.use((_req, res) => {
    fail(res, 404, "NOT_FOUND", "Route not found.");
  });

  app.use(errorHandler);

  const server = app.listen(config.port, config.host, () => {
    const safeUri = config.mongoUri.replace(/\/\/[^@]*@/, "//***@");
    console.log(
      JSON.stringify({
        level: "info",
        msg: "FindMarket API listening",
        host: config.host,
        port: config.port,
        database: safeUri,
        env: config.nodeEnv,
        cache: config.redisUrl ? "redis" : "in-process",
      }),
    );
  });

  const shutdown = (signal: string) => {
    console.log(JSON.stringify({ level: "info", msg: "shutting down", signal }));
    server.close(() => {
      void disconnectDb().finally(() => process.exit(0));
    });
    setTimeout(() => process.exit(1), 10_000).unref();
  };

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}

main().catch((error: unknown) => {
  console.error(
    JSON.stringify({
      level: "error",
      msg: "api_failed_to_start",
      error: error instanceof Error ? error.message : String(error),
      hint: "Is MongoDB running? Check MONGODB_URI in .env.local",
    }),
  );
  process.exit(1);
});

import type Redis from "ioredis";
import { config } from "./config";

/**
 * Search result cache. Redis is used when REDIS_URL is configured (the spec's
 * production topology); otherwise an in-process map keeps local development
 * zero-setup. Either way the TTL is short and writes purge the namespace.
 */

type MemoryEntry = { value: string; expiresAt: number };

const memory = new Map<string, MemoryEntry>();
const MEMORY_LIMIT = 500;

let redis: Redis | null = null;

export async function initCache(): Promise<void> {
  if (!config.redisUrl) {
    console.log(
      JSON.stringify({
        level: "info",
        msg: "search cache: in-process (set REDIS_URL for Redis)",
      }),
    );
    return;
  }

  try {
    const { default: RedisClient } = await import("ioredis");
    const client = new RedisClient(config.redisUrl, {
      lazyConnect: true,
      maxRetriesPerRequest: 1,
      enableOfflineQueue: false,
    });
    await client.connect();
    redis = client;
    console.log(JSON.stringify({ level: "info", msg: "search cache: redis connected" }));
  } catch (error) {
    console.warn(
      JSON.stringify({
        level: "warn",
        msg: "search cache: redis unavailable, using in-process cache",
        error: error instanceof Error ? error.message : String(error),
      }),
    );
  }
}

export async function cacheGet<T>(key: string): Promise<T | null> {
  if (redis) {
    try {
      const raw = await redis.get(key);
      return raw ? (JSON.parse(raw) as T) : null;
    } catch {
      return null;
    }
  }

  const hit = memory.get(key);
  if (!hit) return null;
  if (hit.expiresAt <= Date.now()) {
    memory.delete(key);
    return null;
  }
  return JSON.parse(hit.value) as T;
}

export async function cacheSet(
  key: string,
  value: unknown,
  ttlSeconds = config.searchCacheTtlSeconds,
): Promise<void> {
  const raw = JSON.stringify(value);

  if (redis) {
    try {
      await redis.set(key, raw, "EX", ttlSeconds);
    } catch {
      // Cache failures never break a request.
    }
    return;
  }

  if (memory.size >= MEMORY_LIMIT) {
    const oldest = memory.keys().next().value;
    if (oldest) memory.delete(oldest);
  }
  memory.set(key, { value: raw, expiresAt: Date.now() + ttlSeconds * 1000 });
}

export async function cacheDelPrefix(prefix: string): Promise<void> {
  if (redis) {
    try {
      const keys = await redis.keys(`${prefix}*`);
      if (keys.length > 0) await redis.del(...keys);
    } catch {
      // ignore
    }
    return;
  }

  for (const key of memory.keys()) {
    if (key.startsWith(prefix)) memory.delete(key);
  }
}

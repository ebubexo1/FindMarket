/**
 * Server-only API client used by React Server Components. Client islands use
 * same-origin /api/* (proxied by the Next rewrite) through lib/client.ts.
 */
import type { ApiEnvelope } from "./types";

const API_ORIGIN = process.env.API_ORIGIN ?? "http://127.0.0.1:4000";

export async function apiGet<T>(
  path: string,
  cookieHeader?: string,
): Promise<ApiEnvelope<T> | null> {
  try {
    const res = await fetch(`${API_ORIGIN}${path}`, {
      cache: "no-store",
      headers: {
        accept: "application/json",
        ...(cookieHeader ? { cookie: cookieHeader } : {}),
      },
    });
    if (!res.ok) return null;
    return (await res.json()) as ApiEnvelope<T>;
  } catch {
    return null;
  }
}

export function apiOrigin(): string {
  return API_ORIGIN;
}

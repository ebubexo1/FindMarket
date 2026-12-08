import type { ApiErrorBody } from "./types";

/**
 * Client-side fetch helper. Always same-origin: /api/* is rewritten to the
 * Express tier by next.config.ts, so the session cookie travels normally.
 */
export async function apiJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    credentials: "same-origin",
    ...init,
    headers: {
      accept: "application/json",
      ...(init?.body ? { "content-type": "application/json" } : {}),
      ...init?.headers,
    },
  });

  return parseResponse<T>(res);
}

/** Multipart upload. The browser sets the boundary, so no content-type here. */
export async function apiUpload<T>(
  path: string,
  file: File,
  kind: "shop" | "listing" | "atlas",
): Promise<T> {
  const form = new FormData();
  form.append("file", file);

  const res = await fetch(`${path}?kind=${encodeURIComponent(kind)}`, {
    method: "POST",
    body: form,
    credentials: "same-origin",
    headers: { accept: "application/json" },
  });

  return parseResponse<T>(res);
}

async function parseResponse<T>(res: Response): Promise<T> {
  const raw = await res.text();
  const body = raw ? (JSON.parse(raw) as unknown) : null;

  if (!res.ok) {
    const parsed = body as ApiErrorBody | null;
    throw new Error(parsed?.error?.message ?? `Request failed (${res.status})`);
  }

  return (body as { data: T }).data;
}

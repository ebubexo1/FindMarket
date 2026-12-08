"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiJson } from "@/lib/client";
import { StoreIcon } from "@/components/Icons";
import type { MerchantMe } from "@/lib/types";

export function MerchantLoginForm() {
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await apiJson<MerchantMe>("/api/merchant/login", {
        method: "POST",
        body: JSON.stringify({ phone, password }),
      });
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not sign in.");
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={submit}
      className="overflow-hidden rounded-panel border border-ink-3 bg-surface-2 shadow-card"
    >
      <div className="border-b border-ink-3 p-6">
        <span className="grid h-10 w-10 place-items-center rounded-full bg-surface text-ink">
          <StoreIcon size={19} />
        </span>
        <h2 className="mt-4 font-display text-2xl font-semibold leading-tight tracking-tight">
          Use your shop phone number.
        </h2>
        <p className="mt-1.5 text-sm leading-6 text-ink-2">
          The same number you registered with. Your PIN is not shown again.
        </p>
      </div>

      <div className="p-6">
        <div className="grid gap-4">
          <div>
            <label htmlFor="phone" className="label">
              Phone number
            </label>
            <input
              id="phone"
              name="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              required
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              className="input mt-1.5"
              placeholder="0803 000 0001"
            />
          </div>

          <div>
            <label htmlFor="password" className="label">
              PIN
            </label>
            <input
              id="password"
              name="password"
              type="password"
              inputMode="numeric"
              autoComplete="current-password"
              required
              minLength={4}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="input mt-1.5"
              placeholder="••••"
            />
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-field border border-warn/40 bg-warn/10 px-4 py-3 text-sm font-semibold text-warn"
            >
              {error}
            </p>
          )}

          <button type="submit" disabled={busy} className="btn-primary w-full">
            {busy ? "Signing in…" : "Sign in"}
          </button>
        </div>

        <div className="mt-5 border-t border-ink-3 pt-4 text-sm text-ink-2">
          <p>
            New here?{" "}
            <Link
              href="/merchant/register"
              className="font-semibold text-ink underline-offset-4 hover:underline"
            >
              Create your shop
            </Link>
          </p>
          <p className="mt-2 text-xs leading-5">
            No demo accounts. A merchant account is created only when you register a real
            shop.
          </p>
        </div>
      </div>
    </form>
  );
}

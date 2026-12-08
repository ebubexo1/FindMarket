"use client";

import { useState } from "react";

type Props = {
  shopId: string;
  initialCount: number;
};

export function VisitButton({ shopId, initialCount }: Props) {
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [count, setCount] = useState(initialCount);

  async function logVisit() {
    setState("sending");
    try {
      const res = await fetch(`/api/shops/${shopId}/contact`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ channel: "visit" }),
      });
      if (!res.ok) throw new Error("failed");
      const body = (await res.json()) as { data?: { contactCount?: number } };
      if (typeof body.data?.contactCount === "number") setCount(body.data.contactCount);
      setState("done");
    } catch {
      setState("error");
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={logVisit}
        disabled={state === "sending" || state === "done"}
        className="btn-primary w-full sm:w-auto"
      >
        {state === "done" ? "Visit logged ✓" : state === "sending" ? "Logging…" : "I’m coming"}
      </button>
      <p className="mt-1.5 text-2xs text-ink-2" aria-live="polite">
        {state === "error"
          ? "Could not log that. Try again."
          : `${count} shoppers logged contact`}
      </p>
    </div>
  );
}

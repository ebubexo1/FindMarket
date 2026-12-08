"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="container-page py-20">
      <p className="label">Something broke</p>
      <h1 className="mt-3 font-display text-[clamp(2.6rem,6vw,4.5rem)] font-semibold leading-[0.98] tracking-tighter text-balance">
        The page failed to load.
      </h1>
      <p className="mt-4 max-w-lg text-base leading-7 text-ink-2 text-pretty">
        This is usually the API tier being unreachable. Check that MongoDB and the
        Node.js API are running, then try again.
      </p>
      <div className="mt-6 flex flex-wrap gap-2">
        <button type="button" onClick={reset} className="btn-primary">
          Try again
        </button>
        <Link href="/" className="btn-secondary">
          Back home
        </Link>
      </div>
    </div>
  );
}

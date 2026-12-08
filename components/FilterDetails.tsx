"use client";

import { useEffect, useRef } from "react";

/**
 * A native <details> panel that is always open on wide screens. The summary is
 * hidden at that breakpoint, so without this the filter form would stay closed.
 */
export function FilterDetails({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const query = window.matchMedia("(min-width: 900px)");

    function apply() {
      if (ref.current && query.matches) ref.current.open = true;
    }

    apply();
    query.addEventListener("change", apply);
    return () => query.removeEventListener("change", apply);
  }, []);

  return (
    <details
      ref={ref}
      className="group overflow-hidden rounded-panel border border-ink-3 bg-surface-2"
    >
      {children}
    </details>
  );
}

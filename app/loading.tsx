export default function Loading() {
  return (
    <div className="container-page py-12" aria-busy="true" aria-live="polite">
      <p className="label">Loading market data</p>
      <div className="mt-4 h-12 w-2/3 animate-pulse rounded-card bg-surface" />
      <div className="mt-3 h-4 w-1/2 animate-pulse rounded-pill bg-surface" />
      <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, index) => (
          <div
            key={index}
            className="h-28 animate-pulse rounded-panel border border-ink-3 bg-surface"
            style={{ animationDelay: `${index * 60}ms` }}
          />
        ))}
      </div>
      <span className="sr-only">Loading…</span>
    </div>
  );
}

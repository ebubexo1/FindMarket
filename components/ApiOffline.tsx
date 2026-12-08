export function ApiOffline() {
  return (
    <div className="rounded-panel border border-ink-3 bg-surface-2 p-6 shadow-card sm:p-8">
      <p className="text-2xs font-semibold uppercase tracking-label text-warn">
        Backend not reachable
      </p>
      <h2 className="mt-2 font-display text-2xl font-semibold tracking-tight">
        The API tier is not running.
      </h2>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-ink-2">
        This page reads live data from the Node.js API on port 4000. Start the whole
        stack with one command:
      </p>
      <pre className="mt-4 overflow-x-auto rounded-field bg-ink px-4 py-3 text-2xs leading-6 text-bg">
        <code>npm run dev</code>
      </pre>
      <p className="mt-3 text-2xs leading-5 text-ink-2">
        Requires MongoDB at <code className="rounded bg-surface px-1.5 py-0.5 font-semibold text-ink">mongodb://127.0.0.1:27017/findmarket</code>. Set{" "}
        <code className="rounded bg-surface px-1.5 py-0.5 font-semibold text-ink">MONGODB_URI</code> in{" "}
        <code className="rounded bg-surface px-1.5 py-0.5 font-semibold text-ink">.env.local</code> to point elsewhere.
      </p>
    </div>
  );
}

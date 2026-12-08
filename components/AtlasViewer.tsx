"use client";

import { useState } from "react";
import { AtlasStep } from "./AtlasStep";
import { RouteStrip } from "./RouteStrip";
import { ChevronLeftIcon, ChevronRightIcon } from "./Icons";
import type { RouteDTO } from "@/lib/types";

type Props = {
  routes: RouteDTO[];
  marketName: string;
};

export function AtlasViewer({ routes, marketName }: Props) {
  const [routeIndex, setRouteIndex] = useState(0);
  const [stepIndex, setStepIndex] = useState(0);

  const route = routes[routeIndex];

  if (!route) {
    return (
      <div className="rounded-panel border border-dashed border-ink-3 bg-surface px-6 py-14 text-center">
        <p className="label">Atlas</p>
        <h2 className="mt-2 font-display text-2xl font-semibold tracking-tight">
          No routes for {marketName} yet.
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-ink-2">
          No Atlas media has been published for this market. Routes appear here once an
          operator adds ordered steps.
        </p>
      </div>
    );
  }

  const nodes = route.nodes;
  const node = nodes[stepIndex] ?? nodes[0];

  function selectRoute(index: number) {
    setRouteIndex(index);
    setStepIndex(0);
  }

  if (!node) {
    return (
      <div className="rounded-panel border border-dashed border-ink-3 bg-surface px-6 py-14 text-center">
        <p className="label">Atlas</p>
        <h2 className="mt-2 font-display text-2xl font-semibold tracking-tight">
          This route has no media steps.
        </h2>
        <p className="mt-2 text-sm text-ink-2">Try another route above.</p>
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3 pb-3">
        <div>
          <p className="label">Choose a route</p>
          <p className="mt-1 text-sm text-ink-2">
            Each route starts at a gate and ends at the stall.
          </p>
        </div>
        <p className="text-xs text-ink-2">
          {routes.length} route{routes.length === 1 ? "" : "s"}
        </p>
      </div>

      <RouteStrip routes={routes} activeIndex={routeIndex} onSelect={selectRoute} />

      <div className="mt-6 grid gap-6 min-[900px]:grid-cols-[minmax(0,1fr)_320px]">
        <div>
          <AtlasStep
            node={node}
            index={stepIndex}
            total={nodes.length}
            onSelect={setStepIndex}
          />

          <div className="mt-5 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setStepIndex((current) => Math.max(0, current - 1))}
              disabled={stepIndex === 0}
              className="btn-secondary"
            >
              <ChevronLeftIcon size={16} />
              Previous
            </button>
            <p className="text-xs text-ink-2" aria-live="polite">
              Step {stepIndex + 1} of {nodes.length}
            </p>
            <button
              type="button"
              onClick={() =>
                setStepIndex((current) => Math.min(nodes.length - 1, current + 1))
              }
              disabled={stepIndex >= nodes.length - 1}
              className="btn-primary"
            >
              Next step
              <ChevronRightIcon size={16} />
            </button>
          </div>
        </div>

        <aside className="overflow-hidden rounded-panel border border-ink-3 bg-surface-2">
          <div className="border-b border-ink-3 p-5">
            <p className="label">Route</p>
            <h2 className="mt-1 font-display text-xl font-semibold leading-tight tracking-tight">
              {route.name}
            </h2>
          </div>

          <div className="p-5">
            <p className="text-sm leading-6 text-ink-2">{route.description}</p>

            <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-ink-3 pt-4">
              <div>
                <dt className="text-2xs font-semibold uppercase tracking-label text-ink-2">
                  Steps
                </dt>
                <dd className="stat-number mt-0.5 text-2xl">{nodes.length}</dd>
              </div>
              <div>
                <dt className="text-2xs font-semibold uppercase tracking-label text-ink-2">
                  Walk time
                </dt>
                <dd className="stat-number mt-0.5 text-2xl">
                  {route.durationMinutes}
                  <span className="ml-1 text-2xs font-semibold uppercase tracking-label text-ink-2">
                    min
                  </span>
                </dd>
              </div>
            </dl>

            <ol className="mt-4 space-y-1 border-t border-ink-3 pt-4">
              {nodes.map((step, index) => {
                const active = index === stepIndex;
                return (
                  <li key={step.id}>
                    <button
                      type="button"
                      onClick={() => setStepIndex(index)}
                      aria-current={active ? "step" : undefined}
                      className={`flex w-full items-start gap-2.5 rounded-field px-2.5 py-2 text-left text-sm leading-5 transition duration-200 ${
                        active
                          ? "bg-ink text-bg"
                          : "text-ink-2 hover:bg-surface hover:text-ink"
                      }`}
                    >
                      <span
                        className={`mt-px w-6 shrink-0 text-[11px] font-semibold tabular-nums ${
                          active ? "text-bg/50" : "text-ink-2"
                        }`}
                      >
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <span className="line-clamp-2">{step.caption}</span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>
        </aside>
      </div>
    </div>
  );
}

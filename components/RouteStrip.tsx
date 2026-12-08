"use client";

import type { RouteDTO } from "@/lib/types";

type Props = {
  routes: RouteDTO[];
  activeIndex: number;
  onSelect: (index: number) => void;
};

export function RouteStrip({ routes, activeIndex, onSelect }: Props) {
  return (
    <div
      className="-mx-5 overflow-x-auto px-5 pb-1 no-scrollbar sm:mx-0 sm:px-0"
      role="tablist"
      aria-label="Atlas routes"
    >
      <div className="flex w-max gap-2 sm:w-auto sm:flex-wrap">
        {routes.map((route, index) => {
          const active = index === activeIndex;
          return (
            <button
              key={route.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onSelect(index)}
              className={`group flex min-h-tap items-center gap-2 rounded-pill px-4 text-sm font-semibold transition duration-200 ease-spring ${
                active
                  ? "bg-ink text-bg"
                  : "bg-surface text-ink-2 hover:text-ink"
              }`}
            >
              <span
                className={`text-[11px] tabular-nums ${
                  active ? "text-bg/50" : "text-ink-2"
                }`}
              >
                {String(index + 1).padStart(2, "0")}
              </span>
              {route.name}
            </button>
          );
        })}
      </div>
    </div>
  );
}

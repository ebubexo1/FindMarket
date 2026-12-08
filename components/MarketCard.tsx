import Link from "next/link";
import type { MarketSummary } from "@/lib/types";
import { ArrowUpRightIcon, CompassIcon } from "@/components/Icons";

export function MarketCard({
  market,
  index,
}: {
  market: MarketSummary;
  index: number;
}) {
  const initial = market.name.trim().charAt(0).toUpperCase() || "M";

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-panel border border-ink-3 bg-surface-2 transition duration-300 ease-spring hover:-translate-y-1 hover:border-ink/25 hover:shadow-lift">
      <div className="relative h-32 overflow-hidden border-b border-ink-3 bg-surface">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-grid-lines bg-grid opacity-40 [mask-image:linear-gradient(to_bottom_left,black,transparent_75%)]"
        />
        <p className="absolute left-5 top-4 text-2xs font-semibold uppercase tracking-label text-ink-2">
          MKT / {String(index + 1).padStart(2, "0")}
        </p>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-8 right-3 select-none font-display text-[8.5rem] font-semibold leading-none tracking-tighter text-ink/10 transition-transform duration-500 ease-spring group-hover:-translate-y-1 group-hover:text-ink/15"
        >
          {initial}
        </span>
        <span className="absolute right-4 top-4 grid h-8 w-8 place-items-center rounded-full bg-bg/80 text-ink backdrop-blur transition duration-300 ease-spring group-hover:bg-ink group-hover:text-bg">
          <ArrowUpRightIcon size={15} />
        </span>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="font-display text-2xl font-semibold leading-tight tracking-tight">
          {market.name}
        </h3>
        <p className="mt-1 text-xs text-ink-2">
          {market.city}
          {market.address ? ` · ${market.address}` : ""}
        </p>
        <p className="mt-3 line-clamp-2 min-h-[42px] text-sm leading-6 text-ink-2">
          {market.tagline || `A market in ${market.city}, mapped section by section.`}
        </p>

        <dl className="mt-5 grid grid-cols-3 gap-2 border-t border-ink-3 pt-4">
          <div>
            <dt className="text-2xs font-semibold uppercase tracking-label text-ink-2">
              Shops
            </dt>
            <dd className="stat-number mt-0.5 text-xl">{market.counts.shops}</dd>
          </div>
          <div>
            <dt className="text-2xs font-semibold uppercase tracking-label text-ink-2">
              Fresh
            </dt>
            <dd className="stat-number mt-0.5 text-xl">{market.counts.listings}</dd>
          </div>
          <div>
            <dt className="text-2xs font-semibold uppercase tracking-label text-ink-2">
              Sections
            </dt>
            <dd className="stat-number mt-0.5 text-xl">{market.counts.sections}</dd>
          </div>
        </dl>

        <div className="mt-5 flex items-center justify-between border-t border-ink-3 pt-2">
          <Link
            href={`/search?market=${market.slug}`}
            className="inline-flex min-h-tap items-center text-sm font-semibold transition-colors hover:text-ink-2"
          >
            Browse prices
          </Link>
          <Link
            href={`/atlas/${market.slug}`}
            className="inline-flex min-h-tap items-center gap-1.5 text-xs font-semibold text-ink-2 transition-colors hover:text-ink"
          >
            <CompassIcon size={15} />
            Atlas
          </Link>
        </div>
      </div>
    </article>
  );
}

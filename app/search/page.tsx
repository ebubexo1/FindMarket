import Link from "next/link";
import { ApiOffline } from "@/components/ApiOffline";
import { EmptyState } from "@/components/EmptyState";
import { FilterDetails } from "@/components/FilterDetails";
import { ListingCard } from "@/components/ListingCard";
import { SearchBar } from "@/components/SearchBar";
import { ClockIcon, GlobeIcon, SearchIcon, SlidersIcon, SparkleIcon, ArrowUpRightIcon } from "@/components/Icons";
import { apiGet } from "@/lib/api";
import { shortDate } from "@/lib/format";
import type { ListingDTO, MarketSummary, SearchMeta } from "@/lib/types";

export const dynamic = "force-dynamic";

export const metadata = { title: "Search" };

type SearchParams = Record<string, string | string[] | undefined>;

function one(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

const LIMIT = 24;

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const q = one(params.q);
  const market = one(params.market);
  const minPrice = one(params.minPrice);
  const maxPrice = one(params.maxPrice);
  const inStock = one(params.inStock);
  const sort = one(params.sort) || "recent";
  const offset = Math.max(0, Number.parseInt(one(params.offset) || "0", 10) || 0);

  const apiParams = new URLSearchParams();
  if (q) apiParams.set("q", q);
  if (market) apiParams.set("market", market);
  if (minPrice) apiParams.set("minPrice", minPrice);
  if (maxPrice) apiParams.set("maxPrice", maxPrice);
  if (inStock) apiParams.set("inStock", inStock);
  if (sort) apiParams.set("sort", sort);
  apiParams.set("limit", String(LIMIT));
  apiParams.set("offset", String(offset));

  const [marketsResponse, resultsResponse] = await Promise.all([
    apiGet<MarketSummary[]>("/api/markets"),
    apiGet<ListingDTO[]>(`/api/search?${apiParams.toString()}`),
  ]);

  if (!marketsResponse || !resultsResponse) {
    return (
      <div className="container-page py-16">
        <ApiOffline />
      </div>
    );
  }

  const markets = marketsResponse.data;
  const listings = resultsResponse.data;
  const meta = resultsResponse.meta as SearchMeta | undefined;
  const selectedMarket = markets.find((item) => item.slug === market);
  const total = meta?.total ?? listings.length;

  function pageHref(nextOffset: number): string {
    const next = new URLSearchParams(apiParams);
    next.delete("limit");
    next.set("offset", String(nextOffset));
    return `/search?${next.toString()}`;
  }

  function removeFilter(remove: string): string {
    const next = new URLSearchParams();
    if (q && remove !== "q") next.set("q", q);
    if (market && remove !== "market") next.set("market", market);
    if (minPrice && remove !== "minPrice") next.set("minPrice", minPrice);
    if (maxPrice && remove !== "maxPrice") next.set("maxPrice", maxPrice);
    if (inStock && remove !== "inStock") next.set("inStock", inStock);
    if (sort && sort !== "recent") next.set("sort", sort);
    return `/search${next.size ? `?${next.toString()}` : ""}`;
  }

  const hasFilters = Boolean(q || market || minPrice || maxPrice || inStock);
  const resetParams = new URLSearchParams();
  if (q) resetParams.set("q", q);
  const resetHref = `/search${resetParams.size ? `?${resetParams.toString()}` : ""}`;

  const chips = [
    q ? { key: "q", label: `“${q}”` } : null,
    selectedMarket ? { key: "market", label: selectedMarket.name } : null,
    minPrice ? { key: "minPrice", label: `Min ₦${minPrice}` } : null,
    maxPrice ? { key: "maxPrice", label: `Max ₦${maxPrice}` } : null,
    inStock
      ? { key: "inStock", label: inStock === "true" ? "In stock" : "Sold out" }
      : null,
  ].filter((chip): chip is { key: string; label: string } => chip !== null);

  return (
    <div className="container-page py-10 sm:py-12">
      <header className="border-b border-ink-3 pb-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="label">
              {selectedMarket ? selectedMarket.name : "All markets"} · Live listings
            </p>
            <h1 className="mt-2 max-w-3xl font-display text-[clamp(2.2rem,5vw,3.5rem)] font-semibold leading-[1.02] tracking-tighter text-balance">
              {q ? `Results for “${q}”` : "Search the market floor"}
            </h1>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-pill bg-surface px-3 py-1.5 text-xs font-semibold text-ink-2">
            <SearchIcon size={14} />
            {total} fresh listing{total === 1 ? "" : "s"}
            {meta?.cached ? " · cached" : ""}
          </span>
        </div>
        <div className="mt-6 max-w-3xl">
          <SearchBar initialQuery={q} market={market || undefined} />
        </div>
      </header>

      {meta?.interpretation?.corrected && (
        <div className="mt-6 flex flex-col gap-4 rounded-card border border-ink-3 bg-surface-2 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-surface text-ink">
              <SparkleIcon size={18} />
            </span>
            <div>
              <p className="text-sm font-semibold">
                {total > 0
                  ? `Showing results for “${meta.interpretation.corrected}”`
                  : `No market match for “${q}” yet`}
              </p>
              <p className="mt-0.5 text-xs leading-5 text-ink-2">
                {meta.interpretation.gloss}
                {meta.interpretation.alternatives.length > 0 && (
                  <>
                    {" "}
                    · Try also{" "}
                    {meta.interpretation.alternatives.map((alternative, index) => (
                      <span key={alternative.term}>
                        {index > 0 ? ", " : ""}
                        <Link
                          href={`/search?q=${encodeURIComponent(alternative.term)}`}
                          className="font-semibold text-ink underline-offset-2 hover:underline"
                        >
                          {alternative.term}
                        </Link>
                      </span>
                    ))}
                  </>
                )}
              </p>
            </div>
          </div>
          <Link
            href={`/search?q=${encodeURIComponent(meta.interpretation.corrected)}${
              market ? `&market=${encodeURIComponent(market)}` : ""
            }`}
            className="btn-secondary shrink-0"
          >
            Search “{meta.interpretation.corrected}”
          </Link>
        </div>
      )}

      <div className="mt-8 grid gap-6 min-[900px]:grid-cols-[280px_minmax(0,1fr)] min-[900px]:gap-10">
        <aside className="min-[900px]:sticky min-[900px]:top-24 min-[900px]:self-start">
          <FilterDetails>
            <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-5 py-4 text-sm font-semibold [&::-webkit-details-marker]:hidden min-[900px]:hidden">
              <span className="inline-flex items-center gap-2">
                <SlidersIcon size={17} />
                Filters
              </span>
              <span className="text-xs font-medium text-ink-2">
                {chips.length > 0 ? `${chips.length} active` : "None"}
              </span>
            </summary>

            <form action="/search" method="get">
              <div className="hidden items-center justify-between border-b border-ink-3 px-5 py-4 min-[900px]:flex">
                <p className="label">Filters</p>
                {hasFilters && (
                  <Link
                    href={resetHref}
                    className="text-xs font-semibold text-ink-2 underline-offset-4 hover:text-ink hover:underline"
                  >
                    Reset
                  </Link>
                )}
              </div>

              {q && <input type="hidden" name="q" value={q} />}

              <div className="grid gap-4 border-t border-ink-3 p-5 min-[900px]:border-t-0">
                <div>
                  <label htmlFor="market" className="label">
                    Market
                  </label>
                  <select
                    id="market"
                    name="market"
                    defaultValue={market}
                    className="input mt-1.5 bg-surface"
                  >
                    <option value="">All markets</option>
                    {markets.map((item) => (
                      <option key={item.id} value={item.slug}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label htmlFor="minPrice" className="label">
                      Min ₦
                    </label>
                    <input
                      id="minPrice"
                      name="minPrice"
                      type="number"
                      inputMode="numeric"
                      min={0}
                      step={500}
                      defaultValue={minPrice}
                      placeholder="0"
                      className="input mt-1.5 bg-surface"
                    />
                  </div>
                  <div>
                    <label htmlFor="maxPrice" className="label">
                      Max ₦
                    </label>
                    <input
                      id="maxPrice"
                      name="maxPrice"
                      type="number"
                      inputMode="numeric"
                      min={0}
                      step={500}
                      defaultValue={maxPrice}
                      placeholder="Any"
                      className="input mt-1.5 bg-surface"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="inStock" className="label">
                    Availability
                  </label>
                  <select
                    id="inStock"
                    name="inStock"
                    defaultValue={inStock}
                    className="input mt-1.5 bg-surface"
                  >
                    <option value="">Any</option>
                    <option value="true">In stock</option>
                    <option value="false">Sold out</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="sort" className="label">
                    Sort
                  </label>
                  <select
                    id="sort"
                    name="sort"
                    defaultValue={sort}
                    className="input mt-1.5 bg-surface"
                  >
                    <option value="recent">Recently confirmed</option>
                    <option value="price_asc">Price: low to high</option>
                    <option value="price_desc">Price: high to low</option>
                  </select>
                </div>
              </div>

              <div className="flex gap-2 border-t border-ink-3 p-5">
                <button type="submit" className="btn-primary flex-1">
                  Apply filters
                </button>
                {hasFilters && (
                  <Link href={resetHref} className="btn-secondary min-[900px]:hidden">
                    Reset
                  </Link>
                )}
              </div>
            </form>
          </FilterDetails>

          <div className="mt-3 rounded-card bg-surface p-4">
            <p className="inline-flex items-center gap-1.5 text-2xs font-semibold uppercase tracking-label text-ink-2">
              <ClockIcon size={14} />
              Freshness rule
            </p>
            <p className="mt-2 text-xs leading-5 text-ink-2">
              {meta
                ? `Only prices confirmed after ${shortDate(meta.freshnessCutoff)} are shown.`
                : "Only prices confirmed in the last 7 days are shown."}
            </p>
          </div>
        </aside>

        <section>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink-3 pb-3">
            <p className="text-xs text-ink-2">
              {meta
                ? listings.length === 0
                  ? "No results"
                  : `Showing ${offset + 1}–${offset + listings.length} of ${total}`
                : "No results"}
              {selectedMarket ? ` in ${selectedMarket.name}` : ""}
            </p>
            <p className="text-xs text-ink-2">
              {meta ? `Query ${meta.tookMs}ms` : "Freshness rule: 7 days"}
            </p>
          </div>

          {chips.length > 0 && (
            <ul className="mt-4 flex flex-wrap gap-2">
              {chips.map((chip) => (
                <li key={chip.key}>
                  <Link
                    href={removeFilter(chip.key)}
                    className="inline-flex min-h-8 items-center gap-1.5 rounded-pill bg-ink px-3 text-xs font-semibold text-bg transition hover:opacity-80"
                    aria-label={`Remove filter ${chip.label}`}
                  >
                    {chip.label}
                    <span aria-hidden="true" className="text-bg/60">
                      ×
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}

          {listings.length === 0 ? (
            <div className="mt-6">
              <EmptyState
                eyebrow="No matches"
                title="Nothing fresh matched that search."
                body={
                  meta?.interpretation?.corrected
                    ? `No merchant has confirmed “${meta.interpretation.corrected}” in the last seven days. Check the web context below, or try a different word.`
                    : "Try a shorter word, widen the price range, or remove the market filter. Listings older than seven days are hidden until a merchant confirms them."
                }
                actionHref="/search"
                actionLabel="Clear search"
              />

              {meta?.web && (
                <div className="mt-4 rounded-panel border border-ink-3 bg-surface-2 p-5">
                  <p className="label inline-flex items-center gap-2">
                    <GlobeIcon size={15} />
                    From the web · {meta.web.source}
                  </p>
                  <h2 className="mt-2 font-display text-xl font-semibold tracking-tight">
                    {meta.web.title}
                  </h2>
                  <p className="mt-2 text-sm leading-6 text-ink-2">
                    {meta.web.extract}
                  </p>
                  <a
                    href={meta.web.url}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-secondary mt-4 gap-1.5"
                  >
                    Read on Wikipedia
                    <ArrowUpRightIcon size={15} />
                  </a>
                </div>
              )}

              {q && (
                <p className="mt-4 text-center text-xs leading-5 text-ink-2">
                  Still not sure?{" "}
                  <a
                    href={`https://duckduckgo.com/?q=${encodeURIComponent(q)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="font-semibold text-ink underline underline-offset-2"
                  >
                    Check the web for “{q}”
                  </a>
                </p>
              )}
            </div>
          ) : (
            <>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {listings.map((listing) => (
                  <ListingCard key={listing.id} listing={listing} />
                ))}
              </div>

              {(offset > 0 || offset + listings.length < total) && (
                <nav
                  aria-label="Search result pages"
                  className="mt-8 flex items-center justify-between border-t border-ink-3 pt-5"
                >
                  {offset > 0 ? (
                    <Link
                      href={pageHref(Math.max(0, offset - LIMIT))}
                      className="btn-secondary"
                    >
                      ← Previous
                    </Link>
                  ) : (
                    <span />
                  )}
                  <p className="text-xs text-ink-2">
                    Page {Math.floor(offset / LIMIT) + 1} of{" "}
                    {Math.max(1, Math.ceil(total / LIMIT))}
                  </p>
                  {offset + listings.length < total ? (
                    <Link href={pageHref(offset + LIMIT)} className="btn-secondary">
                      Next →
                    </Link>
                  ) : (
                    <span />
                  )}
                </nav>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}

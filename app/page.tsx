import Link from "next/link";
import { ApiOffline } from "@/components/ApiOffline";
import { EmptyState } from "@/components/EmptyState";
import { ListingCard } from "@/components/ListingCard";
import { MarketCard } from "@/components/MarketCard";
import { SearchBar } from "@/components/SearchBar";
import { SectionHeading } from "@/components/SectionHeading";
import {
  ArrowRightIcon,
  ArrowUpRightIcon,
  CompassIcon,
  MapPinIcon,
  StarIcon,
} from "@/components/Icons";
import { apiGet } from "@/lib/api";
import type { ListingDTO, MarketSummary } from "@/lib/types";

export const dynamic = "force-dynamic";

const steps = [
  {
    number: "01",
    title: "Search the market",
    body: "Type a product or a shop. Results only include prices a merchant confirmed in the last seven days.",
  },
  {
    number: "02",
    title: "Check the shop",
    body: "See the storefront photo, section, phone number and live stock before you spend money on transport.",
  },
  {
    number: "03",
    title: "Follow the Atlas",
    body: "Open the route and walk it step by step, from the gate to the exact stall.",
  },
];

const quickLinks = [
  { href: "/search", label: "Browse all prices" },
  { href: "/atlas", label: "Atlas routes" },
  { href: "/merchant/register", label: "List your shop" },
];

export default async function HomePage() {
  const [marketsResponse, featuredResponse] = await Promise.all([
    apiGet<MarketSummary[]>("/api/markets"),
    apiGet<ListingDTO[]>("/api/search?limit=9"),
  ]);

  const markets = marketsResponse?.data;
  const featured = featuredResponse?.data ?? [];

  if (!markets) {
    return (
      <div className="container-page py-16">
        <ApiOffline />
      </div>
    );
  }

  const totals = markets.reduce(
    (sum, market) => ({
      shops: sum.shops + market.counts.shops,
      listings: sum.listings + market.counts.listings,
      sections: sum.sections + market.counts.sections,
    }),
    { shops: 0, listings: 0, sections: 0 },
  );

  return (
    <>
      <section className="relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-grid-lines bg-grid opacity-30 [mask-image:radial-gradient(ellipse_at_top,black,transparent_72%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-56 right-[-10%] -z-10 h-[520px] w-[520px] rounded-full bg-accent/[0.06] blur-3xl"
        />

        <div className="container-page relative pb-14 pt-14 sm:pb-20 sm:pt-20">
          <div className="grid gap-12 min-[900px]:grid-cols-[minmax(0,1fr)_320px] min-[900px]:items-center min-[900px]:gap-10">
            <div className="animate-rise-in">
              <span className="inline-flex items-center gap-2 rounded-pill border border-ink-3 bg-surface-2/80 px-3 py-1.5 text-xs font-semibold text-ink-2">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-breathe rounded-full bg-fresh/50" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-fresh" />
                </span>
                Live · Lagos market index
              </span>

              <h1 className="mt-6 max-w-3xl font-display text-[clamp(2.8rem,6.6vw,5.4rem)] font-semibold leading-[0.94] tracking-tighter text-balance">
                Know the price
                <br className="hidden sm:block" /> before you enter the market.
              </h1>

              <p className="mt-6 max-w-xl text-lg leading-8 text-ink-2 text-pretty">
                FindMarket makes physical markets searchable. Every price is entered and
                confirmed by the merchant who sells it.
                {markets.length > 0
                  ? ` Browse ${totals.shops} shop${totals.shops === 1 ? "" : "s"} across ${
                      markets.length
                    } market${markets.length === 1 ? "" : "s"}, see what was confirmed this week, and follow an Atlas route to the exact stall.`
                  : " The database is empty by design — create a shop to add the first market."}
              </p>

              <div className="mt-8 max-w-2xl">
                <SearchBar />
              </div>

              <div className="mt-5 flex flex-wrap gap-2">
                {quickLinks.map((link) => (
                  <Link key={link.href} href={link.href} className="chip">
                    {link.label}
                    <ArrowRightIcon size={13} />
                  </Link>
                ))}
              </div>
            </div>

            <aside className="animate-fade-in lg:pt-2">
              <div className="relative overflow-hidden rounded-panel border border-ink-3 bg-surface-2 p-6 shadow-card">
                <div
                  aria-hidden="true"
                  className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-ink/25 to-transparent"
                />
                <div className="flex items-center justify-between">
                  <p className="label">Live index</p>
                  <span className="inline-flex items-center gap-1.5 text-2xs font-semibold text-fresh">
                    <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-fresh" />
                    Open
                  </span>
                </div>

                <dl className="mt-6 grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-4 min-[900px]:grid-cols-2">
                  {[
                    { label: "Markets", value: markets.length },
                    { label: "Shops", value: totals.shops },
                    { label: "Fresh prices", value: totals.listings },
                    { label: "Sections", value: totals.sections },
                  ].map((row) => (
                    <div key={row.label}>
                      <dt className="text-2xs font-semibold uppercase tracking-label text-ink-2">
                        {row.label}
                      </dt>
                      <dd className="stat-number mt-1 text-4xl leading-none">{row.value}</dd>
                    </div>
                  ))}
                </dl>

                <div className="mt-6 flex items-start gap-3 rounded-2xl bg-surface p-3.5">
                  <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-bg text-fresh">
                    <StarIcon size={15} />
                  </span>
                  <p className="text-xs leading-5 text-ink-2">
                    Prices expire after seven days unless a merchant confirms them again.
                  </p>
                </div>
              </div>

              <p className="mt-3 px-2 text-center text-xs text-ink-2">
                No demo data. Every row comes from a real registration.
              </p>
            </aside>
          </div>
        </div>
      </section>

      <div className="border-y border-ink-3 bg-surface/60">
        <div className="container-page flex items-center gap-4 overflow-x-auto py-3 no-scrollbar">
          <span className="label shrink-0">Markets</span>
          <div className="flex items-center gap-2">
            {markets.length > 0 ? (
              markets.map((market) => (
                <Link
                  key={market.id}
                  href={`/search?market=${market.slug}`}
                  className="inline-flex min-h-8 shrink-0 items-center gap-1.5 rounded-pill bg-bg px-3 text-xs font-semibold text-ink transition hover:bg-ink hover:text-bg"
                >
                  {market.name}
                  <span className="text-ink-2">
                    {market.counts.listings}
                  </span>
                </Link>
              ))
            ) : (
              <span className="text-xs text-ink-2">
                No markets yet — register the first shop.
              </span>
            )}
          </div>
          <span className="ml-auto hidden shrink-0 items-center gap-1.5 text-xs text-ink-2 sm:flex">
            <MapPinIcon size={14} />
            Lagos · 7-day freshness
          </span>
        </div>
      </div>

      <section id="markets" className="container-page py-14 sm:py-16">
        <SectionHeading
          label="Pick a market"
          title="Start with where you are going."
          description="Every market is organised by sections, so you can browse the aisle before you walk it."
          actionHref="/search"
          actionLabel="Search all listings"
        />

        {markets.length === 0 ? (
          <div className="mt-8">
            <EmptyState
              eyebrow="Database empty"
              title="No markets yet"
              body="Register a real shop and its market and section are created with it. Nothing is pre-filled."
              actionHref="/merchant/register"
              actionLabel="Create your shop"
            />
          </div>
        ) : (
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {markets.map((market, index) => (
              <MarketCard key={market.id} market={market} index={index} />
            ))}
          </div>
        )}
      </section>

      <section className="border-y border-ink-3 bg-surface">
        <div className="container-page py-14 sm:py-16">
          <SectionHeading
            label="Fresh this week"
            title="Prices merchants confirmed."
            description="No stale prices. Listings older than seven days drop out of search automatically."
            actionHref="/search?sort=recent"
            actionLabel="See all fresh listings"
            onSurface
          />

          {featured.length === 0 ? (
            <div className="mt-8">
              <EmptyState
                eyebrow="No fresh listings"
                title="Nothing confirmed this week"
                body="No prices have been confirmed yet. If you run a shop, add your first listing — it appears here immediately."
                actionHref="/merchant"
                actionLabel="Open merchant workspace"
              />
            </div>
          ) : (
            <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {featured.map((listing) => (
                <ListingCard key={listing.id} listing={listing} />
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="relative overflow-hidden bg-invert text-on-invert">
        <p
          aria-hidden="true"
          className="pointer-events-none absolute -right-6 top-1/2 hidden -translate-y-1/2 select-none font-display text-[clamp(8rem,22vw,18rem)] font-semibold leading-none tracking-tighter text-on-invert/[0.06] sm:block"
        >
          ATLAS
        </p>

        <div className="container-page relative grid items-center gap-10 py-16 min-[900px]:grid-cols-2">
          <div>
            <p className="text-2xs font-semibold uppercase tracking-label text-on-invert/65">
              Atlas · In-market navigation
            </p>
            <h2 className="mt-3 font-display text-[clamp(2rem,4.2vw,3.25rem)] font-semibold leading-[1.02] tracking-tighter text-balance">
              Follow the route,
              <br />
              not the crowd.
            </h2>
            <p className="mt-4 max-w-lg text-sm leading-6 text-on-invert/65">
              Atlas turns a market into a sequence of visual steps. Enter at the right
              gate, turn at the right row and arrive at the shop without asking five
              people for directions.
            </p>
            <Link
              href="/atlas"
              className="mt-7 inline-flex min-h-tap items-center justify-center gap-2 rounded-pill bg-on-invert px-5 text-sm font-semibold text-invert transition duration-200 ease-spring hover:opacity-85"
            >
              Open Atlas
              <ArrowRightIcon size={16} />
            </Link>
          </div>

          <div className="rounded-panel border border-on-invert/15 p-6">
            <div className="flex items-center justify-between text-2xs font-semibold uppercase tracking-label text-on-invert/60">
              <span>Gate</span>
              <span>Stall</span>
            </div>

            <div className="relative mt-8 flex items-center justify-between">
              <div
                aria-hidden="true"
                className="absolute left-4 right-4 top-1/2 h-px bg-on-invert/20"
              />
              {["01", "02", "03", "04", "05"].map((step, index) => (
                <span
                  key={step}
                  className={`relative grid h-9 w-9 place-items-center rounded-full border text-2xs font-semibold tabular-nums transition-colors ${
                    index === 4
                      ? "border-on-invert bg-on-invert text-invert"
                      : "border-on-invert/25 bg-invert text-on-invert/65"
                  }`}
                >
                  {step}
                </span>
              ))}
            </div>

            <p className="mt-8 text-xs leading-5 text-on-invert/60">
              Illustrative route structure. Real Atlas steps come from operator-uploaded
              market media.
            </p>
          </div>
        </div>
      </section>

      <section className="container-page py-14 sm:py-16">
        <SectionHeading label="How it works" title="Three steps. No guesswork." />

        <ol className="mt-8 grid gap-3 sm:grid-cols-3">
          {steps.map((step) => (
            <li
              key={step.number}
              className="group rounded-panel border border-ink-3 bg-surface-2 p-6 transition duration-300 ease-spring hover:-translate-y-1 hover:border-ink/25 hover:shadow-lift"
            >
              <span className="inline-grid h-9 w-9 place-items-center rounded-full bg-surface font-display text-xs font-semibold tabular-nums text-ink-2 transition-colors group-hover:bg-ink group-hover:text-bg">
                {step.number}
              </span>
              <h3 className="mt-5 font-display text-lg font-semibold tracking-tight">
                {step.title}
              </h3>
              <p className="mt-2 text-sm leading-6 text-ink-2">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="container-page pb-8">
        <div className="relative overflow-hidden rounded-panel border border-ink-3 bg-gradient-to-br from-surface to-surface-2 p-6 sm:p-10">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full border border-ink-3"
          />
          <div className="relative flex flex-col gap-7 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="label">For merchants</p>
              <h2 className="mt-2 max-w-xl font-display text-[clamp(1.6rem,3.2vw,2.5rem)] font-semibold leading-[1.05] tracking-tighter text-balance">
                Run a shop? Keep your price honest.
              </h2>
              <p className="mt-2.5 max-w-xl text-sm leading-6 text-ink-2">
                Log in, update a price and confirm stock in three taps. Fresh listings
                stay visible; stale ones disappear.
              </p>
            </div>
            <Link href="/merchant" className="btn-primary w-fit shrink-0">
              Open merchant workspace
              <ArrowUpRightIcon size={16} />
            </Link>
          </div>
        </div>
      </section>

      <div className="container-page pb-4">
        <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3 border-t border-ink-3 pt-8 text-xs text-ink-2">
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-fresh" />
            Merchant-confirmed prices
          </span>
          <span className="inline-flex items-center gap-1.5">
            <CompassIcon size={14} />
            Atlas routes to the stall
          </span>
          <span className="inline-flex items-center gap-1.5">
            <MapPinIcon size={14} />
            Storefront photo and GPS pin
          </span>
        </div>
      </div>
    </>
  );
}

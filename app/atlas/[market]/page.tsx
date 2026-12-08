import Link from "next/link";
import { notFound } from "next/navigation";
import { AtlasViewer } from "@/components/AtlasViewer";
import { CompassIcon } from "@/components/Icons";
import { apiGet } from "@/lib/api";
import type { AtlasPayload, MarketSummary } from "@/lib/types";

export const dynamic = "force-dynamic";

export const metadata = { title: "Atlas" };

export default async function AtlasMarketPage({
  params,
}: {
  params: Promise<{ market: string }>;
}) {
  const { market } = await params;

  const [atlasResponse, marketsResponse] = await Promise.all([
    apiGet<AtlasPayload>(`/api/atlas/routes/${encodeURIComponent(market)}`),
    apiGet<MarketSummary[]>("/api/markets"),
  ]);

  if (!atlasResponse) notFound();

  const atlas = atlasResponse.data;
  const markets = marketsResponse?.data ?? [];
  const totalSteps = atlas.routes.reduce((sum, route) => sum + route.nodes.length, 0);

  return (
    <div className="container-page py-8 sm:py-10">
      <nav
        className="flex flex-wrap items-center gap-1.5 text-xs text-ink-2"
        aria-label="Breadcrumb"
      >
        <Link href="/" className="transition hover:text-ink">
          Markets
        </Link>
        <span aria-hidden="true">/</span>
        <span className="text-ink">Atlas</span>
      </nav>

      <header className="mt-5 border-b border-ink-3 pb-6">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="label">Atlas · {atlas.market.city}</p>
            <h1 className="mt-2 font-display text-[clamp(2.2rem,5vw,3.5rem)] font-semibold leading-[1.01] tracking-tighter text-balance">
              {atlas.market.name}
            </h1>
            <p className="mt-3 max-w-2xl text-base leading-7 text-ink-2 text-pretty">
              Follow a visual route from the gate to the stall. Tap a step, use the
              progress strip, or jump with Previous and Next.
            </p>
          </div>

          <Link
            href={`/search?market=${atlas.market.slug}`}
            className="btn-secondary shrink-0"
          >
            <CompassIcon size={16} />
            Prices in this market
          </Link>
        </div>

        <div className="-mx-5 mt-6 overflow-x-auto px-5 pb-1 no-scrollbar sm:mx-0 sm:px-0">
          <div className="flex w-max items-center gap-2 sm:w-auto sm:flex-wrap">
            {markets.map((item) => (
              <Link
                key={item.id}
                href={`/atlas/${item.slug}`}
                aria-current={item.slug === atlas.market.slug ? "page" : undefined}
                className={`inline-flex min-h-tap items-center rounded-pill px-4 text-sm font-semibold transition duration-200 ease-spring ${
                  item.slug === atlas.market.slug
                    ? "bg-ink text-bg"
                    : "bg-surface text-ink-2 hover:text-ink"
                }`}
              >
                {item.name}
              </Link>
            ))}
          </div>
        </div>
      </header>

      <div className="mt-6">
        <AtlasViewer routes={atlas.routes} marketName={atlas.market.name} />
      </div>

      <section className="mt-10 grid gap-px overflow-hidden rounded-panel border border-ink-3 bg-ink-3 sm:grid-cols-3">
        <div className="bg-surface-2 p-5">
          <p className="label">Routes</p>
          <p className="stat-number mt-1 text-3xl">{atlas.routes.length}</p>
        </div>
        <div className="bg-surface-2 p-5">
          <p className="label">Media steps</p>
          <p className="stat-number mt-1 text-3xl">{totalSteps}</p>
        </div>
        <div className="bg-surface-2 p-5">
          <p className="label">Navigation rule</p>
          <p className="mt-1 text-sm leading-6 text-ink-2">
            Routes are static media, not live GPS. Use the captions and landmarks, then
            confirm with the shop.
          </p>
        </div>
      </section>
    </div>
  );
}

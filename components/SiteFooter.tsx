import Link from "next/link";
import { ArrowUpRightIcon } from "@/components/Icons";

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-ink-3 bg-surface pb-[76px] sm:pb-0">
      <div className="container-page">
        <div className="flex flex-col gap-8 py-12 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="label">FindMarket</p>
            <p className="mt-3 max-w-md font-display text-[clamp(1.75rem,3.5vw,2.5rem)] font-semibold leading-[1.08] tracking-tighter text-balance">
              Know the price. Find the stall.
            </p>
            <p className="mt-3 max-w-md text-sm leading-6 text-ink-2">
              Market information, made navigable. Prices are confirmed by the
              merchants who sell at them.
            </p>
          </div>
          <Link
            href="/merchant/register"
            className="btn-primary w-fit shrink-0"
          >
            List your shop
            <ArrowUpRightIcon size={16} />
          </Link>
        </div>

        <div className="grid gap-10 border-t border-ink-3 py-10 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="text-sm font-semibold tracking-tight">FindMarket</p>
            <p className="mt-3 max-w-xs text-sm leading-6 text-ink-2">
              A searchable index of real shops, real prices and the route to the
              exact stall.
            </p>
          </div>

          <nav aria-label="Footer" className="text-sm">
            <p className="label">Explore</p>
            <ul className="mt-3 space-y-2.5">
              <li>
                <Link className="text-ink-2 transition hover:text-ink" href="/search">
                  Search listings
                </Link>
              </li>
              <li>
                <Link className="text-ink-2 transition hover:text-ink" href="/atlas">
                  Atlas routes
                </Link>
              </li>
              <li>
                <Link className="text-ink-2 transition hover:text-ink" href="/merchant">
                  Merchant workspace
                </Link>
              </li>
            </ul>
          </nav>

          <div className="text-sm">
            <p className="label">The freshness rule</p>
            <p className="mt-3 leading-6 text-ink-2">
              A price older than seven days without a merchant confirmation is
              hidden from search automatically.
            </p>
          </div>

          <div className="text-sm">
            <p className="label">Coverage</p>
            <p className="mt-3 leading-6 text-ink-2">
              Lagos, Nigeria
              <br />
              Markets and shops are added by verified merchants. No demo rows ship
              with this build.
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-2 border-t border-ink-3 py-5 text-xs text-ink-2 sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 FindMarket. Built for the market floor.</p>
          <p>Prices in naira · Kobo-precise storage</p>
        </div>
      </div>
    </footer>
  );
}

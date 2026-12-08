"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowUpRightIcon,
  CompassIcon,
  SearchIcon,
  StoreIcon,
} from "@/components/Icons";

const links = [
  { href: "/search", label: "Search", Icon: SearchIcon },
  { href: "/atlas", label: "Atlas", Icon: CompassIcon },
  { href: "/merchant", label: "Merchant", Icon: StoreIcon },
];

function isActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SiteHeader() {
  const pathname = usePathname();

  return (
    <>
      <header className="sticky top-0 z-40">
        <div className="glass border-x-0 border-t-0">
          <div className="container-page flex h-16 items-center justify-between gap-4">
            <Link
              href="/"
              className="group flex items-center gap-2.5"
            >
              <span className="grid h-9 w-9 place-items-center rounded-[11px] bg-ink font-display text-[15px] font-bold leading-none text-bg transition-transform duration-300 ease-spring group-hover:-rotate-6">
                F
              </span>
              <span className="flex flex-col leading-none">
                <span className="font-display text-[17px] font-semibold tracking-tight">
                  FindMarket
                </span>
                <span className="mt-1 hidden text-[11px] font-medium tracking-[0.02em] text-ink-2 sm:block">
                  Market index · Lagos
                </span>
              </span>
            </Link>

            <nav
              aria-label="Primary"
              className="hidden items-center gap-1 rounded-pill bg-surface/80 p-1 sm:flex"
            >
              {links.map((link) => {
                const active = isActive(pathname, link.href);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    className={`flex min-h-9 items-center rounded-pill px-4 text-[13px] font-semibold transition duration-200 ease-spring ${
                      active
                        ? "bg-bg text-ink shadow-card"
                        : "text-ink-2 hover:text-ink"
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </nav>

            <div className="flex items-center gap-2">
              <Link
                href="/merchant/register"
                className="btn-primary hidden h-10 min-h-10 gap-1.5 px-4 text-xs sm:inline-flex"
              >
                List your shop
                <ArrowUpRightIcon size={15} />
              </Link>
              <Link
                href="/search"
                aria-label="Search listings"
                className="grid h-10 w-10 place-items-center rounded-pill bg-surface text-ink transition hover:bg-ink-3 sm:hidden"
              >
                <SearchIcon size={19} />
              </Link>
            </div>
          </div>
        </div>
      </header>

      <nav
        aria-label="Primary mobile"
        className="glass fixed inset-x-0 bottom-0 z-50 border-x-0 border-b-0 pb-[env(safe-area-inset-bottom)] sm:hidden"
      >
        <div className="grid grid-cols-3">
          {links.map((link) => {
            const active = isActive(pathname, link.href);
            const Icon = link.Icon;
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-[58px] flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors ${
                  active ? "text-ink" : "text-ink-2"
                }`}
              >
                <Icon size={22} />
                {link.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}

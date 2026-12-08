import Link from "next/link";

export default function NotFound() {
  return (
    <div className="container-page py-20">
      <p className="label">404 · Not found</p>
      <h1 className="mt-3 font-display text-[clamp(2.6rem,6vw,4.5rem)] font-semibold leading-[0.98] tracking-tighter text-balance">
        That stall isn’t here.
      </h1>
      <p className="mt-4 max-w-lg text-base leading-7 text-ink-2 text-pretty">
        The shop, market or route you asked for does not exist. Search fresh prices
        or pick a market to start again.
      </p>
      <div className="mt-6 flex flex-wrap gap-2">
        <Link href="/" className="btn-primary">
          Back home
        </Link>
        <Link href="/search" className="btn-secondary">
          Search listings
        </Link>
      </div>
    </div>
  );
}

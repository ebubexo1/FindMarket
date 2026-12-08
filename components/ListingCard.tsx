import Link from "next/link";
import type { ListingDTO } from "@/lib/types";
import { formatNaira, timeAgo } from "@/lib/format";
import { ArrowUpRightIcon } from "@/components/Icons";
import { FreshnessRing } from "@/components/FreshnessRing";

export function ListingCard({ listing }: { listing: ListingDTO }) {
  return (
    <Link
      href={`/shop/${listing.shopId}#listing-${listing.id}`}
      className="group relative flex gap-3.5 rounded-card border border-ink-3 bg-surface-2 p-3 transition duration-300 ease-spring hover:-translate-y-0.5 hover:border-ink/25 hover:shadow-lift sm:gap-4 sm:p-4"
    >
      <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-[14px] border border-ink-3 bg-surface sm:h-24 sm:w-24">
        <img
          src={listing.imageUrl || "/placeholder.svg"}
          alt=""
          width={96}
          height={96}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-700 ease-spring group-hover:scale-[1.05]"
        />
        <span
          aria-hidden="true"
          className={`absolute bottom-1.5 right-1.5 h-2 w-2 rounded-full ring-2 ring-bg ${
            listing.inStock ? "bg-fresh" : "bg-ink-2"
          }`}
        />
        <span className="sr-only">
          {listing.inStock ? "In stock" : "Sold out"}
        </span>
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-2">
          <h3 className="line-clamp-2 text-sm font-semibold leading-5 tracking-tight sm:text-[15px] sm:leading-6">
            {listing.title}
          </h3>
          <span
            aria-hidden="true"
            className="mt-0.5 hidden h-7 w-7 shrink-0 place-items-center rounded-full bg-surface text-ink-2 transition duration-300 ease-spring group-hover:bg-ink group-hover:text-bg sm:grid"
          >
            <ArrowUpRightIcon size={14} />
          </span>
        </div>

        <p className="mt-0.5 truncate text-xs text-ink-2">
          {listing.shopName} · {listing.sectionName}
        </p>

        <div className="mt-auto flex flex-wrap items-end justify-between gap-x-2 gap-y-1 pt-2">
          <p className="font-display text-xl font-semibold tracking-tighter sm:text-[22px]">
            {formatNaira(listing.priceKobo)}
          </p>
          <span className="flex items-center gap-1.5 text-2xs text-ink-2">
            <FreshnessRing updatedAt={listing.updatedAt} size={17} />
            <span className="whitespace-nowrap">Confirmed {timeAgo(listing.updatedAt)}</span>
          </span>
        </div>
      </div>
    </Link>
  );
}

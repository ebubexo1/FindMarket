import Link from "next/link";
import { notFound } from "next/navigation";
import { ContactLink } from "@/components/ContactLink";
import { EmptyState } from "@/components/EmptyState";
import { ListingCard } from "@/components/ListingCard";
import { VisitButton } from "@/components/VisitButton";
import {
  ArrowUpRightIcon,
  ClockIcon,
  CompassIcon,
  MapPinIcon,
  NavigationIcon,
  PhoneIcon,
  StarIcon,
  WhatsAppIcon,
} from "@/components/Icons";
import { apiGet } from "@/lib/api";
import { shortDate } from "@/lib/format";
import type { ShopDTO } from "@/lib/types";

export const dynamic = "force-dynamic";

export const metadata = { title: "Shop" };

function Stars({ rating, size = 15 }: { rating: number; size?: number }) {
  const rounded = Math.round(rating);
  return (
    <span
      className="inline-flex items-center gap-0.5"
      role="img"
      aria-label={`${rating.toFixed(1)} out of 5 stars`}
    >
      {Array.from({ length: 5 }, (_, index) => (
        <StarIcon
          key={index}
          size={size}
          className={index < rounded ? "text-ink" : "text-ink-3"}
        />
      ))}
    </span>
  );
}

function mapEmbedUrl(latitude: number, longitude: number): string {
  const d = 0.0025;
  const bbox = [
    longitude - d,
    latitude - d * 0.75,
    longitude + d,
    latitude + d * 0.75,
  ]
    .map((value) => value.toFixed(6))
    .join("%2C");
  return `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${latitude.toFixed(
    6,
  )}%2C${longitude.toFixed(6)}`;
}

function directionsUrl(latitude: number, longitude: number): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`;
}

function osmUrl(latitude: number, longitude: number): string {
  return `https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=19/${latitude}/${longitude}`;
}

export default async function ShopPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const response = await apiGet<ShopDTO>(`/api/shops/${encodeURIComponent(id)}`);

  if (!response) notFound();
  const shop = response.data;

  const whatsapp = shop.phone
    ? `https://wa.me/${shop.phone.replace(/\D/g, "").replace(/^0/, "234")}`
    : null;
  const latitude = shop.latitude;
  const longitude = shop.longitude;
  const pinned = latitude !== null && longitude !== null;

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
        <Link
          href={`/search?market=${shop.market.slug}`}
          className="transition hover:text-ink"
        >
          {shop.market.name}
        </Link>
        <span aria-hidden="true">/</span>
        <span className="text-ink">{shop.section.name}</span>
      </nav>

      <header className="mt-5 grid gap-6 min-[900px]:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] min-[900px]:items-start min-[900px]:gap-10">
        <figure className="relative overflow-hidden rounded-panel border border-ink-3 bg-surface">
          <img
            src={shop.photoUrl ?? "/placeholder.svg"}
            alt={`Storefront of ${shop.name}`}
            width={1600}
            height={1200}
            className="aspect-[4/3] w-full object-cover"
            decoding="async"
          />
          <figcaption className="absolute inset-x-3 bottom-3 flex flex-wrap items-center justify-between gap-2">
            <span className="rounded-pill bg-bg/85 px-3 py-1.5 text-xs font-semibold text-ink backdrop-blur">
              {shop.photoUrl ? "Storefront photo" : "No storefront photo on file"}
            </span>
            {shop.photoUrl && (
              <a
                href={shop.photoUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-pill bg-bg/85 px-3 py-1.5 text-xs font-semibold text-ink backdrop-blur transition hover:bg-bg"
              >
                Full size
                <ArrowUpRightIcon size={13} />
              </a>
            )}
          </figcaption>
        </figure>

        <div>
          <p className="label">
            {shop.market.name} · {shop.section.name}
          </p>
          <h1 className="mt-2 font-display text-[clamp(2.2rem,4.8vw,3.6rem)] font-semibold leading-[1.01] tracking-tighter text-balance">
            {shop.name}
          </h1>
          <p className="mt-3 max-w-2xl text-base leading-7 text-ink-2 text-pretty">
            {shop.description}
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-ink-2">
            <span className="inline-flex items-center gap-1.5">
              <Stars rating={shop.rating} size={14} />
              <span className="font-semibold text-ink">{shop.rating.toFixed(1)}</span>
              <span>
                ({shop.reviewCount} review{shop.reviewCount === 1 ? "" : "s"})
              </span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ClockIcon size={14} />
              {shop.openHours}
            </span>
            <span>{shop.contactCount} contact intents</span>
          </div>

          {shop.tags.length > 0 && (
            <ul className="mt-4 flex flex-wrap gap-1.5">
              {shop.tags.map((tag) => (
                <li
                  key={tag}
                  className="rounded-pill bg-surface px-2.5 py-1 text-xs text-ink-2"
                >
                  {tag}
                </li>
              ))}
            </ul>
          )}

          <div className="mt-6 flex flex-wrap items-start gap-2">
            {shop.phone ? (
              <ContactLink
                shopId={shop.id}
                channel="call"
                href={`tel:${shop.phone}`}
                className="btn-primary"
              >
                <PhoneIcon size={16} />
                Call {shop.phone}
              </ContactLink>
            ) : null}
            {whatsapp && (
              <ContactLink
                shopId={shop.id}
                channel="whatsapp"
                href={whatsapp}
                external
                className="btn-secondary"
              >
                <WhatsAppIcon size={16} />
                WhatsApp
              </ContactLink>
            )}
            <VisitButton shopId={shop.id} initialCount={shop.contactCount} />
          </div>

          <p className="mt-3 max-w-md text-xs leading-5 text-ink-2">
            Contact intents are logged so merchants can see real demand. Prices shown
            are valid while the listing stays fresh.
          </p>
        </div>
      </header>

      <dl className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-panel border border-ink-3 bg-ink-3 sm:grid-cols-4">
        <div className="bg-surface-2 p-4">
          <dt className="text-2xs font-semibold uppercase tracking-label text-ink-2">
            Section
          </dt>
          <dd className="mt-1 truncate text-sm font-semibold">{shop.section.name}</dd>
        </div>
        <div className="bg-surface-2 p-4">
          <dt className="text-2xs font-semibold uppercase tracking-label text-ink-2">
            Market
          </dt>
          <dd className="mt-1 truncate text-sm font-semibold">{shop.market.name}</dd>
        </div>
        <div className="bg-surface-2 p-4">
          <dt className="text-2xs font-semibold uppercase tracking-label text-ink-2">
            Open
          </dt>
          <dd className="mt-1 truncate text-sm font-semibold">{shop.openHours}</dd>
        </div>
        <div className="bg-surface-2 p-4">
          <dt className="text-2xs font-semibold uppercase tracking-label text-ink-2">
            Fresh until
          </dt>
          <dd className="mt-1 truncate text-sm font-semibold">
            {shop.listings.length > 0 ? shortDate(shop.freshUntil) : "No fresh prices"}
          </dd>
        </div>
      </dl>

      <section className="mt-12">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-ink-3 pb-4">
          <div>
            <p className="label">Confirm the stall</p>
            <h2 className="mt-1 font-display text-[clamp(1.7rem,3.4vw,2.4rem)] font-semibold leading-[1.05] tracking-tighter text-balance">
              See the shop before you walk.
            </h2>
          </div>
          <p className="text-xs text-ink-2">
            {shop.market.name} · {shop.section.name}
          </p>
        </div>

        <div className="mt-5 grid gap-4 min-[900px]:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
          <div className="relative overflow-hidden rounded-panel border border-ink-3 bg-surface">
            {pinned ? (
              <iframe
                title={`Map showing the location of ${shop.name}`}
                src={mapEmbedUrl(latitude, longitude)}
                className="h-[320px] w-full border-0 bg-surface sm:h-[400px]"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            ) : (
              <div className="grid h-[320px] place-items-center p-6 text-center sm:h-[400px]">
                <div>
                  <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-bg text-ink-2">
                    <MapPinIcon size={22} />
                  </span>
                  <p className="mt-3 text-sm font-semibold">No stall pin yet</p>
                  <p className="mt-1 max-w-xs text-xs leading-5 text-ink-2">
                    The merchant has not placed the shop on the map. Call before you
                    travel.
                  </p>
                </div>
              </div>
            )}
            {pinned && (
              <span className="absolute left-3 top-3 rounded-pill bg-bg/85 px-3 py-1.5 text-2xs font-semibold text-ink backdrop-blur">
                OpenStreetMap
              </span>
            )}
          </div>

          <div className="flex flex-col justify-between rounded-panel border border-ink-3 bg-surface-2 p-5">
            <div>
              <span className="grid h-10 w-10 place-items-center rounded-full bg-surface text-ink">
                <CompassIcon size={19} />
              </span>
              <p className="mt-4 label">Live navigation</p>
              <p className="mt-1.5 text-sm leading-6 text-ink-2">
                {pinned
                  ? "Walk to the exact stall with live distance, a direction arrow and a spoken arrival alert — all inside FindMarket."
                  : "The merchant has not pinned this stall, so there is no route to follow. Call before you travel."}
              </p>
            </div>

            <div className="mt-5">
              {pinned ? (
                <>
                  <Link href={`/navigate/${shop.slug}`} className="btn-primary w-full">
                    <NavigationIcon size={16} />
                    Guide me inside
                  </Link>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <a
                      href={directionsUrl(latitude, longitude)}
                      target="_blank"
                      rel="noreferrer"
                      className="btn-secondary w-full"
                    >
                      Google Maps
                      <ArrowUpRightIcon size={13} />
                    </a>
                    <a
                      href={osmUrl(latitude, longitude)}
                      target="_blank"
                      rel="noreferrer"
                      className="btn-secondary w-full"
                    >
                      Open map
                    </a>
                  </div>
                  <p className="mt-3 text-xs text-ink-2">
                    Pin {latitude.toFixed(5)}, {longitude.toFixed(5)} ·{" "}
                    {shop.market.name}, {shop.market.city}
                  </p>
                </>
              ) : shop.phone ? (
                <ContactLink
                  shopId={shop.id}
                  channel="call"
                  href={`tel:${shop.phone}`}
                  className="btn-primary w-full"
                >
                  <PhoneIcon size={16} />
                  Call {shop.phone}
                </ContactLink>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      <section className="mt-12">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-ink-3 pb-4">
          <div>
            <p className="label">Live listings</p>
            <h2 className="mt-1 font-display text-[clamp(1.7rem,3.4vw,2.4rem)] font-semibold leading-[1.05] tracking-tighter text-balance">
              {shop.listings.length} price{shop.listings.length === 1 ? "" : "s"} confirmed
              this week
            </h2>
          </div>
          <p className="text-xs text-ink-2">
            {shop.listings.length > 0
              ? `Fresh until ${shortDate(shop.freshUntil)}`
              : "No fresh prices"}
            {shop.hiddenListings > 0
              ? ` · ${shop.hiddenListings} stale listing${
                  shop.hiddenListings === 1 ? "" : "s"
                } hidden`
              : ""}
          </p>
        </div>

        {shop.listings.length === 0 ? (
          <div className="mt-6">
            <EmptyState
              eyebrow="Nothing fresh"
              title="This shop has no confirmed listings."
              body="Its prices have expired under the seven-day rule. Call the shop, or check other shops in the same section."
              actionHref={`/search?market=${shop.market.slug}`}
              actionLabel={`Browse ${shop.market.name}`}
            />
          </div>
        ) : (
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {shop.listings.map((listing) => (
              <div key={listing.id} id={`listing-${listing.id}`} className="scroll-mt-24">
                <ListingCard listing={listing} />
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="mt-12">
        <div className="grid gap-8 border-t border-ink-3 pt-8 lg:grid-cols-[300px_minmax(0,1fr)]">
          <div>
            <p className="label">Shopper reviews</p>
            <p className="stat-number mt-2 text-7xl leading-none">
              {shop.rating > 0 ? shop.rating.toFixed(1) : "New"}
            </p>
            <div className="mt-3">
              <Stars rating={shop.rating} size={18} />
            </div>
            <p className="mt-2 text-xs text-ink-2">
              {shop.reviewCount} review{shop.reviewCount === 1 ? "" : "s"} from shoppers
            </p>
          </div>

          {shop.reviews.length === 0 ? (
            <p className="rounded-panel border border-dashed border-ink-3 bg-surface px-6 py-12 text-center text-sm text-ink-2">
              No reviews yet. Be the first to confirm a price and leave one.
            </p>
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2">
              {shop.reviews.map((review) => (
                <li
                  key={review.id}
                  className="rounded-card border border-ink-3 bg-surface-2 p-5 transition duration-300 ease-spring hover:border-ink/25 hover:shadow-card"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold">{review.author}</p>
                    <p className="text-xs text-ink-2">{shortDate(review.createdAt)}</p>
                  </div>
                  <div className="mt-2">
                    <Stars rating={review.rating} size={14} />
                  </div>
                  <p className="mt-2 text-sm leading-6 text-ink-2">{review.body}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}

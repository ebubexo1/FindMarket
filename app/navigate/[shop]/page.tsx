import Link from "next/link";
import { notFound } from "next/navigation";
import { EmptyState } from "@/components/EmptyState";
import { LiveNavigator } from "@/components/LiveNavigator";
import {
  ChevronLeftIcon,
  ClockIcon,
  CompassIcon,
  MapPinIcon,
  PhoneIcon,
} from "@/components/Icons";
import { apiGet } from "@/lib/api";
import type { ShopDTO } from "@/lib/types";

export const dynamic = "force-dynamic";

export const metadata = { title: "Live navigation" };

function directionsUrl(latitude: number, longitude: number): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`;
}

export default async function NavigatePage({
  params,
}: {
  params: Promise<{ shop: string }>;
}) {
  const { shop: slug } = await params;
  const response = await apiGet<ShopDTO>(`/api/shops/${encodeURIComponent(slug)}`);

  if (!response) notFound();
  const shop = response.data;

  const latitude = shop.latitude;
  const longitude = shop.longitude;
  const pinned = latitude !== null && longitude !== null;

  return (
    <div className="container-page max-w-3xl py-8 sm:py-10">
      <div className="flex items-center justify-between gap-3">
        <Link
          href={`/shop/${shop.slug}`}
          className="inline-flex min-h-11 items-center gap-1 rounded-pill pr-3 text-sm font-semibold text-ink-2 transition hover:text-ink"
        >
          <ChevronLeftIcon size={18} />
          Back to shop
        </Link>
        <p className="label">Live navigation</p>
      </div>

      {pinned ? (
        <>
          <div className="mt-5">
            <LiveNavigator
              shopName={shop.name}
              shopSlug={shop.slug}
              phone={shop.phone}
              photoUrl={shop.photoUrl}
              latitude={latitude}
              longitude={longitude}
              marketName={shop.market.name}
              marketSlug={shop.market.slug}
              sectionName={shop.section.name}
              mapsUrl={directionsUrl(latitude, longitude)}
            />
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            <div className="rounded-card border border-ink-3 bg-surface-2 p-4">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-surface text-ink">
                <MapPinIcon size={17} />
              </span>
              <p className="label mt-3">Where</p>
              <p className="mt-1 text-sm font-semibold leading-5">{shop.market.name}</p>
              <p className="text-xs text-ink-2">
                {shop.section.name} · {shop.market.city}
              </p>
            </div>

            <div className="rounded-card border border-ink-3 bg-surface-2 p-4">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-surface text-ink">
                <ClockIcon size={17} />
              </span>
              <p className="label mt-3">Open hours</p>
              <p className="mt-1 text-sm font-semibold leading-5">{shop.openHours}</p>
              <p className="text-xs text-ink-2">Fresh prices for 7 days</p>
            </div>

            <div className="rounded-card border border-ink-3 bg-surface-2 p-4">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-surface text-ink">
                <CompassIcon size={17} />
              </span>
              <p className="label mt-3">Last aisle</p>
              <Link
                href={`/atlas/${shop.market.slug}`}
                className="mt-1 inline-flex text-sm font-semibold leading-5 underline-offset-4 hover:underline"
              >
                Follow Atlas photos
              </Link>
              <p className="text-xs text-ink-2">
                Gate-to-stall steps for {shop.market.name}
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-card border border-ink-3 bg-surface px-4 py-3">
            {shop.phone ? (
              <a
                href={`tel:${shop.phone}`}
                className="inline-flex items-center gap-2 text-sm font-semibold"
              >
                <PhoneIcon size={16} />
                Call {shop.phone}
              </a>
            ) : (
              <span className="text-xs text-ink-2">This shop has no phone number.</span>
            )}
            <p className="text-2xs font-semibold uppercase tracking-label text-ink-2">
              Pin {latitude.toFixed(5)}, {longitude.toFixed(5)}
            </p>
          </div>

          <p className="mt-4 text-xs leading-5 text-ink-2">
            Guidance is the straight line from your GPS to the merchant&apos;s stall pin.
            GPS works best outdoors; it can drift by a few metres between stalls. Your
            location never leaves this phone.
          </p>
        </>
      ) : (
        <div className="mt-6">
          <EmptyState
            eyebrow="No stall pin"
            title={`${shop.name} has not been pinned yet.`}
            body="The merchant has not placed this shop on the map, so there is no live route to follow. Call before you travel, or browse the Atlas for this market."
            actionHref={`/shop/${shop.slug}`}
            actionLabel="Back to the shop"
          />
        </div>
      )}
    </div>
  );
}

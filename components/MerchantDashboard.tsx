"use client";

import Link from "next/link";
import { useState } from "react";
import { apiJson } from "@/lib/client";
import { daysUntil, formatNaira, shortDate, timeAgo } from "@/lib/format";
import type { MerchantDTO, MerchantListingDTO, MerchantMe } from "@/lib/types";
import { ImageUploadField } from "@/components/ImageUploadField";
import { LocationPicker } from "@/components/LocationPicker";
import { FreshnessRing } from "@/components/FreshnessRing";
import { CameraIcon, StoreIcon } from "@/components/Icons";

type Props = {
  merchant: MerchantDTO;
  listings: MerchantListingDTO[];
  freshnessDays: number;
};

type Message = { tone: "ok" | "error"; text: string } | null;

export function MerchantDashboard({ merchant, listings, freshnessDays }: Props) {
  const [items, setItems] = useState<MerchantListingDTO[]>(listings);
  const [profile, setProfile] = useState<MerchantDTO>(merchant);
  const [message, setMessage] = useState<Message>(null);
  const [photoUrl, setPhotoUrl] = useState<string | null>(merchant.shop.photoUrl);
  const [latitude, setLatitude] = useState<number | null>(merchant.shop.latitude);
  const [longitude, setLongitude] = useState<number | null>(merchant.shop.longitude);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  async function saveProfile() {
    setProfileError(null);
    if ((latitude === null) !== (longitude === null)) {
      setProfileError("Set both coordinates, or clear the pin.");
      return;
    }
    setSavingProfile(true);
    try {
      const updated = await apiJson<MerchantMe>("/api/merchant/shop", {
        method: "POST",
        body: JSON.stringify({
          photoUrl: photoUrl ?? undefined,
          latitude,
          longitude,
        }),
      });
      setProfile(updated.merchant);
      setPhotoUrl(updated.merchant.shop.photoUrl);
      setMessage({ tone: "ok", text: "Storefront photo and pin updated." });
    } catch (cause) {
      setProfileError(
        cause instanceof Error ? cause.message : "Could not update the storefront.",
      );
    } finally {
      setSavingProfile(false);
    }
  }

  function replace(updated: MerchantListingDTO) {
    setItems((current) =>
      current.map((item) => (item.id === updated.id ? updated : item)),
    );
  }

  function add(created: MerchantListingDTO) {
    setItems((current) => [created, ...current]);
  }

  const inStock = items.filter((item) => item.inStock).length;
  const hidden = items.filter((item) => !item.fresh).length;

  return (
    <div>
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-ink-3 pb-6">
        <div className="flex min-w-0 items-start gap-4">
          <img
            src={profile.shop.photoUrl ?? "/placeholder.svg"}
            alt={`${profile.shop.name} storefront`}
            width={88}
            height={88}
            className="h-16 w-16 shrink-0 rounded-card border border-ink-3 object-cover sm:h-20 sm:w-20"
          />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <p className="label">Merchant workspace</p>
              <span className="inline-flex items-center gap-1.5 text-2xs font-semibold text-fresh">
                <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-fresh" />
                Signed in
              </span>
            </div>
            <h1 className="mt-2 font-display text-[clamp(2rem,4.5vw,3rem)] font-semibold leading-[1.02] tracking-tighter">
              {profile.shop.name}
            </h1>
            <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-ink-2">
              <span>{merchant.name}</span>
              <span aria-hidden="true">·</span>
              <span>{merchant.phone}</span>
              <span aria-hidden="true">·</span>
              <Link
                href={`/shop/${profile.shop.id}`}
                className="font-semibold text-ink underline underline-offset-4"
              >
                View public shop
              </Link>
            </p>
          </div>
        </div>
        <Link href="/merchant" className="btn-secondary">
          Refresh page
        </Link>
      </header>

      <dl className="mt-6 grid gap-px overflow-hidden rounded-panel border border-ink-3 bg-ink-3 sm:grid-cols-3">
        <div className="bg-surface-2 p-5">
          <dt className="text-2xs font-semibold uppercase tracking-label text-ink-2">
            Listings
          </dt>
          <dd className="stat-number mt-1 text-4xl leading-none">{items.length}</dd>
        </div>
        <div className="bg-surface-2 p-5">
          <dt className="text-2xs font-semibold uppercase tracking-label text-ink-2">
            In stock
          </dt>
          <dd className="stat-number mt-1 text-4xl leading-none">{inStock}</dd>
        </div>
        <div className="bg-surface-2 p-5">
          <dt className="text-2xs font-semibold uppercase tracking-label text-ink-2">
            Hidden
          </dt>
          <dd className="stat-number mt-1 text-4xl leading-none">{hidden}</dd>
        </div>
      </dl>

      <div aria-live="polite">
        {message && (
          <p
            role="status"
            className={`mt-4 rounded-card border px-4 py-3 text-sm font-semibold ${
              message.tone === "ok"
                ? "border-transparent bg-invert text-on-invert"
                : "border-warn/40 bg-warn/10 text-warn"
            }`}
          >
            {message.text}
          </p>
        )}
      </div>

      <div className="mt-8 grid gap-8 min-[900px]:grid-cols-[340px_minmax(0,1fr)] min-[900px]:gap-10">
        <div className="space-y-6">
          <section className="overflow-hidden rounded-panel border border-ink-3 bg-surface-2">
            <div className="flex items-center justify-between border-b border-ink-3 bg-surface px-5 py-3.5">
              <p className="inline-flex items-center gap-2 text-2xs font-semibold uppercase tracking-label text-ink">
                <CameraIcon size={14} />
                Storefront
              </p>
              <span className="text-2xs font-semibold uppercase tracking-label text-ink-2">
                {profile.shop.photoUrl ? "Photo on file" : "Photo required"}
              </span>
            </div>
            <div className="grid gap-4 p-5">
              <ImageUploadField
                kind="shop"
                value={photoUrl}
                onChange={setPhotoUrl}
                label="Shop photo"
                hint="A clear, straight-on photo of the stall. Shoppers use it to confirm they have reached the right shop."
                required
                allowRemove={false}
              />
              <LocationPicker
                latitude={latitude}
                longitude={longitude}
                onChange={(nextLatitude, nextLongitude) => {
                  setLatitude(nextLatitude);
                  setLongitude(nextLongitude);
                }}
                disabled={savingProfile}
              />

              {profileError && (
                <p
                  role="alert"
                  className="rounded-card border border-warn/40 bg-warn/10 px-3 py-2 text-sm font-semibold text-warn"
                >
                  {profileError}
                </p>
              )}

              <button
                type="button"
                onClick={() => void saveProfile()}
                disabled={savingProfile || !photoUrl}
                className="btn-primary w-full"
              >
                {savingProfile ? "Saving…" : "Save storefront"}
              </button>
              <p className="text-2xs leading-5 text-ink-2">
                The pin is what powers the map and “Directions” button on your public
                shop. Set it while standing at the stall.
              </p>
            </div>
          </section>

          <section className="overflow-hidden rounded-panel border border-ink-3 bg-surface-2">
            <div className="bg-invert px-5 py-4 text-on-invert">
              <p className="inline-flex items-center gap-2 text-2xs font-semibold uppercase tracking-label text-on-invert/60">
                <StoreIcon size={14} />
                New listing
              </p>
              <h2 className="mt-1 font-display text-xl font-semibold tracking-tight">
                Add a price
              </h2>
            </div>

            <div className="p-5">
              <p className="text-sm leading-6 text-ink-2">
                New listings appear in search immediately and stay fresh for{" "}
                {freshnessDays} days.
              </p>
              <AddListingForm
                onCreated={(listing) => {
                  add(listing);
                  setMessage({
                    tone: "ok",
                    text: `“${listing.title}” added to your shop.`,
                  });
                }}
                onError={(text) => setMessage({ tone: "error", text })}
              />
            </div>
          </section>
        </div>

        <section>
          <div className="flex flex-wrap items-end justify-between gap-2 border-b border-ink-3 pb-3">
            <div>
              <p className="label">Your listings</p>
              <h2 className="mt-1 font-display text-2xl font-semibold tracking-tight">
                Keep every price current.
              </h2>
              <p className="mt-1 text-sm text-ink-2">
                One-tap confirm keeps a listing visible. Prices are stored in kobo.
              </p>
            </div>
            <p className="text-2xs font-semibold uppercase tracking-label text-ink-2">
              {hidden > 0 ? `${hidden} need attention` : "All fresh"}
            </p>
          </div>

          {items.length === 0 ? (
            <p className="mt-4 rounded-panel border border-dashed border-ink-3 bg-surface px-5 py-12 text-center text-sm text-ink-2">
              No listings yet. Add your first price on the left.
            </p>
          ) : (
            <ul className="mt-4 space-y-3">
              {items.map((listing) => (
                <ListingRow
                  key={listing.id}
                  listing={listing}
                  onUpdated={(updated) => {
                    replace(updated);
                    setMessage({
                      tone: "ok",
                      text: `“${updated.title}” saved and confirmed just now.`,
                    });
                  }}
                  onImageSaved={(updated) => {
                    replace(updated);
                    setMessage({
                      tone: "ok",
                      text: `“${updated.title}” photo updated.`,
                    });
                  }}
                  onError={(text) => setMessage({ tone: "error", text })}
                />
              ))}
            </ul>
          )}
        </section>
      </div>

      <p className="mt-10 border-t border-ink-3 pt-4 text-2xs leading-5 text-ink-2">
        Freshness rule: a listing older than {freshnessDays} days without a merchant
        confirmation is hidden from search automatically. Confirming stock is one tap.
      </p>
    </div>
  );
}

function AddListingForm({
  onCreated,
  onError,
}: {
  onCreated: (listing: MerchantListingDTO) => void;
  onError: (message: string) => void;
}) {
  const [title, setTitle] = useState("");
  const [price, setPrice] = useState("");
  const [inStock, setInStock] = useState(true);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const naira = Number(price);
    if (!title.trim() || !Number.isFinite(naira) || naira <= 0) {
      onError("Enter a title and a price greater than zero.");
      return;
    }

    setBusy(true);
    try {
      const created = await apiJson<MerchantListingDTO>("/api/merchant/listings", {
        method: "POST",
        body: JSON.stringify({
          title: title.trim(),
          priceKobo: Math.round(naira * 100),
          inStock,
          imageUrl: imageUrl ?? undefined,
        }),
      });
      onCreated(created);
      setTitle("");
      setPrice("");
      setInStock(true);
      setImageUrl(null);
    } catch (cause) {
      onError(cause instanceof Error ? cause.message : "Could not add the listing.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-4 border-t border-ink-3 pt-4">
      <div className="grid gap-3">
        <div>
          <label htmlFor="new-title" className="label">
            Product
          </label>
          <input
            id="new-title"
            required
            minLength={2}
            maxLength={90}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="e.g. iPhone 13 128GB"
            className="input mt-1.5"
          />
        </div>

        <div>
          <label htmlFor="new-price" className="label">
            Price (₦)
          </label>
          <input
            id="new-price"
            required
            type="number"
            inputMode="numeric"
            min={1}
            step={1}
            value={price}
            onChange={(event) => setPrice(event.target.value)}
            placeholder="485000"
            className="input mt-1.5"
          />
        </div>

        <ImageUploadField
          kind="listing"
          value={imageUrl}
          onChange={setImageUrl}
          label="Product photo (optional)"
          hint="Square photos work best in search results. The neutral placeholder is used if you skip this."
        />

        <label className="flex min-h-tap cursor-pointer items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={inStock}
            onChange={(event) => setInStock(event.target.checked)}
            className="h-4 w-4 accent-accent"
          />
          In stock now
        </label>

        <button type="submit" disabled={busy} className="btn-primary w-full">
          {busy ? "Adding…" : "Add listing"}
        </button>
      </div>
    </form>
  );
}

function ListingRow({
  listing,
  onUpdated,
  onImageSaved,
  onError,
}: {
  listing: MerchantListingDTO;
  onUpdated: (listing: MerchantListingDTO) => void;
  onImageSaved: (listing: MerchantListingDTO) => void;
  onError: (message: string) => void;
}) {
  const [price, setPrice] = useState((listing.priceKobo / 100).toString());
  const [busy, setBusy] = useState<"price" | "fresh" | "stock" | "image" | null>(null);

  async function savePrice() {
    const naira = Number(price);
    if (!Number.isFinite(naira) || naira < 0) {
      onError("Enter a valid price.");
      return;
    }
    setBusy("price");
    try {
      const updated = await apiJson<MerchantListingDTO>("/api/merchant/listings", {
        method: "POST",
        body: JSON.stringify({
          id: listing.id,
          title: listing.title,
          priceKobo: Math.round(naira * 100),
          inStock: listing.inStock,
        }),
      });
      onUpdated(updated);
    } catch (cause) {
      onError(cause instanceof Error ? cause.message : "Could not save the price.");
    } finally {
      setBusy(null);
    }
  }

  async function saveImage(imageUrl: string | null) {
    if (!imageUrl) return;
    setBusy("image");
    try {
      const updated = await apiJson<MerchantListingDTO>("/api/merchant/listings", {
        method: "POST",
        body: JSON.stringify({
          id: listing.id,
          title: listing.title,
          priceKobo: listing.priceKobo,
          inStock: listing.inStock,
          imageUrl,
        }),
      });
      onImageSaved(updated);
    } catch (cause) {
      onError(cause instanceof Error ? cause.message : "Could not save the photo.");
    } finally {
      setBusy(null);
    }
  }

  async function touch(inStock?: boolean) {
    setBusy(inStock === undefined ? "fresh" : "stock");
    try {
      const updated = await apiJson<MerchantListingDTO>(
        `/api/merchant/listings/${listing.id}/touch`,
        {
          method: "POST",
          body: JSON.stringify(inStock === undefined ? {} : { inStock }),
        },
      );
      onUpdated(updated);
    } catch (cause) {
      onError(cause instanceof Error ? cause.message : "Could not confirm the listing.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <li
      id={`listing-${listing.id}`}
      className="scroll-mt-24 rounded-card border border-ink-3 bg-surface-2 p-3.5 transition duration-300 ease-spring hover:border-ink/25 hover:shadow-card"
    >
      <div className="flex gap-3">
        <img
          src={listing.imageUrl}
          alt=""
          width={56}
          height={56}
          className="h-14 w-14 shrink-0 rounded-field border border-ink-3 object-cover"
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <p className="text-sm font-semibold leading-5">{listing.title}</p>
            <span
              className={`inline-flex shrink-0 items-center gap-1 rounded-pill border px-2 py-0.5 text-2xs font-semibold uppercase tracking-label ${
                listing.fresh
                  ? "border-ink-3 text-ink-2"
                  : "border-warn/40 bg-warn/10 text-warn"
              }`}
            >
              {listing.fresh && (
                <FreshnessRing updatedAt={listing.updatedAt} size={13} />
              )}
              {listing.fresh ? "Fresh" : "Hidden"}
            </span>
          </div>
          <p className="mt-1 text-2xs text-ink-2">
            {formatNaira(listing.priceKobo)} · updated {timeAgo(listing.updatedAt)}
          </p>
          <p className="mt-0.5 text-2xs text-ink-2">
            {listing.inStock ? "In stock" : "Sold out"} ·{" "}
            {listing.fresh
              ? `fresh for ${daysUntil(listing.freshUntil)} more day${
                  daysUntil(listing.freshUntil) === 1 ? "" : "s"
                }`
              : `expired — confirm to restore (${shortDate(listing.freshUntil)})`}
          </p>
        </div>
      </div>

      <div className="mt-3">
        <ImageUploadField
          kind="listing"
          compact
          value={listing.imageUrl.startsWith("/uploads/") ? listing.imageUrl : null}
          onChange={(url) => void saveImage(url)}
          label="Product photo"
          hint="Square, well-lit, with the item filling the frame."
          disabled={busy !== null}
          allowRemove={false}
        />
      </div>

      <div className="mt-3 grid gap-2 border-t border-ink-3 pt-3 sm:grid-cols-[minmax(0,1fr)_auto]">
        <div className="flex items-end gap-2">
          <div className="min-w-0 flex-1">
            <label htmlFor={`price-${listing.id}`} className="label">
              Price (₦)
            </label>
            <input
              id={`price-${listing.id}`}
              type="number"
              inputMode="numeric"
              min={0}
              step={1}
              value={price}
              onChange={(event) => setPrice(event.target.value)}
              className="input mt-1"
            />
          </div>
          <button
            type="button"
            onClick={savePrice}
            disabled={busy !== null}
            className="btn-secondary shrink-0"
          >
            {busy === "price" ? "Saving…" : "Save"}
          </button>
        </div>

        <div className="flex flex-wrap items-end gap-2">
          <button
            type="button"
            onClick={() => touch()}
            disabled={busy !== null}
            className="btn-primary"
          >
            {busy === "fresh" ? "Confirming…" : "Confirm fresh"}
          </button>
          <button
            type="button"
            onClick={() => touch(!listing.inStock)}
            disabled={busy !== null}
            className="btn-secondary"
          >
            {busy === "stock"
              ? "Updating…"
              : listing.inStock
                ? "Mark sold out"
                : "Mark in stock"}
          </button>
        </div>
      </div>
    </li>
  );
}

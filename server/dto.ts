import type {
  ListingDTO,
  MediaNodeDTO,
  MerchantDTO,
  MerchantListingDTO,
  MarketSummary,
  ReviewDTO,
} from "../lib/types";
import { config } from "./config";
import type {
  ListingDoc,
  MarketDoc,
  MediaNodeDoc,
  MerchantDoc,
  ReviewDoc,
  ShopDoc,
} from "./models";

export function freshnessCutoff(): Date {
  return new Date(Date.now() - config.freshnessDays * 24 * 60 * 60 * 1000);
}

export function isFresh(updatedAt: Date): boolean {
  return updatedAt.getTime() >= freshnessCutoff().getTime();
}

export function toListingDTO(doc: ListingDoc): ListingDTO {
  return {
    id: doc._id.toString(),
    shopId: doc.shopId.toString(),
    shopName: doc.shopName,
    sectionName: doc.sectionName,
    marketSlug: doc.marketSlug,
    title: doc.title,
    priceKobo: doc.priceKobo,
    inStock: doc.inStock,
    imageUrl: doc.imageUrl,
    updatedAt: doc.updatedAt.toISOString(),
    fresh: isFresh(doc.updatedAt),
  };
}

export function toMerchantListingDTO(doc: ListingDoc): MerchantListingDTO {
  const freshUntil = new Date(
    doc.updatedAt.getTime() + config.freshnessDays * 24 * 60 * 60 * 1000,
  );
  return {
    ...toListingDTO(doc),
    freshUntil: freshUntil.toISOString(),
  };
}

export function toReviewDTO(doc: ReviewDoc): ReviewDTO {
  return {
    id: doc._id.toString(),
    author: doc.author,
    rating: doc.rating,
    body: doc.body,
    createdAt: doc.createdAt.toISOString(),
  };
}

export function toMediaNodeDTO(doc: MediaNodeDoc): MediaNodeDTO {
  return {
    id: doc._id.toString(),
    imageUrl: doc.imageUrl,
    videoUrl: doc.videoUrl,
    caption: doc.caption,
    order: doc.order,
  };
}

export function toMerchantDTO(merchant: MerchantDoc, shop: ShopDoc): MerchantDTO {
  return {
    id: merchant._id.toString(),
    name: merchant.name,
    phone: merchant.phone,
    shop: {
      id: shop._id.toString(),
      name: shop.name,
      slug: shop.slug,
      photoUrl: shop.photoUrl,
      description: shop.description,
      latitude: shop.latitude,
      longitude: shop.longitude,
    },
  };
}

export function toMarketSummary(
  market: MarketDoc,
  counts: { sections: number; shops: number; listings: number },
): MarketSummary {
  return {
    id: market._id.toString(),
    name: market.name,
    city: market.city,
    slug: market.slug,
    tagline: market.tagline,
    address: market.address,
    center: { lat: market.center.lat, lng: market.center.lng },
    counts,
  };
}

/** Neutral fallback for a listing with no uploaded media. */
export function defaultListingImage(): string {
  return "/placeholder.svg";
}

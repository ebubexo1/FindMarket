/**
 * Shared DTOs between the Express API and the Next.js frontend.
 * Everything crossing the wire is JSON, so dates are ISO strings.
 */

export type ApiEnvelope<T> = {
  data: T;
  meta?: Record<string, unknown>;
};

export type ApiErrorBody = {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
};

export type MarketSummary = {
  id: string;
  name: string;
  city: string;
  slug: string;
  tagline: string;
  address: string;
  center: { lat: number; lng: number };
  counts: {
    sections: number;
    shops: number;
    listings: number;
  };
};

export type SectionSummary = {
  id: string;
  name: string;
  slug: string;
};

export type ListingDTO = {
  id: string;
  shopId: string;
  shopName: string;
  sectionName: string;
  marketSlug: string;
  title: string;
  priceKobo: number;
  inStock: boolean;
  imageUrl: string;
  updatedAt: string;
  fresh: boolean;
};

export type MerchantListingDTO = ListingDTO & {
  freshUntil: string;
};

export type ReviewDTO = {
  id: string;
  author: string;
  rating: number;
  body: string;
  createdAt: string;
};

export type ShopDTO = {
  id: string;
  name: string;
  slug: string;
  phone: string | null;
  photoUrl: string | null;
  description: string;
  openHours: string;
  latitude: number | null;
  longitude: number | null;
  tags: string[];
  rating: number;
  reviewCount: number;
  contactCount: number;
  section: { id: string; name: string; slug: string };
  market: { id: string; name: string; slug: string; city: string };
  listings: ListingDTO[];
  reviews: ReviewDTO[];
  hiddenListings: number;
  freshUntil: string;
};

export type MediaNodeDTO = {
  id: string;
  imageUrl: string;
  videoUrl: string | null;
  caption: string;
  order: number;
};

export type RouteDTO = {
  id: string;
  name: string;
  slug: string;
  description: string;
  durationMinutes: number;
  nodes: MediaNodeDTO[];
};

export type AtlasPayload = {
  market: {
    id: string;
    name: string;
    city: string;
    slug: string;
  };
  routes: RouteDTO[];
};

export type MerchantDTO = {
  id: string;
  name: string;
  phone: string;
  shop: {
    id: string;
    name: string;
    slug: string;
    photoUrl: string | null;
    description: string;
    latitude: number | null;
    longitude: number | null;
  };
};

export type UploadDTO = {
  url: string;
  width: number;
  height: number;
  bytes: number;
  format: "webp";
  kind: "shop" | "listing" | "atlas";
  label: string;
};

export type MerchantMe = {
  merchant: MerchantDTO;
};

export type MerchantListingsPayload = {
  shop: { id: string; name: string; slug: string };
  listings: MerchantListingDTO[];
  freshnessDays: number;
};

export type SearchInterpretation = {
  /** What the shopper typed or said. */
  input: string;
  /** Lowercased, accent-free, punctuation-free form used for matching. */
  normalized: string;
  /** Canonical market term when the input was a local name or misspelling. */
  corrected: string | null;
  /** One-line explanation of the corrected term. */
  gloss: string | null;
  /** 0–1 confidence in the lexicon match. */
  confidence: number;
  source: "lexicon" | "none";
  alternatives: Array<{ term: string; gloss: string }>;
};

export type WebContext = {
  title: string;
  extract: string;
  url: string;
  source: "Wikipedia";
};

export type SearchMeta = {
  query: string;
  count: number;
  total: number;
  limit: number;
  offset: number;
  tookMs: number;
  cached: boolean;
  freshnessCutoff: string;
  /** Present when the query was a local name, misspelling or unknown term. */
  interpretation?: SearchInterpretation | null;
  /** Web context, only fetched when the market itself has no fresh match. */
  web?: WebContext | null;
};

import { Router } from "express";
import { Types, type FilterQuery } from "mongoose";
import { cacheGet, cacheSet } from "../cache";
import { config } from "../config";
import {
  freshnessCutoff,
  toListingDTO,
  toMarketSummary,
  toMediaNodeDTO,
  toReviewDTO,
} from "../dto";
import { ApiError, asyncHandler, created, ok } from "../http";
import {
  ContactIntent,
  Listing,
  Market,
  MediaNode,
  Review,
  Route,
  Section,
  Shop,
  type ListingDoc,
} from "../models";
import { interpretQuery } from "../lexicon";
import { lookupWebContext } from "../web-context";
import { contactSchema, searchQuerySchema } from "../validation";
import type {
  AtlasPayload,
  ListingDTO,
  MarketSummary,
  SearchInterpretation,
  SearchMeta,
  SectionSummary,
  ShopDTO,
  WebContext,
} from "../../lib/types";

const router = Router();

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function param(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

function countMap(rows: Array<{ _id: Types.ObjectId; count: number }>): Map<string, number> {
  return new Map(rows.map((row) => [row._id.toString(), row.count]));
}

/** GET /api/markets — list markets with live section / shop / listing counts. */
router.get(
  "/markets",
  asyncHandler(async (_req, res) => {
    const cutoff = freshnessCutoff();

    const [markets, sectionRows, shopRows, listingRows] = await Promise.all([
      Market.find().sort({ name: 1 }),
      Section.aggregate<{ _id: Types.ObjectId; count: number }>([
        { $group: { _id: "$marketId", count: { $sum: 1 } } },
      ]),
      Shop.aggregate<{ _id: Types.ObjectId; count: number }>([
        { $group: { _id: "$marketId", count: { $sum: 1 } } },
      ]),
      Listing.aggregate<{ _id: Types.ObjectId; count: number }>([
        { $match: { updatedAt: { $gte: cutoff } } },
        { $group: { _id: "$marketId", count: { $sum: 1 } } },
      ]),
    ]);

    const sections = countMap(sectionRows);
    const shops = countMap(shopRows);
    const listings = countMap(listingRows);

    const data: MarketSummary[] = markets.map((market) => {
      const key = market._id.toString();
      return toMarketSummary(market, {
        sections: sections.get(key) ?? 0,
        shops: shops.get(key) ?? 0,
        listings: listings.get(key) ?? 0,
      });
    });

    res.setHeader("Cache-Control", "public, max-age=30, stale-while-revalidate=60");
    ok(res, data, { count: data.length });
  }),
);

/** GET /api/markets/:slug/sections — section picker for merchant onboarding. */
router.get(
  "/markets/:slug/sections",
  asyncHandler(async (req, res) => {
    const slug = param(req.params.slug).toLowerCase();
    const market = await Market.findOne({ slug });
    if (!market) throw new ApiError(404, "MARKET_NOT_FOUND", "That market does not exist.");

    const sections = await Section.find({ marketId: market._id }).sort({
      order: 1,
      name: 1,
    });
    const data: SectionSummary[] = sections.map((section) => ({
      id: section._id.toString(),
      name: section.name,
      slug: section.slug,
    }));

    ok(res, data, {
      market: { id: market._id.toString(), name: market.name, slug: market.slug },
    });
  }),
);

/** GET /api/search?q=&market=&minPrice=&maxPrice=&inStock=&sort= — fresh listings only. */
router.get(
  "/search",
  asyncHandler(async (req, res) => {
    const parsed = searchQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      throw new ApiError(400, "VALIDATION_ERROR", "Invalid search query.", parsed.error.issues);
    }
    const input = parsed.data;

    const cacheKey = `search:${JSON.stringify(input)}`;
    const cached = await cacheGet<{ items: ListingDTO[]; meta: SearchMeta }>(cacheKey);
    if (cached) {
      res.setHeader("X-Cache", "HIT");
      res.setHeader("Cache-Control", "no-store");
      ok(res, cached.items, { ...cached.meta, cached: true });
      return;
    }

    const startedAt = performance.now();
    const cutoff = freshnessCutoff();

    // Local names, phonetic spellings and Pidgin framing are resolved to a
    // canonical term, then expanded so a listing using any common name matches.
    const intent = input.q ? interpretQuery(input.q) : null;
    const interpretation: SearchInterpretation | null = intent
      ? {
          input: intent.input,
          normalized: intent.normalized,
          corrected: intent.corrected,
          gloss: intent.gloss,
          confidence: intent.confidence,
          source: intent.source,
          alternatives: intent.alternatives,
        }
      : null;

    const filter: FilterQuery<ListingDoc> = { updatedAt: { $gte: cutoff } };

    const terms = intent?.terms ?? (input.q ? [input.q] : []);
    if (terms.length > 0) {
      const seen = new Set<string>();
      const or: FilterQuery<ListingDoc>[] = [];
      for (const term of terms) {
        const key = term.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        const rx = new RegExp(escapeRegex(term), "i");
        or.push({ title: rx }, { shopName: rx }, { sectionName: rx }, { tags: rx });
      }
      if (or.length > 0) filter.$or = or;
    }

    if (input.market) {
      const market = await Market.findOne({ slug: input.market.toLowerCase() });
      if (!market) {
        const emptyMeta: SearchMeta = {
          query: input.q,
          count: 0,
          total: 0,
          limit: input.limit,
          offset: input.offset,
          tookMs: 0,
          cached: false,
          freshnessCutoff: cutoff.toISOString(),
          interpretation,
          web: null,
        };
        ok(res, [], emptyMeta);
        return;
      }
      filter.marketId = market._id;

      if (input.section) {
        const section = await Section.findOne({
          marketId: market._id,
          slug: input.section.toLowerCase(),
        });
        if (section) filter.sectionId = section._id;
      }
    }

    if (input.minPrice !== undefined || input.maxPrice !== undefined) {
      const price: Record<string, number> = {};
      if (input.minPrice !== undefined) price.$gte = Math.round(input.minPrice * 100);
      if (input.maxPrice !== undefined) price.$lte = Math.round(input.maxPrice * 100);
      filter.priceKobo = price;
    }

    if (input.inStock === "true") filter.inStock = true;
    if (input.inStock === "false") filter.inStock = false;

    const sort: Record<string, 1 | -1> =
      input.sort === "price_asc"
        ? { priceKobo: 1, updatedAt: -1 }
        : input.sort === "price_desc"
          ? { priceKobo: -1, updatedAt: -1 }
          : { updatedAt: -1 };

    const [docs, total] = await Promise.all([
      Listing.find(filter).sort(sort).skip(input.offset).limit(input.limit),
      Listing.countDocuments(filter),
    ]);

    const items = docs.map(toListingDTO);
    const tookMs = Math.round(performance.now() - startedAt);

    // Only spend a web round-trip when the market itself has nothing fresh.
    let web: WebContext | null = null;
    if (input.q && total === 0) {
      web = await lookupWebContext(intent?.webQuery ?? input.q);
    }

    const meta: SearchMeta = {
      query: input.q,
      count: items.length,
      total,
      limit: input.limit,
      offset: input.offset,
      tookMs,
      cached: false,
      freshnessCutoff: cutoff.toISOString(),
      interpretation,
      web,
    };

    await cacheSet(cacheKey, { items, meta });

    res.setHeader("X-Cache", "MISS");
    // Search must reflect the freshness rule instantly: never CDN-cache it.
    res.setHeader("Cache-Control", "no-store");
    ok(res, items, meta);
  }),
);

/** GET /api/shops/:id — profile by id or slug, fresh listings, reviews. */
router.get(
  "/shops/:id",
  asyncHandler(async (req, res) => {
    const identifier = param(req.params.id);
    const shop = Types.ObjectId.isValid(identifier)
      ? await Shop.findById(identifier)
      : await Shop.findOne({ slug: identifier });

    if (!shop) throw new ApiError(404, "SHOP_NOT_FOUND", "That shop does not exist.");

    const cutoff = freshnessCutoff();
    const [section, market, listings, hiddenListings, reviewDocs, ratingRows] =
      await Promise.all([
        Section.findById(shop.sectionId),
        Market.findById(shop.marketId),
        Listing.find({ shopId: shop._id, updatedAt: { $gte: cutoff } }).sort({
          updatedAt: -1,
        }),
        Listing.countDocuments({ shopId: shop._id, updatedAt: { $lt: cutoff } }),
        Review.find({ shopId: shop._id }).sort({ createdAt: -1 }).limit(6),
        Review.aggregate<{ _id: null; avg: number; count: number }>([
          { $match: { shopId: shop._id } },
          { $group: { _id: null, avg: { $avg: "$rating" }, count: { $sum: 1 } } },
        ]),
      ]);

    if (!section || !market) {
      throw new ApiError(404, "SHOP_NOT_FOUND", "That shop is missing its market data.");
    }

    const rating = ratingRows[0];
    const latestFreshAt = listings.reduce(
      (latest, listing) => Math.max(latest, listing.updatedAt.getTime()),
      0,
    );
    const data: ShopDTO = {
      id: shop._id.toString(),
      name: shop.name,
      slug: shop.slug,
      phone: shop.phone,
      photoUrl: shop.photoUrl,
      description: shop.description,
      openHours: shop.openHours,
      latitude: shop.latitude ?? null,
      longitude: shop.longitude ?? null,
      tags: shop.tags,
      rating: rating ? Math.round(rating.avg * 10) / 10 : 0,
      reviewCount: rating?.count ?? 0,
      contactCount: shop.contactCount,
      section: { id: section._id.toString(), name: section.name, slug: section.slug },
      market: {
        id: market._id.toString(),
        name: market.name,
        slug: market.slug,
        city: market.city,
      },
      listings: listings.map(toListingDTO),
      reviews: reviewDocs.map(toReviewDTO),
      hiddenListings,
      freshUntil: new Date(
        (latestFreshAt || Date.now()) + config.freshnessDays * 24 * 60 * 60 * 1000,
      ).toISOString(),
    };

    res.setHeader("Cache-Control", "public, max-age=30, stale-while-revalidate=120");
    ok(res, data, { freshListings: data.listings.length, hiddenListings });
  }),
);

/** POST /api/shops/:id/contact — log a shopper→merchant contact intent. */
router.post(
  "/shops/:id/contact",
  asyncHandler(async (req, res) => {
    const identifier = param(req.params.id);
    const shop = Types.ObjectId.isValid(identifier)
      ? await Shop.findById(identifier)
      : await Shop.findOne({ slug: identifier });

    if (!shop) throw new ApiError(404, "SHOP_NOT_FOUND", "That shop does not exist.");

    const body = contactSchema.parse(req.body);
    await ContactIntent.create({
      shopId: shop._id,
      marketId: shop.marketId,
      channel: body.channel,
    });
    const updatedShop = await Shop.findByIdAndUpdate(
      shop._id,
      { $inc: { contactCount: 1 } },
      { new: true },
    );

    created(res, {
      logged: true,
      shopId: shop._id.toString(),
      channel: body.channel,
      contactCount: updatedShop?.contactCount ?? shop.contactCount + 1,
    });
  }),
);

/** GET /api/atlas/routes/:market — routes for a market with ordered media nodes. */
router.get(
  "/atlas/routes/:market",
  asyncHandler(async (req, res) => {
    const identifier = param(req.params.market);
    const market = Types.ObjectId.isValid(identifier)
      ? await Market.findById(identifier)
      : await Market.findOne({ slug: identifier.toLowerCase() });

    if (!market) throw new ApiError(404, "MARKET_NOT_FOUND", "That market does not exist.");

    const routes = await Route.find({ marketId: market._id }).sort({ name: 1 });
    const nodeIds = routes.flatMap((route) => route.nodeIds);
    const nodes = await MediaNode.find({ _id: { $in: nodeIds } });
    const nodeMap = new Map(nodes.map((node) => [node._id.toString(), node]));

    const data: AtlasPayload = {
      market: {
        id: market._id.toString(),
        name: market.name,
        city: market.city,
        slug: market.slug,
      },
      routes: routes.map((route) => ({
        id: route._id.toString(),
        name: route.name,
        slug: route.slug,
        description: route.description,
        durationMinutes: route.durationMinutes,
        nodes: route.nodeIds
          .map((id) => nodeMap.get(id.toString()))
          .filter((node): node is NonNullable<typeof node> => Boolean(node))
          .map(toMediaNodeDTO),
      })),
    };

    res.setHeader("Cache-Control", "public, max-age=60, stale-while-revalidate=300");
    ok(res, data, { routes: data.routes.length });
  }),
);

export default router;

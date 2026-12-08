import { Router } from "express";
import { Types } from "mongoose";
import {
  clearSessionCookie,
  createSession,
  hashPassword,
  normalizePhone,
  requireMerchant,
  setSessionCookie,
  verifyPassword,
  attachMerchant,
  type MerchantRequest,
} from "../auth";
import { cacheDelPrefix } from "../cache";
import { config } from "../config";
import { defaultListingImage, toMerchantDTO, toMerchantListingDTO } from "../dto";
import { ApiError, asyncHandler, created, ok } from "../http";
import { Listing, Market, Merchant, Section, Session, Shop, type MerchantDoc } from "../models";
import {
  listingUpsertSchema,
  loginSchema,
  registerSchema,
  shopUpdateSchema,
  touchSchema,
} from "../validation";
import { deleteUpload } from "../uploads";
import type { MerchantListingsPayload, MerchantMe } from "../../lib/types";

const router = Router();

router.use((req, res, next) => {
  void attachMerchant(req, res, next);
});

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 60);
}

async function uniqueSlug(
  base: string,
  exists: (slug: string) => Promise<boolean>,
): Promise<string> {
  const root = slugify(base) || "shop";
  let candidate = root;
  let suffix = 2;
  while (await exists(candidate)) {
    candidate = `${root}-${suffix}`;
    suffix += 1;
    if (suffix > 500) {
      throw new ApiError(409, "SLUG_EXHAUSTED", "Could not allocate a unique slug.");
    }
  }
  return candidate;
}

async function currentMerchant(req: MerchantRequest) {
  const merchant = req.merchant;
  if (!merchant) throw new ApiError(401, "UNAUTHORIZED", "Sign in first.");
  const shop = await Shop.findById(merchant.shopId);
  if (!shop) throw new ApiError(404, "SHOP_NOT_FOUND", "Merchant shop is missing.");
  return { merchant, shop };
}

/** POST /api/merchant/login — phone + PIN, session stored in MongoDB. */
router.post(
  "/login",
  asyncHandler(async (req, res) => {
    const body = loginSchema.parse(req.body);
    const phone = normalizePhone(body.phone);

    const merchant = await Merchant.findOne({ phone });
    if (!merchant || !verifyPassword(body.password, merchant.passwordHash)) {
      throw new ApiError(401, "INVALID_CREDENTIALS", "Phone number or PIN is incorrect.");
    }

    const shop = await Shop.findById(merchant.shopId);
    if (!shop) throw new ApiError(404, "SHOP_NOT_FOUND", "Merchant shop is missing.");

    const session = await createSession(merchant._id.toString());
    setSessionCookie(res, session.token, session.expiresAt);

    const data: MerchantMe = { merchant: toMerchantDTO(merchant, shop) };
    ok(res, data);
  }),
);

/** POST /api/merchant/register — create a real shop, merchant account and session. */
router.post(
  "/register",
  asyncHandler(async (req, res) => {
    const body = registerSchema.parse(req.body);
    if ((body.latitude == null) !== (body.longitude == null)) {
      throw new ApiError(
        400,
        "LOCATION_INCOMPLETE",
        "Provide both latitude and longitude, or neither.",
      );
    }
    const phone = normalizePhone(body.phone);
    if (phone.length < 7) {
      throw new ApiError(400, "INVALID_PHONE", "Enter a valid phone number.");
    }
    if (await Merchant.exists({ phone })) {
      throw new ApiError(
        409,
        "PHONE_TAKEN",
        "That phone number already has a merchant account. Sign in instead.",
      );
    }

    let market = body.marketSlug
      ? await Market.findOne({ slug: body.marketSlug.toLowerCase() })
      : null;

    if (!market) {
      if (!body.marketName || !body.marketCity) {
        throw new ApiError(
          400,
          "MARKET_REQUIRED",
          "Choose an existing market or provide a new market name and city.",
        );
      }
      const slug = await uniqueSlug(body.marketName, async (candidate) =>
        Boolean(await Market.exists({ slug: candidate })),
      );
      market = await Market.create({
        name: body.marketName,
        city: body.marketCity,
        slug,
        tagline: "",
        address: "",
      });
    }

    let section = body.sectionSlug
      ? await Section.findOne({
          marketId: market._id,
          slug: body.sectionSlug.toLowerCase(),
        })
      : null;

    if (!section) {
      if (!body.sectionName) {
        throw new ApiError(
          400,
          "SECTION_REQUIRED",
          "Choose an existing section or provide a new section name.",
        );
      }
      const slug = await uniqueSlug(body.sectionName, async (candidate) =>
        Boolean(await Section.exists({ marketId: market._id, slug: candidate })),
      );
      section = await Section.create({
        marketId: market._id,
        name: body.sectionName,
        slug,
        description: "",
        order: await Section.countDocuments({ marketId: market._id }),
      });
    }

    const shopSlug = await uniqueSlug(body.shopName, async (candidate) =>
      Boolean(await Shop.exists({ marketId: market._id, slug: candidate })),
    );

    const shop = await Shop.create({
      marketId: market._id,
      sectionId: section._id,
      name: body.shopName,
      slug: shopSlug,
      phone,
      photoUrl: body.photoUrl,
      description: body.description?.trim() || `${body.shopName} at ${market.name}.`,
      openHours: "Mon–Sat, 8:00–18:00",
      latitude: body.latitude ?? null,
      longitude: body.longitude ?? null,
      tags: [section.name.toLowerCase(), market.city.toLowerCase()],
      contactCount: 0,
    });

    let merchant: MerchantDoc;
    try {
      merchant = await Merchant.create({
        shopId: shop._id,
        name: body.merchantName,
        phone,
        passwordHash: hashPassword(body.password),
        role: "merchant",
      });
    } catch (error) {
      if ((error as { code?: number }).code === 11000) {
        await Shop.deleteOne({ _id: shop._id });
        throw new ApiError(
          409,
          "PHONE_TAKEN",
          "That phone number already has a merchant account. Sign in instead.",
        );
      }
      throw error;
    }

    const session = await createSession(merchant._id.toString());
    setSessionCookie(res, session.token, session.expiresAt);
    await cacheDelPrefix("search:");

    const data: MerchantMe = { merchant: toMerchantDTO(merchant, shop) };
    created(res, data, { registered: true });
  }),
);

/** POST /api/merchant/logout */
router.post(
  "/logout",
  asyncHandler(async (req, res) => {
    const token = (req.cookies as Record<string, string | undefined> | undefined)?.fm_session;
    if (token) await Session.deleteOne({ token });
    clearSessionCookie(res);
    ok(res, { loggedOut: true });
  }),
);

/** GET /api/merchant/me */
router.get(
  "/me",
  requireMerchant,
  asyncHandler(async (req, res) => {
    const { merchant, shop } = await currentMerchant(req as MerchantRequest);
    const data: MerchantMe = { merchant: toMerchantDTO(merchant, shop) };
    ok(res, data);
  }),
);

/** POST /api/merchant/shop — update the storefront photo, description and pin. */
router.post(
  "/shop",
  requireMerchant,
  asyncHandler(async (req, res) => {
    const { merchant, shop } = await currentMerchant(req as MerchantRequest);
    const body = shopUpdateSchema.parse(req.body);

    const latitude = body.latitude === undefined ? shop.latitude : body.latitude;
    const longitude = body.longitude === undefined ? shop.longitude : body.longitude;
    if ((latitude == null) !== (longitude == null)) {
      throw new ApiError(
        400,
        "LOCATION_INCOMPLETE",
        "Provide both latitude and longitude, or clear both.",
      );
    }

    const previousPhoto = shop.photoUrl;
    if (body.photoUrl !== undefined) shop.photoUrl = body.photoUrl;
    if (body.description !== undefined) shop.description = body.description;
    shop.latitude = latitude;
    shop.longitude = longitude;
    await shop.save();

    if (
      body.photoUrl !== undefined &&
      previousPhoto &&
      previousPhoto !== body.photoUrl
    ) {
      await deleteUpload(previousPhoto);
    }

    const data: MerchantMe = { merchant: toMerchantDTO(merchant, shop) };
    ok(res, data, { updated: true });
  }),
);

/** GET /api/merchant/listings — the merchant's own listings, stale ones included. */
router.get(
  "/listings",
  requireMerchant,
  asyncHandler(async (req, res) => {
    const { shop } = await currentMerchant(req as MerchantRequest);
    const listings = await Listing.find({ shopId: shop._id }).sort({ updatedAt: -1 });

    const data: MerchantListingsPayload = {
      shop: { id: shop._id.toString(), name: shop.name, slug: shop.slug },
      listings: listings.map(toMerchantListingDTO),
      freshnessDays: config.freshnessDays,
    };
    ok(res, data);
  }),
);

/** POST /api/merchant/listings — create, or update when `id` is supplied. */
router.post(
  "/listings",
  requireMerchant,
  asyncHandler(async (req, res) => {
    const { merchant, shop } = await currentMerchant(req as MerchantRequest);
    const body = listingUpsertSchema.parse(req.body);

    const imageUrl = body.imageUrl?.trim() || defaultListingImage();

    if (body.id) {
      if (!Types.ObjectId.isValid(body.id)) {
        throw new ApiError(404, "LISTING_NOT_FOUND", "That listing does not exist.");
      }
      const listing = await Listing.findOne({ _id: body.id, shopId: shop._id });
      if (!listing) {
        throw new ApiError(404, "LISTING_NOT_FOUND", "That listing does not exist.");
      }

      listing.title = body.title;
      listing.priceKobo = body.priceKobo;
      listing.inStock = body.inStock;
      const previousImage = listing.imageUrl;
      if (body.imageUrl) listing.imageUrl = imageUrl;
      listing.updatedAt = new Date();
      await listing.save();

      if (body.imageUrl && previousImage && previousImage !== imageUrl) {
        await deleteUpload(previousImage);
      }

      await cacheDelPrefix("search:");
      ok(res, toMerchantListingDTO(listing), { updated: true });
      return;
    }

    const [section, market] = await Promise.all([
      Section.findById(shop.sectionId),
      Market.findById(shop.marketId),
    ]);
    if (!section || !market) {
      throw new ApiError(500, "SECTION_MISSING", "Shop market data is missing.");
    }

    const listing = await Listing.create({
      shopId: shop._id,
      marketId: shop.marketId,
      sectionId: shop.sectionId,
      marketSlug: market.slug,
      shopName: shop.name,
      sectionName: section.name,
      title: body.title,
      priceKobo: body.priceKobo,
      inStock: body.inStock,
      imageUrl,
      tags: [section.name.toLowerCase()],
      updatedAt: new Date(),
    });

    await cacheDelPrefix("search:");
    created(res, toMerchantListingDTO(listing), { created: true, merchant: merchant.name });
  }),
);

/** POST /api/merchant/listings/:id/touch — one-tap stock confirmation. */
router.post(
  "/listings/:id/touch",
  requireMerchant,
  asyncHandler(async (req, res) => {
    const { shop } = await currentMerchant(req as MerchantRequest);
    const id = String(req.params.id ?? "");
    if (!Types.ObjectId.isValid(id)) {
      throw new ApiError(404, "LISTING_NOT_FOUND", "That listing does not exist.");
    }

    const listing = await Listing.findOne({ _id: id, shopId: shop._id });
    if (!listing) {
      throw new ApiError(404, "LISTING_NOT_FOUND", "That listing does not exist.");
    }

    const body = touchSchema.parse(req.body ?? {});
    if (body.inStock !== undefined) listing.inStock = body.inStock;
    listing.updatedAt = new Date();
    await listing.save();

    await cacheDelPrefix("search:");
    ok(res, toMerchantListingDTO(listing), { touched: true });
  }),
);

export default router;

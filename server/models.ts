import { Schema, model, models, type Model, type Types } from "mongoose";

/**
 * MongoDB data model. It mirrors the spec's graph — markets → sections →
 * shops → listings, plus the Atlas media graph and merchant accounts — with
 * prices stored as integer kobo and listing freshness enforced at query time.
 */

export interface MarketDoc {
  _id: Types.ObjectId;
  name: string;
  city: string;
  slug: string;
  tagline: string;
  address: string;
  center: { lat: number; lng: number };
  createdAt: Date;
  updatedAt: Date;
}

const MarketSchema = new Schema<MarketDoc>(
  {
    name: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    tagline: { type: String, default: "" },
    address: { type: String, default: "" },
    center: {
      lat: { type: Number, default: 0 },
      lng: { type: Number, default: 0 },
    },
  },
  { timestamps: true },
);
MarketSchema.index({ city: 1 });

export interface SectionDoc {
  _id: Types.ObjectId;
  marketId: Types.ObjectId;
  name: string;
  slug: string;
  description: string;
  order: number;
  createdAt: Date;
  updatedAt: Date;
}

const SectionSchema = new Schema<SectionDoc>(
  {
    marketId: { type: Schema.Types.ObjectId, ref: "Market", required: true, index: true },
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    order: { type: Number, default: 0 },
  },
  { timestamps: true },
);
SectionSchema.index({ marketId: 1, slug: 1 }, { unique: true });

export interface ShopDoc {
  _id: Types.ObjectId;
  marketId: Types.ObjectId;
  sectionId: Types.ObjectId;
  name: string;
  slug: string;
  phone: string | null;
  photoUrl: string | null;
  description: string;
  openHours: string;
  /** Stall pin used by shoppers for directions. Null until the merchant sets it. */
  latitude: number | null;
  longitude: number | null;
  tags: string[];
  contactCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const ShopSchema = new Schema<ShopDoc>(
  {
    marketId: { type: Schema.Types.ObjectId, ref: "Market", required: true, index: true },
    sectionId: { type: Schema.Types.ObjectId, ref: "Section", required: true, index: true },
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, trim: true },
    phone: { type: String, default: null },
    photoUrl: { type: String, default: null },
    description: { type: String, default: "" },
    openHours: { type: String, default: "Mon–Sat, 8:00–18:00" },
    latitude: { type: Number, default: null, min: -90, max: 90 },
    longitude: { type: Number, default: null, min: -180, max: 180 },
    tags: { type: [String], default: [] },
    contactCount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true },
);
ShopSchema.index({ marketId: 1, slug: 1 }, { unique: true });
ShopSchema.index({ sectionId: 1, name: 1 });

export interface ListingDoc {
  _id: Types.ObjectId;
  shopId: Types.ObjectId;
  marketId: Types.ObjectId;
  sectionId: Types.ObjectId;
  marketSlug: string;
  shopName: string;
  sectionName: string;
  title: string;
  priceKobo: number;
  inStock: boolean;
  imageUrl: string;
  tags: string[];
  createdAt: Date;
  /** Confirmation timestamp. Drives the seven-day freshness rule. */
  updatedAt: Date;
}

const ListingSchema = new Schema<ListingDoc>(
  {
    shopId: { type: Schema.Types.ObjectId, ref: "Shop", required: true, index: true },
    marketId: { type: Schema.Types.ObjectId, ref: "Market", required: true },
    sectionId: { type: Schema.Types.ObjectId, ref: "Section", required: true },
    marketSlug: { type: String, required: true },
    shopName: { type: String, required: true },
    sectionName: { type: String, required: true },
    title: { type: String, required: true, trim: true },
    priceKobo: { type: Number, required: true, min: 0 },
    inStock: { type: Boolean, default: true },
    imageUrl: { type: String, default: "" },
    tags: { type: [String], default: [] },
    updatedAt: { type: Date, default: Date.now },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
ListingSchema.index({ marketId: 1, updatedAt: -1 });
ListingSchema.index({ shopId: 1, updatedAt: -1 });
ListingSchema.index({ priceKobo: 1 });
ListingSchema.index({ title: "text", shopName: "text" }, { weights: { title: 5, shopName: 2 } });

export interface ReviewDoc {
  _id: Types.ObjectId;
  shopId: Types.ObjectId;
  marketId: Types.ObjectId;
  author: string;
  rating: number;
  body: string;
  createdAt: Date;
}

const ReviewSchema = new Schema<ReviewDoc>(
  {
    shopId: { type: Schema.Types.ObjectId, ref: "Shop", required: true, index: true },
    marketId: { type: Schema.Types.ObjectId, ref: "Market", required: true },
    author: { type: String, required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    body: { type: String, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
ReviewSchema.index({ shopId: 1, createdAt: -1 });

export interface MediaNodeDoc {
  _id: Types.ObjectId;
  marketId: Types.ObjectId;
  sectionId: Types.ObjectId;
  imageUrl: string;
  videoUrl: string | null;
  caption: string;
  order: number;
  kind: "photo" | "video" | "landmark";
  createdAt: Date;
  updatedAt: Date;
}

const MediaNodeSchema = new Schema<MediaNodeDoc>(
  {
    marketId: { type: Schema.Types.ObjectId, ref: "Market", required: true, index: true },
    sectionId: { type: Schema.Types.ObjectId, ref: "Section", required: true, index: true },
    imageUrl: { type: String, required: true },
    videoUrl: { type: String, default: null },
    caption: { type: String, required: true },
    order: { type: Number, default: 0 },
    kind: {
      type: String,
      enum: ["photo", "video", "landmark"],
      default: "photo",
    },
  },
  { timestamps: true },
);
MediaNodeSchema.index({ marketId: 1, sectionId: 1, order: 1 });

export interface RouteDoc {
  _id: Types.ObjectId;
  marketId: Types.ObjectId;
  name: string;
  slug: string;
  description: string;
  durationMinutes: number;
  nodeIds: Types.ObjectId[];
  fromShopId: Types.ObjectId | null;
  toShopId: Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const RouteSchema = new Schema<RouteDoc>(
  {
    marketId: { type: Schema.Types.ObjectId, ref: "Market", required: true, index: true },
    name: { type: String, required: true },
    slug: { type: String, required: true },
    description: { type: String, default: "" },
    durationMinutes: { type: Number, default: 5 },
    nodeIds: [{ type: Schema.Types.ObjectId, ref: "MediaNode" }],
    fromShopId: { type: Schema.Types.ObjectId, ref: "Shop", default: null },
    toShopId: { type: Schema.Types.ObjectId, ref: "Shop", default: null },
  },
  { timestamps: true },
);
RouteSchema.index({ marketId: 1, slug: 1 }, { unique: true });

export type ContactChannel = "call" | "whatsapp" | "visit";

export interface ContactIntentDoc {
  _id: Types.ObjectId;
  shopId: Types.ObjectId;
  marketId: Types.ObjectId;
  channel: ContactChannel;
  createdAt: Date;
}

const ContactIntentSchema = new Schema<ContactIntentDoc>(
  {
    shopId: { type: Schema.Types.ObjectId, ref: "Shop", required: true, index: true },
    marketId: { type: Schema.Types.ObjectId, ref: "Market", required: true },
    channel: {
      type: String,
      enum: ["call", "whatsapp", "visit"],
      required: true,
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
ContactIntentSchema.index({ shopId: 1, createdAt: -1 });

export interface MerchantDoc {
  _id: Types.ObjectId;
  shopId: Types.ObjectId;
  name: string;
  phone: string;
  passwordHash: string;
  role: "merchant" | "admin";
  createdAt: Date;
  updatedAt: Date;
}

const MerchantSchema = new Schema<MerchantDoc>(
  {
    shopId: { type: Schema.Types.ObjectId, ref: "Shop", required: true, index: true },
    name: { type: String, required: true },
    phone: { type: String, required: true, unique: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ["merchant", "admin"], default: "merchant" },
  },
  { timestamps: true },
);

export interface SessionDoc {
  _id: Types.ObjectId;
  token: string;
  merchantId: Types.ObjectId;
  expiresAt: Date;
  createdAt: Date;
}

const SessionSchema = new Schema<SessionDoc>(
  {
    token: { type: String, required: true, unique: true },
    merchantId: { type: Schema.Types.ObjectId, ref: "Merchant", required: true, index: true },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
// MongoDB removes expired sessions automatically.
SessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

function getModel<T>(name: string, schema: Schema<T>): Model<T> {
  return (models[name] as Model<T> | undefined) ?? model<T>(name, schema);
}

export const Market = getModel<MarketDoc>("Market", MarketSchema);
export const Section = getModel<SectionDoc>("Section", SectionSchema);
export const Shop = getModel<ShopDoc>("Shop", ShopSchema);
export const Listing = getModel<ListingDoc>("Listing", ListingSchema);
export const Review = getModel<ReviewDoc>("Review", ReviewSchema);
export const MediaNode = getModel<MediaNodeDoc>("MediaNode", MediaNodeSchema);
export const Route = getModel<RouteDoc>("Route", RouteSchema);
export const ContactIntent = getModel<ContactIntentDoc>("ContactIntent", ContactIntentSchema);
export const Merchant = getModel<MerchantDoc>("Merchant", MerchantSchema);
export const Session = getModel<SessionDoc>("Session", SessionSchema);

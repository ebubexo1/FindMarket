import { z } from "zod";

const emptyToUndefined = (value: unknown) =>
  value === "" || value === null || value === undefined ? undefined : value;

const optionalNumber = z.preprocess(
  emptyToUndefined,
  z.coerce.number().finite().min(0).max(1_000_000_000).optional(),
);

export const searchQuerySchema = z.object({
  q: z.string().trim().max(80).optional().default(""),
  market: z.string().trim().max(80).optional(),
  section: z.string().trim().max(80).optional(),
  minPrice: optionalNumber,
  maxPrice: optionalNumber,
  inStock: z.enum(["true", "false"]).optional(),
  sort: z.enum(["recent", "price_asc", "price_desc"]).optional().default("recent"),
  limit: z.coerce.number().int().min(1).max(60).optional().default(24),
  offset: z.coerce.number().int().min(0).max(600).optional().default(0),
});

export type SearchQuery = z.infer<typeof searchQuerySchema>;

export const contactSchema = z.object({
  channel: z.enum(["call", "whatsapp", "visit"]).default("visit"),
});

export const loginSchema = z.object({
  phone: z.string().trim().min(7).max(20),
  password: z.string().min(4).max(72),
});

export const registerSchema = z.object({
  merchantName: z.string().trim().min(2).max(60),
  phone: z.string().trim().min(7).max(20),
  password: z.string().min(4).max(72),
  shopName: z.string().trim().min(2).max(80),
  description: z.string().trim().max(300).optional(),
  photoUrl: z.string().trim().min(1).max(500),
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),
  marketSlug: z.string().trim().max(80).optional(),
  marketName: z.string().trim().min(2).max(80).optional(),
  marketCity: z.string().trim().min(2).max(60).optional(),
  sectionSlug: z.string().trim().max(80).optional(),
  sectionName: z.string().trim().min(2).max(80).optional(),
});

export const shopUpdateSchema = z.object({
  photoUrl: z.string().trim().min(1).max(500).optional(),
  description: z.string().trim().max(300).optional(),
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),
});

export const listingUpsertSchema = z.object({
  id: z.string().trim().min(1).max(64).optional(),
  title: z.string().trim().min(2).max(90),
  priceKobo: z.coerce.number().int().min(0).max(1_000_000_000),
  inStock: z.boolean().optional().default(true),
  imageUrl: z.string().trim().max(500).optional(),
});

export const touchSchema = z.object({
  inStock: z.boolean().optional(),
});

export function parseBody<T>(schema: z.ZodType<T>, body: unknown): T {
  return schema.parse(body);
}

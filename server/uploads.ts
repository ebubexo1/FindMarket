import { randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import multer from "multer";
import sharp, { type Metadata } from "sharp";
import { config } from "./config";
import { ApiError } from "./http";

export type UploadKind = "shop" | "listing" | "atlas";

type Rule = {
  minWidth: number;
  minHeight: number;
  maxEdge: number;
  label: string;
};

/**
 * Minimum sizes are deliberately generous: the point is that a shopper can
 * recognise the stall and the product, not that the merchant owns a DSLR.
 */
export const UPLOAD_RULES: Record<UploadKind, Rule> = {
  shop: { minWidth: 1000, minHeight: 750, maxEdge: 1600, label: "Storefront photo" },
  listing: { minWidth: 600, minHeight: 600, maxEdge: 1600, label: "Product photo" },
  atlas: { minWidth: 1000, minHeight: 750, maxEdge: 1600, label: "Atlas photo" },
};

const ACCEPTED_FORMATS = new Set(["jpeg", "png", "webp"]);

export const uploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: config.uploadMaxBytes,
    files: 1,
    fields: 4,
  },
});

export type ProcessedImage = {
  url: string;
  width: number;
  height: number;
  bytes: number;
  format: "webp";
};

/**
 * Validates and re-encodes an uploaded photo. Rejecting bad input here is the
 * whole quality gate: dimensions, animation, exposure, blur and format are all
 * checked before a single byte reaches the public uploads folder.
 */
export async function processImage(
  buffer: Buffer,
  kind: UploadKind,
): Promise<ProcessedImage> {
  const rule = UPLOAD_RULES[kind];

  let metadata: Metadata;
  try {
    metadata = await sharp(buffer).metadata();
  } catch {
    throw new ApiError(
      400,
      "INVALID_IMAGE",
      "That file is not a readable image. Use a JPEG, PNG or WebP photo.",
    );
  }

  const format = metadata.format ?? "";
  if (!ACCEPTED_FORMATS.has(format)) {
    throw new ApiError(
      400,
      "UNSUPPORTED_IMAGE",
      "Upload a JPEG, PNG or WebP photo. HEIC, GIF and SVG files are not accepted.",
    );
  }

  if ((metadata.pages ?? 1) > 1) {
    throw new ApiError(400, "ANIMATED_IMAGE", "Upload a still photo, not an animation.");
  }

  // EXIF orientations 5–8 swap the visual width and height.
  const rotated = (metadata.orientation ?? 1) >= 5;
  const width = (rotated ? metadata.height : metadata.width) ?? 0;
  const height = (rotated ? metadata.width : metadata.height) ?? 0;

  if (width < rule.minWidth || height < rule.minHeight) {
    throw new ApiError(
      400,
      "IMAGE_TOO_SMALL",
      `${rule.label} is ${width}×${height}px. Use at least ${rule.minWidth}×${rule.minHeight}px so it stays sharp for shoppers.`,
      { width, height, minWidth: rule.minWidth, minHeight: rule.minHeight },
    );
  }

  const { data, info } = await sharp(buffer)
    .rotate()
    .greyscale()
    .resize({ width: 600, height: 600, fit: "inside", withoutEnlargement: true })
    .raw()
    .toBuffer({ resolveWithObject: true });

  const stats = measure(data, info.width, info.height);

  if (stats.mean < 22) {
    throw new ApiError(
      400,
      "IMAGE_TOO_DARK",
      "That photo is too dark to check. Move into better light and take it again.",
      { brightness: Math.round(stats.mean) },
    );
  }
  if (stats.mean > 242) {
    throw new ApiError(
      400,
      "IMAGE_TOO_BRIGHT",
      "That photo is washed out. Avoid pointing at a lamp or the sky.",
      { brightness: Math.round(stats.mean) },
    );
  }
  if (stats.sharpness < config.uploadMinSharpness) {
    throw new ApiError(
      400,
      "IMAGE_BLURRY",
      "That photo looks blurry. Hold still, tap to focus and take it again.",
      { sharpness: Math.round(stats.sharpness), minimum: config.uploadMinSharpness },
    );
  }

  const encoded = await sharp(buffer)
    .rotate()
    .resize({
      width: rule.maxEdge,
      height: rule.maxEdge,
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: 86, effort: 4 })
    .toBuffer({ resolveWithObject: true });

  await mkdir(config.uploadDir, { recursive: true });
  const filename = `${randomUUID()}.webp`;
  await writeFile(path.join(config.uploadDir, filename), encoded.data);

  return {
    url: `/uploads/${filename}`,
    width: encoded.info.width,
    height: encoded.info.height,
    bytes: encoded.data.length,
    format: "webp",
  };
}

/** Mean luminance plus Laplacian variance (a standard blur proxy). */
function measure(
  pixels: Buffer,
  width: number,
  height: number,
): { mean: number; sharpness: number } {
  let sum = 0;
  let count = 0;
  let lapSum = 0;
  let lapSquares = 0;
  let lapCount = 0;

  for (let y = 0; y < height; y += 1) {
    const row = y * width;
    for (let x = 0; x < width; x += 1) {
      const value = pixels[row + x]!;
      sum += value;
      count += 1;

      if (x === 0 || y === 0 || x === width - 1 || y === height - 1) continue;
      const lap =
        4 * value -
        pixels[row + x - 1]! -
        pixels[row + x + 1]! -
        pixels[row + x - width]! -
        pixels[row + x + width]!;
      lapSum += lap;
      lapSquares += lap * lap;
      lapCount += 1;
    }
  }

  const mean = count > 0 ? sum / count : 0;
  const lapMean = lapCount > 0 ? lapSum / lapCount : 0;
  const sharpness =
    lapCount > 0 ? lapSquares / lapCount - lapMean * lapMean : 0;

  return { mean, sharpness };
}

/** Best-effort cleanup when a merchant replaces a locally stored photo. */
export async function deleteUpload(url: string | null | undefined): Promise<void> {
  if (!url || !url.startsWith("/uploads/")) return;
  const filename = url.slice("/uploads/".length);
  if (!/^[a-f0-9-]{36}\.webp$/i.test(filename)) return;
  try {
    await unlink(path.join(config.uploadDir, filename));
  } catch {
    // The file may already be gone; that is fine.
  }
}

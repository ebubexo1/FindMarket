import { Router } from "express";
import type { NextFunction, Request, Response } from "express";
import multer from "multer";
import { attachMerchant, type MerchantRequest } from "../auth";
import { config } from "../config";
import { ApiError, asyncHandler, created } from "../http";
import { processImage, uploadMiddleware, UPLOAD_RULES, type UploadKind } from "../uploads";

const router = Router();

router.use((req, res, next) => {
  void attachMerchant(req, res, next);
});

const ATTEMPT_WINDOW_MS = 10 * 60 * 1000;
const MAX_ANONYMOUS_ATTEMPTS = 20;
const anonymousAttempts = new Map<string, number[]>();

function rateLimitAnonymous(req: Request): void {
  const key = req.ip ?? "unknown";
  const now = Date.now();
  const recent = (anonymousAttempts.get(key) ?? []).filter(
    (at) => now - at < ATTEMPT_WINDOW_MS,
  );
  if (recent.length >= MAX_ANONYMOUS_ATTEMPTS) {
    throw new ApiError(
      429,
      "UPLOAD_RATE_LIMITED",
      "Too many upload attempts. Wait a few minutes, then try again.",
    );
  }
  recent.push(now);
  anonymousAttempts.set(key, recent);
  if (anonymousAttempts.size > 5_000) {
    for (const [ip, times] of anonymousAttempts) {
      if (times.every((at) => now - at >= ATTEMPT_WINDOW_MS)) {
        anonymousAttempts.delete(ip);
      }
    }
  }
}

function parseKind(value: unknown): UploadKind {
  const kind = String(value ?? "shop");
  if (kind === "shop" || kind === "listing" || kind === "atlas") return kind;
  throw new ApiError(400, "INVALID_UPLOAD_KIND", "Unknown upload kind.");
}

/**
 * POST /api/uploads?kind=shop|listing|atlas
 *
 * A merchant session is not required for `shop`, because registration needs a
 * storefront photo before the account exists. Anonymous uploads are rate
 * limited; everything is decoded, checked and re-encoded by sharp.
 */
router.post(
  "/",
  (req: Request, res: Response, next: NextFunction) => {
    uploadMiddleware.single("file")(req, res, (error: unknown) => {
      if (!error) {
        next();
        return;
      }
      if (error instanceof multer.MulterError) {
        if (error.code === "LIMIT_FILE_SIZE") {
          next(
            new ApiError(
              413,
              "FILE_TOO_LARGE",
              `That photo is larger than ${Math.round(
                config.uploadMaxBytes / (1024 * 1024),
              )} MB. Choose a smaller file.`,
            ),
          );
          return;
        }
        next(new ApiError(400, "UPLOAD_FAILED", "Could not read the uploaded file."));
        return;
      }
      next(error);
    });
  },
  asyncHandler(async (req, res) => {
    const kind = parseKind(req.query.kind);
    const merchant = (req as MerchantRequest).merchant;

    if (!merchant && kind !== "shop") {
      throw new ApiError(401, "UNAUTHORIZED", "Sign in before uploading this photo.");
    }
    if (!merchant) rateLimitAnonymous(req);

    if (!req.file?.buffer?.length) {
      throw new ApiError(400, "FILE_REQUIRED", "Choose a photo to upload.");
    }

    const image = await processImage(req.file.buffer, kind);
    created(res, { ...image, kind, label: UPLOAD_RULES[kind].label });
  }),
);

export default router;

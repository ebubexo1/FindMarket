import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import { config, isProduction } from "./config";
import { Merchant, Session, type MerchantDoc } from "./models";
import { ApiError } from "./http";

export const SESSION_COOKIE = "fm_session";

export interface MerchantRequest extends Request {
  merchant?: MerchantDoc;
  sessionToken?: string;
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const candidate = scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, "hex");
  if (candidate.length !== expected.length) return false;
  return timingSafeEqual(candidate, expected);
}

export function normalizePhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("234") && digits.length === 13) return `0${digits.slice(3)}`;
  return digits;
}

export async function createSession(merchantId: string): Promise<{
  token: string;
  expiresAt: Date;
}> {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + config.sessionTtlSeconds * 1000);
  await Session.create({ token, merchantId, expiresAt });
  return { token, expiresAt };
}

export function setSessionCookie(res: Response, token: string, expiresAt: Date): void {
  res.cookie(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isProduction,
    path: "/",
    expires: expiresAt,
  });
}

export function clearSessionCookie(res: Response): void {
  res.clearCookie(SESSION_COOKIE, { path: "/", httpOnly: true, sameSite: "lax" });
}

/** Attaches req.merchant when a live session cookie is present. */
export async function attachMerchant(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const token = (req.cookies as Record<string, string | undefined> | undefined)?.[
      SESSION_COOKIE
    ];
    if (!token) {
      next();
      return;
    }

    const session = await Session.findOne({ token });
    if (!session || session.expiresAt.getTime() <= Date.now()) {
      next();
      return;
    }

    const merchant = await Merchant.findById(session.merchantId);
    if (merchant) {
      const authed = req as MerchantRequest;
      authed.merchant = merchant;
      authed.sessionToken = token;
    }
    next();
  } catch (error) {
    next(error);
  }
}

export function requireMerchant(
  req: Request,
  _res: Response,
  next: NextFunction,
): void {
  if (!(req as MerchantRequest).merchant) {
    next(new ApiError(401, "UNAUTHORIZED", "Sign in to the merchant workspace first."));
    return;
  }
  next();
}

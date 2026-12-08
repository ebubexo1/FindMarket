import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export function ok<T>(
  res: Response,
  data: T,
  meta?: Record<string, unknown>,
): void {
  res.status(200).json(meta ? { data, meta } : { data });
}

export function created<T>(res: Response, data: T, meta?: Record<string, unknown>): void {
  res.status(201).json(meta ? { data, meta } : { data });
}

export function fail(
  res: Response,
  status: number,
  code: string,
  message: string,
  details?: unknown,
): void {
  res.status(status).json({
    error: {
      code,
      message,
      ...(details === undefined ? {} : { details }),
    },
  });
}

type AsyncRoute = (req: Request, res: Response, next: NextFunction) => Promise<unknown>;

export function asyncHandler(fn: AsyncRoute) {
  return (req: Request, res: Response, next: NextFunction): void => {
    void fn(req, res, next).catch(next);
  };
}

export function errorHandler(
  error: unknown,
  req: Request,
  res: Response,
  _next: NextFunction,
): void {
  const requestId = (res.getHeader("x-request-id") as string | undefined) ?? undefined;

  if (error instanceof ApiError) {
    fail(res, error.status, error.code, error.message, error.details);
    return;
  }

  if (error instanceof ZodError) {
    fail(res, 400, "VALIDATION_ERROR", "Request validation failed.", error.issues);
    return;
  }

  if (error instanceof SyntaxError && "body" in error) {
    fail(res, 400, "INVALID_JSON", "Request body is not valid JSON.");
    return;
  }

  console.error(
    JSON.stringify({
      level: "error",
      msg: "unhandled_request_error",
      requestId,
      path: req.originalUrl,
      error: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
    }),
  );

  fail(res, 500, "INTERNAL_ERROR", "Something went wrong on our side.");
}

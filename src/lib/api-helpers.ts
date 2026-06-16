import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { getClientIp, rateLimit } from "@/lib/rate-limit";
import { logger } from "@/lib/logger";
import { ProviderError } from "@/lib/providers/types";

export interface ApiMeta {
  provider?: string;
  cacheHit?: boolean;
  stale?: boolean;
  [k: string]: unknown;
}

export function ok<T>(data: T, meta: ApiMeta = {}, init?: ResponseInit) {
  return NextResponse.json({ ok: true, data, meta }, init);
}

export function fail(message: string, status = 400, extra?: Record<string, unknown>) {
  return NextResponse.json({ ok: false, error: message, ...extra }, { status });
}

/** Map thrown errors to clean HTTP responses. */
export function handleError(err: unknown) {
  if (err instanceof ZodError) {
    return fail("Invalid request", 422, { issues: err.flatten().fieldErrors });
  }
  if (err instanceof ProviderError) {
    const status = err.code === "NOT_FOUND" ? 404 : err.code === "RATE_LIMITED" ? 429 : 502;
    return fail(err.message, status, { code: err.code, provider: err.provider });
  }
  logger.error({ err: err instanceof Error ? err.stack : String(err) }, "unhandled API error");
  return fail("Internal server error", 500);
}

/**
 * Wrap an API handler with IP rate limiting + structured logging.
 * Returns 429 with standard headers when the limit is exceeded.
 */
export function withApi(
  handler: (req: Request, ctx: { ip: string }) => Promise<NextResponse>,
  opts?: { max?: number; windowSeconds?: number },
) {
  return async (req: Request): Promise<NextResponse> => {
    const started = Date.now();
    const ip = getClientIp(req.headers);
    const rl = await rateLimit(ip, opts);
    if (!rl.allowed) {
      return NextResponse.json(
        { ok: false, error: rl.blocked ? "Temporarily blocked due to abuse" : "Rate limit exceeded" },
        {
          status: 429,
          headers: {
            "Retry-After": String(rl.retryAfter),
            "X-RateLimit-Limit": String(rl.limit),
            "X-RateLimit-Remaining": "0",
          },
        },
      );
    }
    try {
      const res = await handler(req, { ip });
      res.headers.set("X-RateLimit-Limit", String(rl.limit));
      res.headers.set("X-RateLimit-Remaining", String(rl.remaining));
      logger.info(
        { method: req.method, path: new URL(req.url).pathname, status: res.status, ms: Date.now() - started, ip },
        "api request",
      );
      return res;
    } catch (err) {
      return handleError(err);
    }
  };
}

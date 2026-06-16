import { cache } from "@/lib/cache/redis";
import { RATE_LIMIT } from "@/lib/constants";
import { logger } from "@/lib/logger";

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  retryAfter: number; // seconds
  blocked: boolean; // tripped abuse detection
}

/**
 * Fixed-window IP rate limiter backed by the cache layer (Redis or memory).
 * Also performs lightweight abuse detection: repeated trips put the IP on a
 * temporary block list.
 */
export async function rateLimit(
  identifier: string,
  opts?: { max?: number; windowSeconds?: number; namespace?: string },
): Promise<RateLimitResult> {
  const max = opts?.max ?? RATE_LIMIT.MAX_REQUESTS;
  const windowSeconds = opts?.windowSeconds ?? RATE_LIMIT.WINDOW_SECONDS;
  const ns = opts?.namespace ?? "ip";

  const blockKey = `ratelimit:block:${ns}:${identifier}`;
  const blocked = await cache.get<number>(blockKey);
  if (blocked) {
    return { allowed: false, limit: max, remaining: 0, retryAfter: RATE_LIMIT.ABUSE_BLOCK_SECONDS, blocked: true };
  }

  const window = Math.floor(Date.now() / 1000 / windowSeconds);
  const key = `ratelimit:${ns}:${identifier}:${window}`;
  const count = await cache.incr(key, windowSeconds);

  if (count > max) {
    // Track strikes for abuse detection.
    const strikeKey = `ratelimit:strikes:${ns}:${identifier}`;
    const strikes = await cache.incr(strikeKey, RATE_LIMIT.ABUSE_BLOCK_SECONDS);
    if (strikes >= RATE_LIMIT.ABUSE_STRIKES) {
      await cache.set(blockKey, 1, RATE_LIMIT.ABUSE_BLOCK_SECONDS);
      logger.warn({ identifier, ns, strikes }, "IP temporarily blocked for abuse");
    }
    return { allowed: false, limit: max, remaining: 0, retryAfter: windowSeconds, blocked: false };
  }

  return { allowed: true, limit: max, remaining: Math.max(0, max - count), retryAfter: 0, blocked: false };
}

/** Provider-side throttle so we never hammer a third-party API. */
export async function providerThrottle(providerKey: string): Promise<boolean> {
  const res = await rateLimit(providerKey, {
    namespace: "provider",
    max: RATE_LIMIT.PROVIDER_MAX_PER_MINUTE,
    windowSeconds: 60,
  });
  return res.allowed;
}

/** Best-effort client IP extraction from request headers. */
export function getClientIp(headers: Headers): string {
  const xff = headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0]!.trim();
  return headers.get("x-real-ip") || headers.get("cf-connecting-ip") || "unknown";
}

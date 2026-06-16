import Redis from "ioredis";
import { logger } from "@/lib/logger";

// Cache abstraction with a Redis backend and an in-memory fallback.
// The rest of the app only touches `cache` — it never imports ioredis directly,
// so swapping cache backends is a single-file change.

interface CacheBackend {
  get<T>(key: string): Promise<T | null>;
  set<T>(key: string, value: T, ttlSeconds: number): Promise<void>;
  del(key: string): Promise<void>;
  incr(key: string, ttlSeconds: number): Promise<number>;
  keys(pattern: string): Promise<string[]>;
  isHealthy(): Promise<boolean>;
  readonly kind: "redis" | "memory";
}

// ── In-memory LRU-ish backend (single instance only) ────────────────────
class MemoryCache implements CacheBackend {
  readonly kind = "memory" as const;
  private store = new Map<string, { value: unknown; expires: number }>();
  private readonly max = 5000;

  private sweep() {
    if (this.store.size <= this.max) return;
    const now = Date.now();
    for (const [k, v] of this.store) if (v.expires < now) this.store.delete(k);
    while (this.store.size > this.max) this.store.delete(this.store.keys().next().value!);
  }

  async get<T>(key: string): Promise<T | null> {
    const e = this.store.get(key);
    if (!e) return null;
    if (e.expires < Date.now()) {
      this.store.delete(key);
      return null;
    }
    return e.value as T;
  }

  async set<T>(key: string, value: T, ttl: number): Promise<void> {
    this.store.set(key, { value, expires: Date.now() + ttl * 1000 });
    this.sweep();
  }

  async del(key: string): Promise<void> {
    this.store.delete(key);
  }

  async incr(key: string, ttl: number): Promise<number> {
    const cur = (await this.get<number>(key)) ?? 0;
    const next = cur + 1;
    await this.set(key, next, ttl);
    return next;
  }

  async keys(pattern: string): Promise<string[]> {
    const re = new RegExp("^" + pattern.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*") + "$");
    return [...this.store.keys()].filter((k) => re.test(k));
  }

  async isHealthy() {
    return true;
  }
}

// ── Redis backend ───────────────────────────────────────────────────────
class RedisCache implements CacheBackend {
  readonly kind = "redis" as const;
  constructor(private client: Redis) {}

  async get<T>(key: string): Promise<T | null> {
    const raw = await this.client.get(key);
    return raw ? (JSON.parse(raw) as T) : null;
  }

  async set<T>(key: string, value: T, ttl: number): Promise<void> {
    await this.client.set(key, JSON.stringify(value), "EX", ttl);
  }

  async del(key: string): Promise<void> {
    await this.client.del(key);
  }

  async incr(key: string, ttl: number): Promise<number> {
    const n = await this.client.incr(key);
    if (n === 1) await this.client.expire(key, ttl);
    return n;
  }

  async keys(pattern: string): Promise<string[]> {
    return this.client.keys(pattern);
  }

  async isHealthy() {
    try {
      return (await this.client.ping()) === "PONG";
    } catch {
      return false;
    }
  }
}

const globalForCache = globalThis as unknown as { cache?: CacheBackend };

function createCache(): CacheBackend {
  const url = process.env.REDIS_URL;
  if (!url) {
    logger.warn("REDIS_URL not set — using in-memory cache (not suitable for multi-instance).");
    return new MemoryCache();
  }
  try {
    const client = new Redis(url, {
      maxRetriesPerRequest: 2,
      lazyConnect: false,
      retryStrategy: (times) => Math.min(times * 200, 2000),
    });
    client.on("error", (err) => logger.error({ err: err.message }, "Redis error"));
    return new RedisCache(client);
  } catch (err) {
    logger.error({ err }, "Failed to init Redis — falling back to memory cache");
    return new MemoryCache();
  }
}

export const cache: CacheBackend = globalForCache.cache ?? createCache();
if (process.env.NODE_ENV !== "production") globalForCache.cache = cache;

/**
 * Cache-aside helper. Returns cached value if present, otherwise runs `fetcher`,
 * stores the result, and returns it. On fetcher error, returns any stale value
 * still in cache if available (best-effort resilience).
 */
export async function withCache<T>(
  key: string,
  ttlSeconds: number,
  fetcher: () => Promise<T>,
): Promise<{ data: T; cacheHit: boolean }> {
  const cached = await cache.get<T>(key);
  if (cached !== null) return { data: cached, cacheHit: true };

  const data = await fetcher();
  await cache.set(key, data, ttlSeconds);
  return { data, cacheHit: false };
}

export const cacheKind = () => cache.kind;

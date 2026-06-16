import { providerThrottle } from "@/lib/rate-limit";
import { logger } from "@/lib/logger";
import {
  type ProviderHealth,
  type StatsProvider,
  ProviderUnavailableError,
} from "./types";

/**
 * Shared base for HTTP-backed providers. Concrete providers extend this and
 * implement the StatsProvider data methods. Provides:
 *  - throttled fetch (respects the per-provider rate budget)
 *  - timeouts + typed JSON parsing
 *  - a default healthCheck() that hits a probe endpoint
 */
export abstract class BaseHttpProvider implements StatsProvider {
  abstract readonly key: string;
  abstract readonly displayName: string;

  protected abstract readonly baseUrl: string | undefined;
  /** Endpoint (relative or absolute) used for healthCheck(). */
  protected healthProbePath = "/";
  protected timeoutMs = 8000;

  abstract isConfigured(): boolean;
  abstract getPlayer(username: string, platform: import("./types").Platform): Promise<import("./types").Player>;
  abstract getPlayerStats(playerId: string): Promise<import("./types").PlayerStats>;
  abstract getOperatorStats(playerId: string): Promise<import("./types").OperatorStats[]>;
  abstract getRankHistory(playerId: string): Promise<import("./types").RankHistory[]>;

  protected headers(): Record<string, string> {
    return { Accept: "application/json", "User-Agent": "SiegeStats/1.0 (+https://siegestats.app)" };
  }

  /** Throttled, timed, typed fetch. Throws ProviderUnavailableError on failure. */
  protected async request<T>(path: string, init?: RequestInit): Promise<T> {
    if (!this.isConfigured()) throw new ProviderUnavailableError(this.key, "not configured");

    const allowed = await providerThrottle(this.key);
    if (!allowed) throw new ProviderUnavailableError(this.key, "provider rate budget exhausted");

    const url = path.startsWith("http") ? path : `${this.baseUrl ?? ""}${path}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    const started = Date.now();
    try {
      const res = await fetch(url, {
        ...init,
        signal: controller.signal,
        headers: { ...this.headers(), ...(init?.headers as Record<string, string>) },
        cache: "no-store",
      });
      if (!res.ok) {
        throw new ProviderUnavailableError(this.key, `HTTP ${res.status} from ${url}`);
      }
      return (await res.json()) as T;
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      logger.warn({ provider: this.key, url, ms: Date.now() - started, err: message }, "provider request failed");
      if (err instanceof ProviderUnavailableError) throw err;
      throw new ProviderUnavailableError(this.key, message);
    } finally {
      clearTimeout(timer);
    }
  }

  async healthCheck(): Promise<ProviderHealth> {
    const checkedAt = new Date().toISOString();
    if (!this.isConfigured()) {
      return { key: this.key, healthy: false, latencyMs: 0, checkedAt, error: "not configured" };
    }
    const started = Date.now();
    try {
      await this.request(this.healthProbePath, { method: "GET" });
      return { key: this.key, healthy: true, latencyMs: Date.now() - started, checkedAt };
    } catch (err) {
      return {
        key: this.key,
        healthy: false,
        latencyMs: Date.now() - started,
        checkedAt,
        error: err instanceof Error ? err.message : String(err),
      };
    }
  }
}

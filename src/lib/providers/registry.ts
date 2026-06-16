import { logger } from "@/lib/logger";
import { R6TrackerProvider } from "./r6tracker";
import { R6DataProvider } from "./r6data";
import { UbisoftProvider } from "./ubisoft";
import type { ProviderHealth, StatsProvider } from "./types";

/**
 * Provider registry — the single place the app resolves a concrete provider.
 *
 * Selection order:
 *   1. STATS_PROVIDER (primary)
 *   2. STATS_PROVIDER_FALLBACKS (comma-separated, in order)
 *
 * Only real, configured providers are used — there is no demo/mock fallback, so
 * if the live source can't supply data the app surfaces that honestly rather
 * than fabricating numbers. To add a provider: implement StatsProvider, register
 * it in `ALL_PROVIDERS`, done.
 */

const ALL_PROVIDERS: Record<string, () => StatsProvider> = {
  r6tracker: () => new R6TrackerProvider(),
  r6data: () => new R6DataProvider(),
  ubisoft: () => new UbisoftProvider(),
};

const globalForRegistry = globalThis as unknown as {
  providerInstances?: Map<string, StatsProvider>;
};
const instances = globalForRegistry.providerInstances ?? new Map<string, StatsProvider>();
globalForRegistry.providerInstances = instances;

function instance(key: string): StatsProvider | null {
  const factory = ALL_PROVIDERS[key];
  if (!factory) return null;
  if (!instances.has(key)) instances.set(key, factory());
  return instances.get(key)!;
}

export function listProviderKeys(): string[] {
  return Object.keys(ALL_PROVIDERS);
}

export function getProvider(key: string): StatsProvider | null {
  return instance(key);
}

/** Ordered, de-duplicated chain of configured providers to try. */
export function getProviderChain(): StatsProvider[] {
  const primary = process.env.STATS_PROVIDER || "r6data";
  const fallbacks = (process.env.STATS_PROVIDER_FALLBACKS || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const ordered = [primary, ...fallbacks];
  const seen = new Set<string>();
  const chain: StatsProvider[] = [];
  for (const key of ordered) {
    if (seen.has(key)) continue;
    seen.add(key);
    const p = instance(key);
    if (p && p.isConfigured()) chain.push(p);
    else if (p) logger.debug({ provider: key }, "provider registered but not configured — skipping");
  }
  return chain;
}

/** The currently active (primary, configured) provider, or null if none is configured. */
export function getActiveProvider(): StatsProvider {
  const chain = getProviderChain();
  if (chain.length === 0) {
    throw new Error(
      "No stats provider configured. Set STATS_PROVIDER and the matching credentials (e.g. STATS_PROVIDER=r6data + R6DATA_API_KEY).",
    );
  }
  return chain[0]!;
}

/** Like getActiveProvider but returns null instead of throwing (for probes). */
export function getActiveProviderSafe(): StatsProvider | null {
  return getProviderChain()[0] ?? null;
}

/**
 * Run an operation across the provider chain until one succeeds.
 * `allowEmpty` lets callers treat an empty array (unsupported feature) as a
 * valid terminal result rather than an error worth failing over.
 */
export async function withFallback<T>(
  op: (provider: StatsProvider) => Promise<T>,
  label: string,
): Promise<{ data: T; provider: string }> {
  const chain = getProviderChain();
  let lastErr: unknown;
  for (const provider of chain) {
    try {
      const data = await op(provider);
      return { data, provider: provider.key };
    } catch (err) {
      lastErr = err;
      logger.warn(
        { provider: provider.key, label, err: err instanceof Error ? err.message : String(err) },
        "provider op failed — trying next in chain",
      );
    }
  }
  throw lastErr ?? new Error(`All providers failed for ${label}`);
}

export async function healthCheckAll(): Promise<ProviderHealth[]> {
  const results = await Promise.all(
    listProviderKeys().map(async (key) => {
      const p = instance(key)!;
      try {
        return await p.healthCheck();
      } catch (err) {
        return {
          key,
          healthy: false,
          latencyMs: 0,
          checkedAt: new Date().toISOString(),
          error: err instanceof Error ? err.message : String(err),
        } satisfies ProviderHealth;
      }
    }),
  );
  return results;
}

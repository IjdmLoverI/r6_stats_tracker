import { cache } from "@/lib/cache/redis";
import { CACHE_TTL } from "@/lib/constants";
import { mmrToRank } from "@/lib/providers/operators-data";
import { getActiveProviderSafe } from "@/lib/providers/registry";
import type { LeaderboardRow } from "@/lib/providers/types";

// Real global leaderboard, sourced from the active provider's getLeaderboard().
// No synthetic data: if the provider can't supply a board, `available` is false
// and the UI says so rather than inventing names.

export type LeaderboardMetric = "kd" | "matchesPlayed" | "mmr";

export interface LeaderboardEntry {
  rank: number;
  playerId: string;
  username: string;
  platform: "PC";
  value: number;
  rankName: string;
  kd: number | null;
  matchesPlayed: number | null;
  mmr: number | null;
}

export interface LeaderboardResult {
  entries: LeaderboardEntry[];
  total: number;
  page: number;
  pageSize: number;
  metric: LeaderboardMetric;
  source: string;
  available: boolean;
  cacheHit: boolean;
}

export async function getLeaderboard(params: {
  metric: LeaderboardMetric;
  search?: string;
  page: number;
  pageSize: number;
}): Promise<LeaderboardResult> {
  const { metric, search, page, pageSize } = params;
  const provider = getActiveProviderSafe();
  const empty: LeaderboardResult = {
    entries: [],
    total: 0,
    page,
    pageSize,
    metric,
    source: provider?.key ?? "none",
    available: false,
    cacheHit: false,
  };
  if (!provider?.getLeaderboard) return empty;

  const base = `siege:lb:${provider.key}`;
  const cacheKey = `${base}:${metric}:${search ?? ""}:${page}:${pageSize}`;
  const cached = await cache.get<LeaderboardResult>(cacheKey);
  if (cached) return { ...cached, cacheHit: true };

  // Raw board cached separately (longer-lived; the same source feeds every view).
  let rows: LeaderboardRow[] = [];
  const rawKey = `${base}:raw`;
  const cachedRaw = await cache.get<LeaderboardRow[]>(rawKey);
  if (cachedRaw) {
    rows = cachedRaw;
  } else {
    try {
      rows = await provider.getLeaderboard();
      await cache.set(rawKey, rows, CACHE_TTL.LEADERBOARD);
    } catch {
      return empty;
    }
  }
  if (!rows.length) return empty;

  let pool: LeaderboardEntry[] = rows.map((r) => ({
    rank: 0,
    playerId: `${provider.key}:PC:${r.username.toLowerCase()}`,
    username: r.username,
    platform: "PC",
    value: 0,
    rankName: r.mmr != null ? mmrToRank(r.mmr) : "Unranked",
    kd: r.kd,
    matchesPlayed: r.matchesPlayed,
    mmr: r.mmr,
  }));

  if (search) pool = pool.filter((e) => e.username.toLowerCase().includes(search.toLowerCase()));

  const valueOf = (e: LeaderboardEntry) =>
    (metric === "kd" ? e.kd : metric === "matchesPlayed" ? e.matchesPlayed : e.mmr) ?? Number.NEGATIVE_INFINITY;

  const sorted = pool
    .map((e) => ({ ...e, value: valueOf(e) }))
    .sort((a, b) => b.value - a.value)
    .map((e, i) => ({ ...e, rank: i + 1 }));

  const total = sorted.length;
  const start = (page - 1) * pageSize;
  const entries = sorted.slice(start, start + pageSize);

  const result: LeaderboardResult = {
    entries,
    total,
    page,
    pageSize,
    metric,
    source: provider.key,
    available: true,
    cacheHit: false,
  };
  await cache.set(cacheKey, result, CACHE_TTL.LEADERBOARD);
  return result;
}

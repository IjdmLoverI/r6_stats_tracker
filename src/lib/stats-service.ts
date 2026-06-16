import { cache } from "@/lib/cache/redis";
import { CACHE_TTL } from "@/lib/constants";
import { prisma } from "@/lib/db/prisma";
import { logger } from "@/lib/logger";
import { getProviderChain, withFallback } from "@/lib/providers/registry";
import type {
  OperatorStats,
  Platform,
  Player,
  PlayerStats,
  RankHistory,
} from "@/lib/providers/types";

/**
 * StatsService — the application-facing facade.
 *
 * It is the ONLY thing API routes call. It composes three resilience layers
 * on top of the provider chain:
 *   1. Redis/memory cache (fast path, respects per-resource TTLs)
 *   2. Provider chain with automatic fallover (registry.withFallback)
 *   3. Database persistence — successful fetches are upserted so stats can be
 *      served even when every external provider is down (offline fallback).
 *
 * Frontend & routes never learn which provider produced the data.
 */

type Result<T> = { data: T; cacheHit: boolean; provider: string; stale: boolean };

function key(...parts: (string | number)[]) {
  return ["siege", ...parts].join(":");
}

export async function searchPlayer(username: string, platform: Platform): Promise<Result<Player>> {
  const k = key("player", platform, username.toLowerCase());
  const cached = await cache.get<Player>(k);
  if (cached) return { data: cached, cacheHit: true, provider: cached.provider, stale: false };

  try {
    const { data, provider } = await withFallback((p) => p.getPlayer(username, platform), "getPlayer");
    await cache.set(k, data, CACHE_TTL.PLAYER);
    void persistPlayer(data).catch((e) => logger.warn({ e: String(e) }, "persistPlayer failed"));
    return { data, cacheHit: false, provider, stale: false };
  } catch (err) {
    const fallback = await loadPlayerFromDb(username, platform);
    if (fallback) {
      logger.warn({ username, platform }, "serving player from DB (providers unavailable)");
      return { data: fallback, cacheHit: false, provider: `${fallback.provider} (db)`, stale: true };
    }
    throw err;
  }
}

export async function getPlayerStats(playerId: string): Promise<Result<PlayerStats>> {
  const k = key("stats", playerId);
  const cached = await cache.get<PlayerStats>(k);
  if (cached) return { data: cached, cacheHit: true, provider: providerOf(playerId), stale: false };

  try {
    const { data, provider } = await withFallback((p) => p.getPlayerStats(playerId), "getPlayerStats");
    await cache.set(k, data, CACHE_TTL.PLAYER_STATS);
    void persistStats(playerId, data).catch((e) => logger.warn({ e: String(e) }, "persistStats failed"));
    return { data, cacheHit: false, provider, stale: false };
  } catch (err) {
    const fallback = await loadStatsFromDb(playerId);
    if (fallback) return { data: fallback, cacheHit: false, provider: "db", stale: true };
    throw err;
  }
}

export async function getOperatorStats(playerId: string): Promise<Result<OperatorStats[]>> {
  const k = key("operators", playerId);
  const cached = await cache.get<OperatorStats[]>(k);
  if (cached) return { data: cached, cacheHit: true, provider: providerOf(playerId), stale: false };

  try {
    // Operator data is optional; an empty list is a valid, non-crashing result.
    const { data, provider } = await withFallback((p) => p.getOperatorStats(playerId), "getOperatorStats");
    await cache.set(k, data, CACHE_TTL.OPERATORS);
    return { data, cacheHit: false, provider, stale: false };
  } catch (err) {
    logger.warn({ playerId, err: String(err) }, "operator stats unavailable — graceful empty fallback");
    const fallback = (await loadOperatorsFromDb(playerId)) ?? [];
    return { data: fallback, cacheHit: false, provider: "unavailable", stale: true };
  }
}

export async function getRankHistory(playerId: string): Promise<Result<RankHistory[]>> {
  const k = key("rankhistory", playerId);
  const cached = await cache.get<RankHistory[]>(k);
  if (cached) return { data: cached, cacheHit: true, provider: providerOf(playerId), stale: false };

  try {
    const { data, provider } = await withFallback((p) => p.getRankHistory(playerId), "getRankHistory");
    await cache.set(k, data, CACHE_TTL.RANK_HISTORY);
    return { data, cacheHit: false, provider, stale: false };
  } catch (err) {
    logger.warn({ playerId, err: String(err) }, "rank history unavailable — graceful empty fallback");
    return { data: [], cacheHit: false, provider: "unavailable", stale: true };
  }
}

function providerOf(playerId: string): string {
  return playerId.split(":")[0] || getProviderChain()[0]!.key;
}

// ── Persistence (best-effort; no-ops without DATABASE_URL) ──────────────

async function persistPlayer(p: Player): Promise<void> {
  if (!prisma) return;
  await prisma.player.upsert({
    where: { provider_providerId: { provider: p.provider, providerId: p.providerId } },
    create: {
      providerId: p.providerId,
      provider: p.provider,
      username: p.username,
      platform: p.platform,
      avatarUrl: p.avatarUrl,
      level: p.level,
      currentRank: p.currentRank,
      currentMmr: p.currentMmr,
      kd: p.kd,
      winRate: p.winRate,
      matchesPlayed: p.matchesPlayed,
      lastFetched: new Date(),
    },
    update: {
      username: p.username,
      avatarUrl: p.avatarUrl,
      level: p.level,
      currentRank: p.currentRank,
      currentMmr: p.currentMmr,
      kd: p.kd,
      winRate: p.winRate,
      matchesPlayed: p.matchesPlayed,
      lastFetched: new Date(),
    },
  });
}

async function persistStats(playerId: string, s: PlayerStats): Promise<void> {
  if (!prisma) return;
  const player = await prisma.player.findFirst({ where: { providerId: playerId } });
  if (!player) return;
  await prisma.playerStats.upsert({
    where: { playerId_season: { playerId: player.id, season: s.seasonal?.season ?? "lifetime" } },
    create: {
      playerId: player.id,
      season: s.seasonal?.season ?? "lifetime",
      // rank/mmr/rp columns are nullable; counters default to 0 so coerce nulls.
      rank: s.rank,
      mmr: s.mmr,
      rp: s.rp,
      kills: s.kills ?? 0,
      deaths: s.deaths ?? 0,
      assists: s.assists ?? 0,
      kd: s.kd ?? 0,
      wins: s.wins ?? 0,
      losses: s.losses ?? 0,
      winRate: s.winRate ?? 0,
      headshotPct: s.headshotPct ?? 0,
      matchesPlayed: s.matchesPlayed ?? 0,
      hoursPlayed: s.hoursPlayed ?? 0,
    },
    update: {
      rank: s.rank,
      mmr: s.mmr,
      kd: s.kd ?? 0,
      winRate: s.winRate ?? 0,
      matchesPlayed: s.matchesPlayed ?? 0,
      headshotPct: s.headshotPct ?? 0,
    },
  });
}

async function loadPlayerFromDb(username: string, platform: Platform): Promise<Player | null> {
  if (!prisma) return null;
  const row = await prisma.player.findFirst({
    where: { username: { equals: username, mode: "insensitive" }, platform },
  });
  if (!row) return null;
  return {
    id: row.providerId,
    providerId: row.providerId,
    provider: row.provider,
    username: row.username,
    platform: row.platform as Platform,
    avatarUrl: row.avatarUrl,
    level: row.level,
    currentRank: row.currentRank,
    currentMmr: row.currentMmr,
    kd: row.kd,
    winRate: row.winRate,
    matchesPlayed: row.matchesPlayed,
    lastFetched: row.lastFetched.toISOString(),
  };
}

async function loadStatsFromDb(playerId: string): Promise<PlayerStats | null> {
  if (!prisma) return null;
  const player = await prisma.player.findFirst({
    where: { providerId: playerId },
    include: { stats: { orderBy: { updatedAt: "desc" }, take: 1 } },
  });
  const s = player?.stats[0];
  if (!player || !s) return null;
  return {
    playerId,
    username: player.username,
    platform: player.platform as Platform,
    rank: s.rank ?? "Unranked",
    mmr: s.mmr ?? 0,
    rp: s.rp ?? 0,
    kills: s.kills,
    deaths: s.deaths,
    assists: s.assists,
    kd: s.kd,
    wins: s.wins,
    losses: s.losses,
    winRate: s.winRate,
    headshotPct: s.headshotPct,
    matchesPlayed: s.matchesPlayed,
    hoursPlayed: s.hoursPlayed,
    seasonal: null,
  };
}

async function loadOperatorsFromDb(playerId: string): Promise<OperatorStats[] | null> {
  if (!prisma) return null;
  const player = await prisma.player.findFirst({
    where: { providerId: playerId },
    include: { operatorStats: true },
  });
  if (!player) return null;
  return player.operatorStats.map((o) => ({
    name: o.name,
    side: o.side as OperatorStats["side"],
    role: o.role ?? "—",
    pickRate: o.pickRate,
    winRate: o.winRate,
    banRate: o.banRate,
    kills: o.kills,
    deaths: o.deaths,
    kd: o.kd,
  }));
}

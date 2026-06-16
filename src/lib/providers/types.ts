// ──────────────────────────────────────────────────────────────────────
// Provider architecture — shared domain types & the StatsProvider contract.
//
// The ENTIRE application (API routes, UI, caching, persistence) depends only
// on these types and the StatsProvider interface. No part of the app imports
// a concrete provider directly; they are resolved through the registry. This
// is what lets SiegeStats survive a provider becoming unavailable or changing
// its API — you implement a new StatsProvider and register it. Nothing else
// changes.
// ──────────────────────────────────────────────────────────────────────

export type Platform = "PC" | "PSN" | "XBOX";
export type OperatorSide = "ATTACKER" | "DEFENDER";

export interface Player {
  id: string; // provider-scoped stable id
  providerId: string;
  provider: string;
  username: string;
  platform: Platform;
  avatarUrl?: string | null;
  level?: number | null;
  currentRank?: string | null;
  currentMmr?: number | null;
  kd?: number | null;
  winRate?: number | null;
  matchesPlayed?: number | null;
  lastFetched: string; // ISO timestamp
}

// Numeric fields are nullable: a provider returns `null` for any stat it does
// not (or cannot freely) expose, and the UI renders those as "—" rather than a
// fabricated number. This is how unavailable/paid-only stats are "removed".
export interface SeasonalStats {
  season: string;
  rank: string | null;
  mmr: number | null;
  kd: number | null;
  winRate: number | null;
  wins: number | null;
  losses: number | null;
}

export interface PlayerStats {
  playerId: string;
  username: string;
  platform: Platform;
  rank: string | null;
  mmr: number | null;
  rp: number | null;
  kills: number | null;
  deaths: number | null;
  assists: number | null;
  kd: number | null;
  wins: number | null;
  losses: number | null;
  winRate: number | null;
  headshotPct: number | null;
  matchesPlayed: number | null;
  hoursPlayed: number | null;
  seasonal: SeasonalStats | null;
}

export interface OperatorStats {
  name: string;
  side: OperatorSide;
  role: string;
  iconUrl?: string | null;
  // Nullable: e.g. pick/ban rate are meta stats a free provider may not return.
  pickRate: number | null;
  winRate: number | null;
  banRate: number | null;
  kills: number | null;
  deaths: number | null;
  kd: number | null;
}

/** Static operator roster entry (name, side, role, icon). */
export interface OperatorRosterEntry {
  name: string;
  side: OperatorSide;
  role: string;
  iconUrl: string | null;
}

/** A single global-leaderboard row (top ranked players). */
export interface LeaderboardRow {
  username: string;
  position: number;
  mmr: number | null;
  kd: number | null;
  matchesPlayed: number | null;
}

export interface RankHistory {
  season: string;
  rank: string;
  mmr: number;
  rp?: number;
  kd?: number;
  winRate?: number;
  recordedAt: string; // ISO timestamp
}

/**
 * The contract every data source must implement. Methods may throw
 * `ProviderUnavailableError` / `PlayerNotFoundError`; callers handle these
 * gracefully (fallback provider, stale cache, or graceful UI fallback).
 */
export interface StatsProvider {
  /** Unique key, e.g. "mock", "r6tracker". */
  readonly key: string;
  readonly displayName: string;

  /** Whether this provider is configured & usable in the current environment. */
  isConfigured(): boolean;
  /** Cheap liveness probe used by health monitoring. */
  healthCheck(): Promise<ProviderHealth>;

  getPlayer(username: string, platform: Platform): Promise<Player>;
  getPlayerStats(playerId: string): Promise<PlayerStats>;
  /** May return [] if the provider does not expose operator data. */
  getOperatorStats(playerId: string): Promise<OperatorStats[]>;
  /** May return [] if the provider does not expose rank history. */
  getRankHistory(playerId: string): Promise<RankHistory[]>;

  /** Optional: global leaderboard of top ranked players. Providers that can't
   * supply one simply omit this method. */
  getLeaderboard?(): Promise<LeaderboardRow[]>;

  /** Optional: the full operator roster (names, sides, icons). */
  getOperatorRoster?(): Promise<OperatorRosterEntry[]>;
}

export interface ProviderHealth {
  key: string;
  healthy: boolean;
  latencyMs: number;
  checkedAt: string;
  error?: string;
}

// ── Domain errors ───────────────────────────────────────────────────────
export class ProviderError extends Error {
  constructor(
    message: string,
    public readonly provider: string,
    public readonly code: "UNAVAILABLE" | "NOT_FOUND" | "RATE_LIMITED" | "UNSUPPORTED" | "UNKNOWN" = "UNKNOWN",
  ) {
    super(message);
    this.name = "ProviderError";
  }
}

export class ProviderUnavailableError extends ProviderError {
  constructor(provider: string, detail?: string) {
    super(`Provider "${provider}" is unavailable${detail ? `: ${detail}` : ""}`, provider, "UNAVAILABLE");
    this.name = "ProviderUnavailableError";
  }
}

export class PlayerNotFoundError extends ProviderError {
  constructor(provider: string, username: string) {
    super(`Player "${username}" not found via ${provider}`, provider, "NOT_FOUND");
    this.name = "PlayerNotFoundError";
  }
}

export class UnsupportedOperationError extends ProviderError {
  constructor(provider: string, op: string) {
    super(`Provider "${provider}" does not support ${op}`, provider, "UNSUPPORTED");
    this.name = "UnsupportedOperationError";
  }
}

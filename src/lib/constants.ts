// Centralized configuration constants. Values can be overridden via env.

const num = (v: string | undefined, fallback: number) => {
  const n = v ? Number(v) : NaN;
  return Number.isFinite(n) ? n : fallback;
};

/** Cache TTLs in seconds. */
export const CACHE_TTL = {
  PLAYER: num(process.env.CACHE_TTL_PLAYER, 15 * 60), // 15 min
  PLAYER_STATS: num(process.env.CACHE_TTL_PLAYER, 15 * 60),
  OPERATORS: num(process.env.CACHE_TTL_OPERATORS, 60 * 60), // 1 hour
  RANK_HISTORY: num(process.env.CACHE_TTL_OPERATORS, 60 * 60),
  LEADERBOARD: num(process.env.CACHE_TTL_LEADERBOARD, 30 * 60), // 30 min
  SEARCH: 5 * 60,
} as const;

export const RATE_LIMIT = {
  WINDOW_SECONDS: num(process.env.RATE_LIMIT_WINDOW_SECONDS, 60),
  MAX_REQUESTS: num(process.env.RATE_LIMIT_MAX_REQUESTS, 60),
  // Per-provider budget, kept BELOW the upstream free-tier limit (~38/min for
  // R6Data) so we self-throttle before they hard-block us. The global-operator
  // batch (~27 calls) is cached for hours, so sustained volume stays low.
  PROVIDER_MAX_PER_MINUTE: num(process.env.RATE_LIMIT_PROVIDER_MAX_PER_MINUTE, 35),
  // Abuse detection: block an IP for this long after it trips the limit N times.
  ABUSE_STRIKES: 5,
  ABUSE_BLOCK_SECONDS: 15 * 60,
} as const;

export const SITE = {
  name: process.env.NEXT_PUBLIC_SITE_NAME || "SiegeStats",
  url: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  description:
    "SiegeStats — track Rainbow Six Siege player stats, operators, ranks, and leaderboards across PC, PlayStation, and Xbox.",
  twitter: "@siegestats",
} as const;

export const PLATFORMS = [
  { value: "PC", label: "PC", short: "uplay" },
  { value: "PSN", label: "PlayStation", short: "psn" },
  { value: "XBOX", label: "Xbox", short: "xbl" },
] as const;

// Win rate is intentionally absent: the real leaderboard source doesn't expose
// per-player win rate, so that metric is removed rather than faked.
export const LEADERBOARD_METRICS = [
  { value: "mmr", label: "Highest Ranked" },
  { value: "kd", label: "Highest K/D" },
  { value: "matchesPlayed", label: "Most Matches" },
] as const;

export const PAGE_SIZE = 25;

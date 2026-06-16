import type { OperatorStats, Player, PlayerStats, Platform, RankHistory } from "@/lib/providers/types";
import type { LeaderboardEntry, LeaderboardMetric } from "@/lib/leaderboard-service";
import type { GlobalOperatorStat } from "@/lib/operator-meta-service";

// Browser-side typed client for the SiegeStats API. All UI data flows through
// here — components never call `fetch` directly.

export interface ApiEnvelope<T> {
  ok: boolean;
  data: T;
  meta?: { provider?: string; cacheHit?: boolean; stale?: boolean; available?: boolean; [k: string]: unknown };
  error?: string;
}

async function get<T>(path: string): Promise<ApiEnvelope<T>> {
  const res = await fetch(path, { headers: { Accept: "application/json" } });
  const json = (await res.json()) as ApiEnvelope<T>;
  if (!res.ok || json.ok === false) {
    throw new Error(json.error || `Request failed (${res.status})`);
  }
  return json;
}

export const api = {
  searchPlayer: (username: string, platform: Platform) =>
    get<Player>(`/api/players/search?username=${encodeURIComponent(username)}&platform=${platform}`),

  playerStats: (id: string) => get<PlayerStats>(`/api/players/${encodeURIComponent(id)}`),

  operatorStats: (id: string) => get<OperatorStats[]>(`/api/players/${encodeURIComponent(id)}/operators`),

  globalOperators: (platform = "PC") =>
    get<{ operators: GlobalOperatorStat[]; players: number }>(`/api/operators?platform=${platform}`),

  rankHistory: (id: string) => get<RankHistory[]>(`/api/players/${encodeURIComponent(id)}/rank-history`),

  leaderboard: (params: { metric: LeaderboardMetric; search?: string; page?: number; pageSize?: number }) => {
    const sp = new URLSearchParams();
    sp.set("metric", params.metric);
    if (params.search) sp.set("search", params.search);
    if (params.page) sp.set("page", String(params.page));
    if (params.pageSize) sp.set("pageSize", String(params.pageSize));
    return get<{ entries: LeaderboardEntry[]; total: number; page: number; pageSize: number; available: boolean }>(
      `/api/leaderboards?${sp.toString()}`,
    );
  },

  compare: (a: string, b: string) =>
    get<{
      a: { player: Player; stats: PlayerStats; favorites: string[] };
      b: { player: Player; stats: PlayerStats; favorites: string[] };
    }>(`/api/compare?a=${encodeURIComponent(a)}&b=${encodeURIComponent(b)}`),
};

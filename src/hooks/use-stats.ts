"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api-client";
import type { Platform } from "@/lib/providers/types";
import type { LeaderboardMetric } from "@/lib/leaderboard-service";

export function usePlayerSearch(username: string, platform: Platform, enabled = true) {
  return useQuery({
    queryKey: ["player-search", platform, username.toLowerCase()],
    queryFn: () => api.searchPlayer(username, platform),
    enabled: enabled && username.length >= 2,
  });
}

export function usePlayerStats(playerId: string | undefined) {
  return useQuery({
    queryKey: ["player-stats", playerId],
    queryFn: () => api.playerStats(playerId!),
    enabled: Boolean(playerId),
  });
}

export function useOperatorStats(playerId: string | undefined) {
  return useQuery({
    queryKey: ["operator-stats", playerId],
    queryFn: () => api.operatorStats(playerId!),
    enabled: Boolean(playerId),
  });
}

export function useGlobalOperators(platform = "PC") {
  return useQuery({
    queryKey: ["global-operators", platform],
    queryFn: () => api.globalOperators(platform),
    staleTime: 60 * 60 * 1000,
  });
}

export function useRankHistory(playerId: string | undefined) {
  return useQuery({
    queryKey: ["rank-history", playerId],
    queryFn: () => api.rankHistory(playerId!),
    enabled: Boolean(playerId),
  });
}

export function useLeaderboard(params: {
  metric: LeaderboardMetric;
  search?: string;
  page: number;
  pageSize: number;
}) {
  return useQuery({
    queryKey: ["leaderboard", params],
    queryFn: () => api.leaderboard(params),
    placeholderData: (prev) => prev,
  });
}

export function useCompare(a: string | null, b: string | null) {
  return useQuery({
    queryKey: ["compare", a, b],
    queryFn: () => api.compare(a!, b!),
    enabled: Boolean(a && b),
  });
}

"use client";

import {
  Activity,
  Crosshair,
  Heart,
  Percent,
  Skull,
  Swords,
  Target,
  Timer,
  Trophy,
  Users,
} from "lucide-react";
import { useOperatorStats, usePlayerSearch, usePlayerStats, useRankHistory } from "@/hooks/use-stats";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { StatCard } from "@/components/stat-card";
import { RankBadge } from "@/components/rank-badge";
import { EmptyState } from "@/components/empty-state";
import { OperatorTable } from "@/components/operators/operator-table";
import { RankHistoryChart } from "@/components/charts/rank-history-chart";
import { TrendChart } from "@/components/charts/trend-chart";
import { formatNumber, formatPercent, formatRatio, timeAgo } from "@/lib/utils";
import type { Platform } from "@/lib/providers/types";

export function PlayerProfile({ username, platform }: { username: string; platform: Platform }) {
  const search = usePlayerSearch(username, platform);
  const player = search.data?.data;
  const playerId = player?.id;

  const stats = usePlayerStats(playerId);
  const operators = useOperatorStats(playerId);
  const rankHistory = useRankHistory(playerId);

  if (search.isLoading) return <ProfileSkeleton />;

  if (search.isError || !player) {
    return (
      <EmptyState
        icon={Users}
        title="Player not found"
        description={`We couldn't find "${username}" on ${platform}. Double-check the username and platform.`}
      />
    );
  }

  const s = stats.data?.data;
  const meta = search.data?.meta;
  const ops = operators.data?.data ?? [];
  const history = rankHistory.data?.data ?? [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card className="overflow-hidden">
        <div className="h-24 bg-gradient-to-r from-accent/30 via-accent/10 to-transparent" />
        <CardContent className="-mt-12 flex flex-col gap-4 sm:flex-row sm:items-end">
          <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-2xl border-4 border-background bg-surface-2 text-3xl font-bold text-accent">
            {player.username.slice(0, 2).toUpperCase()}
          </div>
          <div className="flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-bold">{player.username}</h1>
              <Badge variant="secondary">{platform}</Badge>
              {player.level != null && <Badge variant="outline">Level {player.level}</Badge>}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <RankBadge rank={player.currentRank} mmr={player.currentMmr} />
              <span className="text-xs text-muted-foreground">
                Updated {timeAgo(player.lastFetched)} · via {meta?.provider ?? "—"}
                {meta?.stale ? " (cached/offline)" : ""}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="overview">
        <TabsList className="flex-wrap">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="operators">Operators</TabsTrigger>
          <TabsTrigger value="charts">Charts</TabsTrigger>
        </TabsList>

        {/* Overview */}
        <TabsContent value="overview" className="space-y-6">
          {stats.isLoading ? (
            <div className="stat-grid">
              {Array.from({ length: 8 }).map((_, i) => (
                <Skeleton key={i} className="h-24" />
              ))}
            </div>
          ) : s ? (
            <>
              <div className="stat-grid">
                <StatCard label="K/D Ratio" value={formatRatio(s.kd)} icon={Swords} accent />
                <StatCard label="Win Rate" value={formatPercent(s.winRate)} icon={Percent} />
                <StatCard label="Kills" value={formatNumber(s.kills)} icon={Crosshair} />
                <StatCard label="Deaths" value={formatNumber(s.deaths)} icon={Skull} />
                <StatCard label="Assists" value={formatNumber(s.assists)} icon={Heart} />
                <StatCard label="Headshot %" value={formatPercent(s.headshotPct)} icon={Target} />
                <StatCard label="Matches" value={formatNumber(s.matchesPlayed)} icon={Activity} />
                <StatCard
                  label="Hours"
                  value={s.hoursPlayed != null ? formatNumber(Math.round(s.hoursPlayed)) : "—"}
                  icon={Timer}
                />
              </div>

              <div className="grid gap-4 lg:grid-cols-2">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base">
                      <Trophy className="h-4 w-4 text-accent" /> Ranked Summary
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="grid grid-cols-2 gap-4 text-sm">
                    <Info label="Current Rank" value={s.rank ?? "—"} />
                    <Info label="MMR" value={formatNumber(s.mmr)} />
                    <Info label="RP" value={formatNumber(s.rp)} />
                    <Info label="Wins / Losses" value={`${formatNumber(s.wins)} / ${formatNumber(s.losses)}`} />
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Current Season</CardTitle>
                  </CardHeader>
                  <CardContent>
                    {s.seasonal ? (
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <Info label="Season" value={s.seasonal.season} />
                        <Info label="Season Rank" value={s.seasonal.rank ?? "—"} />
                        <Info label="Season K/D" value={formatRatio(s.seasonal.kd)} />
                        <Info label="Season W/L" value={`${formatNumber(s.seasonal.wins)} / ${formatNumber(s.seasonal.losses)}`} />
                        <Info label="Season Win %" value={formatPercent(s.seasonal.winRate)} />
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">No seasonal data from this provider.</p>
                    )}
                  </CardContent>
                </Card>
              </div>
            </>
          ) : (
            <EmptyState title="Statistics unavailable" description="The provider returned no detailed stats for this player." />
          )}
        </TabsContent>

        {/* Operators */}
        <TabsContent value="operators">
          {operators.isLoading ? (
            <Skeleton className="h-96" />
          ) : (
            <OperatorTable operators={ops} />
          )}
        </TabsContent>

        {/* Charts */}
        <TabsContent value="charts" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Rank / MMR History</CardTitle>
            </CardHeader>
            <CardContent>
              {rankHistory.isLoading ? (
                <Skeleton className="h-64" />
              ) : history.length ? (
                <RankHistoryChart data={history} />
              ) : (
                <EmptyState title="No rank history" description="This provider doesn't expose historical rank data." />
              )}
            </CardContent>
          </Card>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">K/D Trend</CardTitle>
              </CardHeader>
              <CardContent>
                {history.length ? (
                  <TrendChart
                    data={history.map((h) => ({ label: h.season, value: h.kd ?? 0 }))}
                    color="hsl(26 100% 50%)"
                  />
                ) : (
                  <p className="text-sm text-muted-foreground">No trend data available.</p>
                )}
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Win Rate Trend</CardTitle>
              </CardHeader>
              <CardContent>
                {history.length ? (
                  <TrendChart
                    data={history.map((h) => ({ label: h.season, value: h.winRate ?? 0 }))}
                    suffix="%"
                  />
                ) : (
                  <p className="text-sm text-muted-foreground">No trend data available.</p>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string | number }) {
  return (
    <div>
      <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="mt-0.5 font-semibold">{value}</p>
    </div>
  );
}

function ProfileSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-40" />
      <div className="stat-grid">
        {Array.from({ length: 8 }).map((_, i) => (
          <Skeleton key={i} className="h-24" />
        ))}
      </div>
    </div>
  );
}

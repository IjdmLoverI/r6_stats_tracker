"use client";

import { useState } from "react";
import { Swords } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/empty-state";
import { RankBadge } from "@/components/rank-badge";
import { CompareRadar } from "@/components/charts/compare-radar";
import { CompareBars } from "@/components/charts/compare-bars";
import { useCompare } from "@/hooks/use-stats";
import { PLATFORMS } from "@/lib/constants";
import { cn, formatNumber, formatPercent, formatRatio } from "@/lib/utils";

type Side = { username: string; platform: string };

function PlayerInput({ label, value, onChange }: { label: string; value: Side; onChange: (s: Side) => void }) {
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">{label}</p>
      <Input
        placeholder="Username"
        value={value.username}
        onChange={(e) => onChange({ ...value, username: e.target.value })}
      />
      <Select
        value={value.platform}
        onChange={(e) => onChange({ ...value, platform: e.target.value })}
        options={PLATFORMS.map((p) => ({ value: p.value, label: p.label }))}
      />
    </div>
  );
}

export function CompareExplorer() {
  const [a, setA] = useState<Side>({ username: "", platform: "PC" });
  const [b, setB] = useState<Side>({ username: "", platform: "PC" });
  const [tokens, setTokens] = useState<{ a: string; b: string } | null>(null);

  const { data, isLoading, isError, error } = useCompare(tokens?.a ?? null, tokens?.b ?? null);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (a.username.trim().length < 2 || b.username.trim().length < 2) return;
    setTokens({ a: `${a.username.trim()}|${a.platform}`, b: `${b.username.trim()}|${b.platform}` });
  }

  const pa = data?.data.a;
  const pb = data?.data.b;

  const metrics =
    pa && pb
      ? [
          { metric: "K/D", a: pa.stats.kd, b: pb.stats.kd },
          { metric: "Win %", a: pa.stats.winRate, b: pb.stats.winRate },
          { metric: "HS %", a: pa.stats.headshotPct, b: pb.stats.headshotPct },
          { metric: "Matches", a: pa.stats.matchesPlayed, b: pb.stats.matchesPlayed },
          { metric: "MMR", a: pa.stats.mmr, b: pb.stats.mmr },
        ]
      : [];

  // Normalize for the radar (0-100 scale per axis) so disparate units compare.
  // Missing stats (null) are treated as 0 for the chart geometry only.
  const radar = metrics.map((m) => {
    const av = m.a ?? 0;
    const bv = m.b ?? 0;
    const max = Math.max(av, bv) || 1;
    return { metric: m.metric, a: Math.round((av / max) * 100), b: Math.round((bv / max) * 100) };
  });

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="p-5">
          <form onSubmit={submit} className="grid items-end gap-4 sm:grid-cols-[1fr_auto_1fr_auto]">
            <PlayerInput label="Player A" value={a} onChange={setA} />
            <div className="hidden justify-center pb-2 sm:flex">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-accent/15 text-accent">
                <Swords className="h-4 w-4" />
              </span>
            </div>
            <PlayerInput label="Player B" value={b} onChange={setB} />
            <Button type="submit" className="sm:mb-0">Compare</Button>
          </form>
        </CardContent>
      </Card>

      {!tokens ? (
        <EmptyState icon={Swords} title="Pick two players" description="Enter two usernames to see a head-to-head breakdown." />
      ) : isLoading ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <Skeleton className="h-80" />
          <Skeleton className="h-80" />
        </div>
      ) : isError || !pa || !pb ? (
        <EmptyState title="Couldn't compare" description={(error as Error)?.message ?? "One of the players wasn't found."} />
      ) : (
        <>
          {/* Headline cards */}
          <div className="grid gap-4 sm:grid-cols-2">
            {[pa, pb].map((p, i) => (
              <Card key={i} className={cn(i === 0 ? "border-accent/40" : "border-sky-500/40")}>
                <CardHeader className="flex-row items-center justify-between space-y-0">
                  <CardTitle className="text-lg">{p.player.username}</CardTitle>
                  <Badge variant="secondary">{p.player.platform}</Badge>
                </CardHeader>
                <CardContent className="space-y-3">
                  <RankBadge rank={p.player.currentRank} mmr={p.player.currentMmr} />
                  <div className="flex flex-wrap gap-1.5">
                    {p.favorites.length ? (
                      p.favorites.map((op) => (
                        <Badge key={op} variant="outline">
                          {op}
                        </Badge>
                      ))
                    ) : (
                      <span className="text-xs text-muted-foreground">No favorite operators</span>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Metric table */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Head-to-Head</CardTitle>
            </CardHeader>
            <CardContent className="divide-y divide-border">
              {metrics.map((m) => {
                const bothPresent = m.a != null && m.b != null;
                const aWins = bothPresent && (m.a as number) >= (m.b as number);
                const bWins = bothPresent && (m.b as number) > (m.a as number);
                const fmt = m.metric === "K/D" ? formatRatio : m.metric.includes("%") ? formatPercent : formatNumber;
                return (
                  <div key={m.metric} className="grid grid-cols-3 items-center py-2.5 text-sm">
                    <span className={cn("text-right font-semibold tabular-nums", aWins && "text-accent")}>{fmt(m.a)}</span>
                    <span className="text-center text-xs uppercase tracking-wide text-muted-foreground">{m.metric}</span>
                    <span className={cn("font-semibold tabular-nums", bWins && "text-sky-400")}>{fmt(m.b)}</span>
                  </div>
                );
              })}
            </CardContent>
          </Card>

          {/* Charts */}
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Radar (normalized)</CardTitle>
              </CardHeader>
              <CardContent>
                <CompareRadar data={radar} nameA={pa.player.username} nameB={pb.player.username} />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Core Metrics</CardTitle>
              </CardHeader>
              <CardContent>
                <CompareBars
                  data={[
                    { metric: "K/D", a: pa.stats.kd ?? 0, b: pb.stats.kd ?? 0 },
                    { metric: "Win %", a: pa.stats.winRate ?? 0, b: pb.stats.winRate ?? 0 },
                    { metric: "HS %", a: pa.stats.headshotPct ?? 0, b: pb.stats.headshotPct ?? 0 },
                  ]}
                  nameA={pa.player.username}
                  nameB={pb.player.username}
                />
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}

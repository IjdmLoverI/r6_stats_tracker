"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Crown, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyState } from "@/components/empty-state";
import { useLeaderboard } from "@/hooks/use-stats";
import { LEADERBOARD_METRICS, PAGE_SIZE } from "@/lib/constants";
import { cn, formatNumber, formatRatio } from "@/lib/utils";
import type { LeaderboardMetric } from "@/lib/leaderboard-service";

export function LeaderboardExplorer() {
  const [metric, setMetric] = useState<LeaderboardMetric>("mmr");
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [page, setPage] = useState(1);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // Simple debounce on the search box.
  function onSearch(v: string) {
    setSearch(v);
    setPage(1);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setDebounced(v), 350);
  }

  const { data, isLoading, isFetching } = useLeaderboard({
    metric,
    search: debounced || undefined,
    page,
    pageSize: PAGE_SIZE,
  });

  const entries = data?.data.entries ?? [];
  const total = data?.data.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const valueLabel = LEADERBOARD_METRICS.find((m) => m.value === metric)?.label ?? "Value";
  const fmtValue = (v: number) => (metric === "kd" ? formatRatio(v) : formatNumber(v));

  return (
    <div className="space-y-5">
      <Card>
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
          <Select
            value={metric}
            onChange={(e) => {
              setMetric(e.target.value as LeaderboardMetric);
              setPage(1);
            }}
            options={LEADERBOARD_METRICS.map((m) => ({ value: m.value, label: m.label }))}
            className="sm:w-52"
          />
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={search} onChange={(e) => onSearch(e.target.value)} placeholder="Search players…" className="pl-9" />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="space-y-2 p-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <Skeleton key={i} className="h-10" />
              ))}
            </div>
          ) : entries.length === 0 ? (
            <div className="p-6">
              <EmptyState
                title={data?.data.available === false ? "Leaderboard unavailable" : "No players found"}
                description={
                  data?.data.available === false
                    ? "The data provider didn't return a global leaderboard. Try again shortly."
                    : "No players match your search."
                }
              />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-16">#</TableHead>
                  <TableHead>Player</TableHead>
                  <TableHead>Rank</TableHead>
                  <TableHead className="text-right">{valueLabel}</TableHead>
                  <TableHead className="hidden text-right sm:table-cell">K/D</TableHead>
                  <TableHead className="hidden text-right md:table-cell">Matches</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className={cn(isFetching && "opacity-60 transition-opacity")}>
                {entries.map((e) => (
                  <TableRow key={e.playerId}>
                    <TableCell>
                      <span className="inline-flex items-center gap-1 font-bold tabular-nums">
                        {e.rank <= 3 && <Crown className={cn("h-4 w-4", e.rank === 1 ? "text-yellow-400" : e.rank === 2 ? "text-slate-300" : "text-amber-600")} />}
                        {e.rank}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Link href={`/player/${e.platform}/${encodeURIComponent(e.username)}`} className="font-medium hover:text-accent">
                        {e.username}
                      </Link>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">{e.rankName}</Badge>
                    </TableCell>
                    <TableCell className="text-right font-bold text-accent tabular-nums">{fmtValue(e.value)}</TableCell>
                    <TableCell className="hidden text-right tabular-nums sm:table-cell">{formatRatio(e.kd)}</TableCell>
                    <TableCell className="hidden text-right tabular-nums text-muted-foreground md:table-cell">{formatNumber(e.matchesPlayed)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>{formatNumber(total)} ranked players</span>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            <ChevronLeft className="h-4 w-4" /> Prev
          </Button>
          <span className="tabular-nums">
            {page} / {totalPages}
          </span>
          <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
            Next <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}

"use client";

import { useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/empty-state";
import { OperatorTable } from "@/components/operators/operator-table";
import { useOperatorStats, usePlayerSearch } from "@/hooks/use-stats";
import { PLATFORMS } from "@/lib/constants";
import type { Platform } from "@/lib/providers/types";

export function OperatorsExplorer() {
  const [input, setInput] = useState("");
  const [platform, setPlatform] = useState<Platform>("PC");
  const [query, setQuery] = useState<{ username: string; platform: Platform } | null>(null);

  const search = usePlayerSearch(query?.username ?? "", query?.platform ?? "PC", Boolean(query));
  const playerId = search.data?.data.id;
  const operators = useOperatorStats(playerId);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const u = input.trim();
    if (u.length >= 2) setQuery({ username: u, platform });
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="p-5">
          <form onSubmit={submit} className="flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Player username…" className="pl-9" />
            </div>
            <Select
              value={platform}
              onChange={(e) => setPlatform(e.target.value as Platform)}
              options={PLATFORMS.map((p) => ({ value: p.value, label: p.label }))}
              className="sm:w-44"
            />
            <Button type="submit">Load Operators</Button>
          </form>
        </CardContent>
      </Card>

      {!query ? (
        <EmptyState
          icon={Search}
          title="Search a player to begin"
          description="Operator statistics are shown per player. Enter a username above to load their full operator breakdown."
        />
      ) : search.isLoading ? (
        <Skeleton className="h-96" />
      ) : search.isError || !playerId ? (
        <EmptyState title="Player not found" description={`No results for "${query.username}" on ${query.platform}.`} />
      ) : (
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">
            Showing operators for{" "}
            <Link href={`/player/${query.platform}/${query.username}`} className="font-medium text-accent hover:underline">
              {search.data?.data.username}
            </Link>
            {operators.data?.meta?.available === false && " — provider returned no operator data."}
          </p>
          {operators.isLoading ? <Skeleton className="h-96" /> : <OperatorTable operators={operators.data?.data ?? []} />}
        </div>
      )}
    </div>
  );
}

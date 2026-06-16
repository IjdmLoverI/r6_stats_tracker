"use client";

import { Globe, Info } from "lucide-react";
import { useGlobalOperators } from "@/hooks/use-stats";
import { OperatorTable } from "./operator-table";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/empty-state";

export function GlobalOperators() {
  const { data, isLoading, isError } = useGlobalOperators("PC");

  if (isLoading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-6 w-72" />
        <Skeleton className="h-96" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <EmptyState
        icon={Globe}
        title="Couldn't load global stats"
        description="The data provider is unavailable right now. Try again shortly."
      />
    );
  }

  const { operators, players } = data.data;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        <Badge variant="default" className="gap-1">
          <Globe className="h-3 w-3" /> Global meta
        </Badge>
        <span>
          Aggregated from the <span className="font-medium text-foreground">top {players}</span> ranked players · live
          via {String(data.meta?.source ?? "provider")}
          {data.meta?.cacheHit ? " (cached)" : ""}
        </span>
      </div>

      <OperatorTable operators={operators} pageSize={15} />

      <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        Win % is activity-weighted across the sample; Pick % is each operator's share of sampled activity. No free R6
        API publishes a true playerbase-wide figure, so this aggregates the largest real sample available — the top
        ranked players — not the entire playerbase. Ban rate isn't exposed by the source, so it shows "—".
      </p>
    </div>
  );
}

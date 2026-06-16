"use client";

import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyState } from "@/components/empty-state";
import { formatPercent, formatRatio, formatNumber, cn } from "@/lib/utils";
import type { OperatorStats } from "@/lib/providers/types";

type SortKey = "name" | "pickRate" | "winRate" | "banRate" | "kd" | "kills";

export function OperatorTable({ operators, pageSize = 12 }: { operators: OperatorStats[]; pageSize?: number }) {
  const [search, setSearch] = useState("");
  const [side, setSide] = useState<"ALL" | "ATTACKER" | "DEFENDER">("ALL");
  const [sort, setSort] = useState<SortKey>("winRate");
  const [dir, setDir] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    let rows = operators;
    if (side !== "ALL") rows = rows.filter((o) => o.side === side);
    if (search) rows = rows.filter((o) => o.name.toLowerCase().includes(search.toLowerCase()));
    rows = [...rows].sort((a, b) => {
      const av = a[sort];
      const bv = b[sort];
      let cmp: number;
      if (typeof av === "string" || typeof bv === "string") {
        cmp = String(av ?? "").localeCompare(String(bv ?? ""));
      } else {
        // Null values (unavailable stats) sort to the bottom.
        cmp = (av ?? Number.NEGATIVE_INFINITY) - (bv ?? Number.NEGATIVE_INFINITY);
      }
      return dir === "asc" ? cmp : -cmp;
    });
    return rows;
  }, [operators, side, search, sort, dir]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const rows = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  function toggleSort(key: SortKey) {
    if (sort === key) setDir((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setSort(key);
      setDir(key === "name" ? "asc" : "desc");
    }
    setPage(1);
  }

  const SortHead = ({ k, label, className }: { k: SortKey; label: string; className?: string }) => (
    <TableHead className={className}>
      <button onClick={() => toggleSort(k)} className="inline-flex items-center gap-1 hover:text-foreground">
        {label}
        {sort === k && (dir === "asc" ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />)}
      </button>
    </TableHead>
  );

  if (!operators.length) {
    return (
      <EmptyState
        title="No operator data available"
        description="The selected statistics provider doesn't expose operator-level data for this player. Other stats are still shown."
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search operators…"
            className="pl-9"
          />
        </div>
        <Select
          value={side}
          onChange={(e) => {
            setSide(e.target.value as typeof side);
            setPage(1);
          }}
          options={[
            { value: "ALL", label: "All sides" },
            { value: "ATTACKER", label: "Attackers" },
            { value: "DEFENDER", label: "Defenders" },
          ]}
          className="sm:w-44"
        />
      </div>

      <div className="rounded-xl border border-border">
        <Table>
          <TableHeader>
            <TableRow>
              <SortHead k="name" label="Operator" />
              <TableHead>Side / Role</TableHead>
              <SortHead k="pickRate" label="Pick %" className="text-right" />
              <SortHead k="winRate" label="Win %" className="text-right" />
              <SortHead k="banRate" label="Ban %" className="text-right" />
              <SortHead k="kd" label="K/D" className="text-right" />
              <SortHead k="kills" label="Kills" className="text-right" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((o) => (
              <TableRow key={o.name}>
                <TableCell className="font-medium">
                  <span className="inline-flex items-center gap-2.5">
                    {o.iconUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={o.iconUrl}
                        alt=""
                        width={28}
                        height={28}
                        loading="lazy"
                        className="h-7 w-7 shrink-0 object-contain"
                      />
                    ) : (
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center bg-surface-2 font-display text-xs text-muted-foreground">
                        {o.name.slice(0, 2).toUpperCase()}
                      </span>
                    )}
                    <span>{o.name}</span>
                  </span>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <Badge variant={o.side === "ATTACKER" ? "attacker" : "defender"}>
                      {o.side === "ATTACKER" ? "ATK" : "DEF"}
                    </Badge>
                    <span className="text-xs text-muted-foreground">{o.role}</span>
                  </div>
                </TableCell>
                <TableCell className="text-right tabular-nums">{formatPercent(o.pickRate)}</TableCell>
                <TableCell
                  className={cn(
                    "text-right tabular-nums",
                    o.winRate == null ? "" : o.winRate >= 50 ? "text-success" : "text-danger",
                  )}
                >
                  {formatPercent(o.winRate)}
                </TableCell>
                <TableCell className="text-right tabular-nums">{formatPercent(o.banRate)}</TableCell>
                <TableCell className="text-right font-semibold tabular-nums">{formatRatio(o.kd)}</TableCell>
                <TableCell className="text-right tabular-nums text-muted-foreground">{formatNumber(o.kills)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>
          {filtered.length} operator{filtered.length === 1 ? "" : "s"} · page {safePage}/{totalPages}
        </span>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" disabled={safePage <= 1} onClick={() => setPage((p) => p - 1)}>
            <ChevronLeft className="h-4 w-4" /> Prev
          </Button>
          <Button variant="outline" size="sm" disabled={safePage >= totalPages} onClick={() => setPage((p) => p + 1)}>
            Next <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}

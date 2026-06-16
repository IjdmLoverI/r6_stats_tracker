import { Shield } from "lucide-react";
import { cn } from "@/lib/utils";

// Maps a rank name to a representative color for quick visual scanning.
function rankColor(rank: string | null | undefined): string {
  const r = (rank ?? "").toLowerCase();
  if (r.includes("champion")) return "text-fuchsia-400";
  if (r.includes("diamond")) return "text-cyan-300";
  if (r.includes("emerald")) return "text-emerald-400";
  if (r.includes("platinum")) return "text-teal-300";
  if (r.includes("gold")) return "text-yellow-400";
  if (r.includes("silver")) return "text-slate-300";
  if (r.includes("bronze")) return "text-amber-600";
  if (r.includes("copper")) return "text-orange-700";
  return "text-muted-foreground";
}

export function RankBadge({ rank, mmr, className }: { rank: string | null | undefined; mmr?: number | null; className?: string }) {
  return (
    <div className={cn("inline-flex items-center gap-2 rounded-lg border border-border bg-surface-2 px-3 py-1.5", className)}>
      <Shield className={cn("h-4 w-4", rankColor(rank))} />
      <span className={cn("text-sm font-semibold", rankColor(rank))}>{rank ?? "Unranked"}</span>
      {mmr != null && <span className="text-xs text-muted-foreground">{mmr} MMR</span>}
    </div>
  );
}

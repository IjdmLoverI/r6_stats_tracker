import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export function StatCard({
  label,
  value,
  icon: Icon,
  hint,
  accent = false,
  className,
}: {
  label: string;
  value: string | number;
  icon?: LucideIcon;
  hint?: string;
  accent?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "bracket-corner border border-border border-l-2 border-l-accent bg-card p-4 transition-colors hover:border-accent/40",
        accent && "bg-accent/5",
        className,
      )}
    >
      <div className="flex items-center justify-between">
        <p className="label text-[0.66rem]">{label}</p>
        {Icon && <Icon className={cn("h-4 w-4", accent ? "text-accent" : "text-muted-foreground")} />}
      </div>
      <p className={cn("mt-2 font-display text-3xl font-bold tabular-nums", accent ? "text-accent" : "text-foreground")}>
        {value}
      </p>
      {hint && <p className="mt-1 text-[0.66rem] uppercase tracking-[0.08em] text-cold">{hint}</p>}
    </div>
  );
}

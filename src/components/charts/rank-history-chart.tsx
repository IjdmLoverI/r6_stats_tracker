"use client";

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { RankHistory } from "@/lib/providers/types";

export function RankHistoryChart({ data }: { data: RankHistory[] }) {
  if (!data.length) return null;
  const chart = data.map((d) => ({ season: d.season, mmr: d.mmr, rank: d.rank }));

  return (
    <ResponsiveContainer width="100%" height={280}>
      <AreaChart data={chart} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
        <defs>
          <linearGradient id="mmrFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="hsl(26 100% 50%)" stopOpacity={0.5} />
            <stop offset="100%" stopColor="hsl(26 100% 50%)" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="hsl(218 14% 20%)" vertical={false} />
        <XAxis dataKey="season" stroke="hsl(220 9% 64%)" fontSize={12} tickLine={false} axisLine={false} />
        <YAxis stroke="hsl(220 9% 64%)" fontSize={12} tickLine={false} axisLine={false} width={48} />
        <Tooltip
          contentStyle={{
            background: "hsl(217 16% 11%)",
            border: "1px solid hsl(218 14% 20%)",
            borderRadius: 8,
            color: "#fff",
          }}
          formatter={(value: number, _name: unknown, item: { payload?: { rank?: string } }) =>
            [`${value} MMR · ${item?.payload?.rank ?? ""}`, "Rating"] as [string, string]
          }
        />
        <Area type="monotone" dataKey="mmr" stroke="hsl(26 100% 50%)" strokeWidth={2.5} fill="url(#mmrFill)" />
      </AreaChart>
    </ResponsiveContainer>
  );
}

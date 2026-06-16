"use client";

import { PolarAngleAxis, PolarGrid, Radar, RadarChart, ResponsiveContainer, Legend, Tooltip } from "recharts";

export interface RadarRow {
  metric: string;
  a: number;
  b: number;
}

export function CompareRadar({ data, nameA, nameB }: { data: RadarRow[]; nameA: string; nameB: string }) {
  return (
    <ResponsiveContainer width="100%" height={340}>
      <RadarChart data={data} outerRadius="72%">
        <PolarGrid stroke="hsl(218 14% 22%)" />
        <PolarAngleAxis dataKey="metric" tick={{ fill: "hsl(220 9% 70%)", fontSize: 12 }} />
        <Tooltip
          contentStyle={{
            background: "hsl(217 16% 11%)",
            border: "1px solid hsl(218 14% 20%)",
            borderRadius: 8,
            color: "#fff",
          }}
        />
        <Legend />
        <Radar name={nameA} dataKey="a" stroke="hsl(26 100% 50%)" fill="hsl(26 100% 50%)" fillOpacity={0.35} />
        <Radar name={nameB} dataKey="b" stroke="hsl(199 89% 55%)" fill="hsl(199 89% 55%)" fillOpacity={0.3} />
      </RadarChart>
    </ResponsiveContainer>
  );
}

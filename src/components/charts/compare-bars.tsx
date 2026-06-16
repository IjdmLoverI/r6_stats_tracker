"use client";

import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export interface BarRow {
  metric: string;
  a: number;
  b: number;
}

export function CompareBars({ data, nameA, nameB }: { data: BarRow[]; nameA: string; nameB: string }) {
  return (
    <ResponsiveContainer width="100%" height={320}>
      <BarChart data={data} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="hsl(218 14% 20%)" vertical={false} />
        <XAxis dataKey="metric" stroke="hsl(220 9% 64%)" fontSize={12} tickLine={false} axisLine={false} />
        <YAxis stroke="hsl(220 9% 64%)" fontSize={12} tickLine={false} axisLine={false} width={44} />
        <Tooltip
          cursor={{ fill: "hsl(218 15% 14% / 0.5)" }}
          contentStyle={{
            background: "hsl(217 16% 11%)",
            border: "1px solid hsl(218 14% 20%)",
            borderRadius: 8,
            color: "#fff",
          }}
        />
        <Legend />
        <Bar name={nameA} dataKey="a" fill="hsl(26 100% 50%)" radius={[4, 4, 0, 0]} />
        <Bar name={nameB} dataKey="b" fill="hsl(199 89% 55%)" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

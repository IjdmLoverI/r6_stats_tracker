"use client";

import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

interface TrendPoint {
  label: string;
  value: number;
}

export function TrendChart({
  data,
  color = "hsl(142 70% 45%)",
  suffix = "",
  height = 240,
}: {
  data: TrendPoint[];
  color?: string;
  suffix?: string;
  height?: number;
}) {
  if (!data.length) return null;
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="hsl(218 14% 20%)" vertical={false} />
        <XAxis dataKey="label" stroke="hsl(220 9% 64%)" fontSize={12} tickLine={false} axisLine={false} />
        <YAxis stroke="hsl(220 9% 64%)" fontSize={12} tickLine={false} axisLine={false} width={48} domain={["auto", "auto"]} />
        <Tooltip
          contentStyle={{
            background: "hsl(217 16% 11%)",
            border: "1px solid hsl(218 14% 20%)",
            borderRadius: 8,
            color: "#fff",
          }}
          formatter={(value: number) => [`${value}${suffix}`, ""]}
        />
        <Line type="monotone" dataKey="value" stroke={color} strokeWidth={2.5} dot={{ r: 3, fill: color }} activeDot={{ r: 5 }} />
      </LineChart>
    </ResponsiveContainer>
  );
}

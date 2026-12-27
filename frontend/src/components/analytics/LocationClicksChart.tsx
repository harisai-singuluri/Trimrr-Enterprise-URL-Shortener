"use client";

import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type {ClickRecord} from "@/types/click";

interface LocationClicksChartProps {
  clicks: ClickRecord[];
}

export function LocationClicksChart({clicks}: LocationClicksChartProps) {
  const countsByCity = clicks.reduce<Record<string, number>>((acc, item) => {
    const city = item.city || "Unknown";
    acc[city] = (acc[city] ?? 0) + 1;
    return acc;
  }, {});

  const data = Object.entries(countsByCity)
    .map(([city, visits]) => ({city, visits}))
    .slice(0, 6);

  return (
    <div className="h-[280px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis dataKey="city" stroke="#64748B" fontSize={12} />
          <YAxis allowDecimals={false} stroke="#64748B" fontSize={12} />
          <Tooltip
            contentStyle={{
              borderRadius: "0.75rem",
              borderColor: "#E2E8F0",
              fontSize: "12px",
            }}
          />
          <Legend />
          <Line
            type="monotone"
            dataKey="visits"
            name="Visits"
            stroke="#4F46E5"
            strokeWidth={2.5}
            dot={{r: 4, fill: "#4F46E5"}}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

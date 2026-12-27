"use client";

import {Cell, Pie, PieChart, ResponsiveContainer, Tooltip} from "recharts";
import type {ClickRecord} from "@/types/click";

const DEVICE_COLORS = ["#4F46E5", "#10B981", "#F59E0B", "#EC4899"];

interface DeviceBreakdownChartProps {
  clicks: ClickRecord[];
}

export function DeviceBreakdownChart({clicks}: DeviceBreakdownChartProps) {
  const counts = clicks.reduce<Record<string, number>>((acc, item) => {
    const device = item.device || "desktop";
    acc[device] = (acc[device] ?? 0) + 1;
    return acc;
  }, {});

  const data = Object.entries(counts).map(([device, count]) => ({
    device,
    count,
  }));

  return (
    <div className="h-[280px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="count"
            nameKey="device"
            cx="50%"
            cy="50%"
            outerRadius={95}
            labelLine={false}
            label={({device, percent}) =>
              `${device}: ${(Number(percent || 0) * 100).toFixed(0)}%`
            }
          >
            {data.map((entry, idx) => (
              <Cell
                key={entry.device}
                fill={DEVICE_COLORS[idx % DEVICE_COLORS.length]}
              />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{
              borderRadius: "0.75rem",
              borderColor: "#E2E8F0",
              fontSize: "12px",
            }}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

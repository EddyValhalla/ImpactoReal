"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChartFrame } from "@/components/charts/chart-frame";
import type { ClientWithMetrics } from "@/lib/metrics";

interface HoursBarChartProps {
  clients: ClientWithMetrics[];
}

export function HoursBarChart({ clients }: HoursBarChartProps) {
  const data = clients
    .slice()
    .sort((a, b) => b.monthlyHoursSaved - a.monthlyHoursSaved)
    .map((client) => ({
      id: client.id,
      name: client.company,
      hours: client.monthlyHoursSaved,
    }));

  const height = Math.max(200, data.length * 52);

  return (
    <ChartFrame height={height}>
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 20, left: 12, bottom: 4 }}>
          <CartesianGrid stroke="var(--ir-line)" strokeDasharray="3 3" horizontal={false} />
          <XAxis
            type="number"
            stroke="var(--ir-muted)"
            tick={{ fill: "var(--ir-muted)", fontSize: 12 }}
            tickLine={false}
            axisLine={{ stroke: "var(--ir-line)" }}
            unit="h"
          />
          <YAxis
            type="category"
            dataKey="name"
            width={170}
            stroke="var(--ir-muted)"
            tick={{ fill: "var(--ir-text)", fontSize: 12 }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            cursor={{ fill: "var(--ir-surface-2)", opacity: 0.5 }}
            contentStyle={{
              backgroundColor: "var(--ir-graphite)",
              borderColor: "var(--ir-line)",
              borderRadius: "8px",
              color: "var(--ir-text)",
              fontSize: "13px",
            }}
            formatter={(value) => [`${value}h / mês`, "Horas economizadas"]}
          />
          <Bar dataKey="hours" name="Horas/mês" radius={[0, 4, 4, 0]} maxBarSize={26} isAnimationActive={false}>
            {data.map((entry, index) => (
              <Cell
                key={entry.id}
                fill={index === 0 ? "var(--ir-lime)" : "var(--ir-chumbo)"}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}

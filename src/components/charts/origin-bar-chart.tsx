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
import type { OriginBreakdown } from "@/lib/metrics";

interface OriginBarChartProps {
  data: OriginBreakdown[];
}

export function OriginBarChart({ data }: OriginBarChartProps) {
  return (
    <ChartFrame height={240}>
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <BarChart data={data} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
          <CartesianGrid stroke="var(--ir-line)" strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey="label"
            stroke="var(--ir-muted)"
            tick={{ fill: "var(--ir-muted)", fontSize: 12 }}
            tickLine={false}
            axisLine={{ stroke: "var(--ir-line)" }}
          />
          <YAxis
            allowDecimals={false}
            stroke="var(--ir-muted)"
            tick={{ fill: "var(--ir-muted)", fontSize: 12 }}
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
            labelStyle={{ color: "var(--ir-muted)", marginBottom: "4px" }}
          />
          <Bar dataKey="count" name="Leads" radius={[4, 4, 0, 0]} maxBarSize={36} isAnimationActive={false}>
            {data.map((entry, index) => (
              <Cell
                key={entry.origin}
                fill={index === 0 ? "var(--ir-lime)" : "var(--ir-chumbo)"}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}

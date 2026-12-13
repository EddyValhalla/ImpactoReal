"use client";

import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChartFrame } from "@/components/charts/chart-frame";
import { formatCompactCurrency, formatCurrency } from "@/lib/format";
import type { MonthlyFinancialPoint } from "@/lib/metrics";

interface RevenueCostChartProps {
  data: MonthlyFinancialPoint[];
}

export function RevenueCostChart({ data }: RevenueCostChartProps) {
  return (
    <ChartFrame height={280}>
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <ComposedChart data={data} margin={{ top: 8, right: 16, left: 4, bottom: 0 }}>
          <CartesianGrid stroke="var(--ir-line)" strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey="label"
            stroke="var(--ir-muted)"
            tick={{ fill: "var(--ir-muted)", fontSize: 12 }}
            tickLine={false}
            axisLine={{ stroke: "var(--ir-line)" }}
          />
          <YAxis
            stroke="var(--ir-muted)"
            tick={{ fill: "var(--ir-muted)", fontSize: 12 }}
            tickLine={false}
            axisLine={false}
            tickFormatter={(value: number) => formatCompactCurrency(value)}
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
            formatter={(value) => formatCurrency(Number(value ?? 0))}
          />
          <Bar
            dataKey="recurring"
            stackId="revenue"
            name="Receita recorrente"
            fill="var(--ir-muted)"
            maxBarSize={36}
            isAnimationActive={false}
          />
          <Bar
            dataKey="project"
            stackId="revenue"
            name="Receita de projeto"
            fill="var(--ir-chumbo)"
            radius={[4, 4, 0, 0]}
            maxBarSize={36}
            isAnimationActive={false}
          />
          <Line
            type="monotone"
            dataKey="costs"
            name="Custos"
            stroke="var(--ir-danger)"
            strokeWidth={2.5}
            dot={{ r: 3.5, fill: "var(--ir-danger)", strokeWidth: 0 }}
            activeDot={{ r: 5, fill: "var(--ir-danger)", stroke: "var(--ir-void)", strokeWidth: 2 }}
            isAnimationActive={false}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}

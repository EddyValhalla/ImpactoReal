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
import type { LeadsClosingsPoint } from "@/lib/metrics";

interface LeadsClosingsChartProps {
  data: LeadsClosingsPoint[];
}

export function LeadsClosingsChart({ data }: LeadsClosingsChartProps) {
  return (
    <ChartFrame height={260}>
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <ComposedChart data={data} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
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
          <Bar
            dataKey="leads"
            name="Leads recebidos"
            fill="var(--ir-chumbo)"
            radius={[4, 4, 0, 0]}
            maxBarSize={36}
            isAnimationActive={false}
          />
          <Line
            type="monotone"
            dataKey="closings"
            name="Fechamentos"
            stroke="var(--ir-lime)"
            strokeWidth={2.5}
            dot={{ r: 3.5, fill: "var(--ir-lime)", strokeWidth: 0 }}
            activeDot={{ r: 5, fill: "var(--ir-lime)", stroke: "var(--ir-void)", strokeWidth: 2 }}
            isAnimationActive={false}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}

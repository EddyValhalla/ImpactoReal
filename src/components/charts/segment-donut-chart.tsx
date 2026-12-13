"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { ChartFrame } from "@/components/charts/chart-frame";
import { formatPercent } from "@/lib/format";
import type { SegmentBreakdown } from "@/lib/metrics";

interface SegmentDonutChartProps {
  data: SegmentBreakdown[];
}

/** Monochromatic brand scale — zero rainbow colors. */
const SLICE_TOKENS = [
  "var(--ir-text)",
  "var(--ir-muted)",
  "var(--ir-chumbo)",
  "var(--ir-line)",
  "var(--ir-surface-2)",
] as const;

export function SegmentDonutChart({ data }: SegmentDonutChartProps) {
  return (
    <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-2">
      <ChartFrame height={200}>
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <PieChart>
            <Pie
              data={data}
              dataKey="count"
              nameKey="label"
              innerRadius={52}
              outerRadius={80}
              paddingAngle={2}
              stroke="var(--ir-surface)"
              strokeWidth={2}
              isAnimationActive={false}
            >
              {data.map((entry, index) => (
                <Cell
                  key={entry.segment}
                  fill={SLICE_TOKENS[index % SLICE_TOKENS.length]}
                />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{
                backgroundColor: "var(--ir-graphite)",
                borderColor: "var(--ir-line)",
                borderRadius: "8px",
                color: "var(--ir-text)",
                fontSize: "13px",
              }}
            />
          </PieChart>
        </ResponsiveContainer>
      </ChartFrame>

      <ul className="space-y-2.5">
        {data.map((item, index) => (
          <li key={item.segment} className="flex items-center justify-between gap-2 text-13">
            <span className="flex items-center gap-2 text-fg">
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 shrink-0 rounded-pill border border-line"
                style={{ backgroundColor: SLICE_TOKENS[index % SLICE_TOKENS.length] }}
              />
              {item.label}
            </span>
            <span className="font-medium text-muted tabular-nums">
              {item.count} ({formatPercent(item.share, 0)})
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

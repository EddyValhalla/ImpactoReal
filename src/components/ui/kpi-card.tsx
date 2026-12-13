import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { Card, SectionLabel } from "@/components/ui/card";
import { cn } from "@/lib/cn";
import { formatSignedPercent } from "@/lib/format";

interface KpiCardProps {
  label: string;
  value: string;
  deltaPercent: number | null;
  comparisonLabel?: string;
  /** Reserve accent={true} for at most 1 key KPI per viewport. */
  accent?: boolean;
  /** Set true when lower values are better (e.g., costs). */
  invertTrend?: boolean;
}

export function KpiCard({
  label,
  value,
  deltaPercent,
  comparisonLabel = "vs. período anterior",
  accent = false,
  invertTrend = false,
}: KpiCardProps) {
  const isPositive = deltaPercent !== null && (invertTrend ? deltaPercent < 0 : deltaPercent > 0);
  const isNegative = deltaPercent !== null && (invertTrend ? deltaPercent > 0 : deltaPercent < 0);

  const trendTone = isPositive ? "text-positive" : isNegative ? "text-danger" : "text-muted";
  const TrendIcon =
    deltaPercent === null || deltaPercent === 0
      ? Minus
      : deltaPercent > 0
        ? ArrowUpRight
        : ArrowDownRight;

  return (
    <Card className="ir-enter flex flex-col justify-between gap-3 p-5 hover:-translate-y-0.5">
      <SectionLabel>{label}</SectionLabel>
      <p
        className={cn(
          "text-32 font-bold leading-none tracking-[-0.03em] tabular-nums",
          accent ? "text-lime" : "text-fg",
        )}
      >
        {value}
      </p>
      <div className="flex items-center gap-1.5 text-12">
        <span className={cn("inline-flex items-center gap-0.5 font-medium tabular-nums", trendTone)}>
          <TrendIcon aria-hidden="true" className="h-3.5 w-3.5" />
          {formatSignedPercent(deltaPercent)}
        </span>
        <span className="text-muted">{comparisonLabel}</span>
      </div>
    </Card>
  );
}

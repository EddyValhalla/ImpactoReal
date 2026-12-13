import { ArrowRight } from "lucide-react";
import { formatPercent } from "@/lib/format";
import type { FunnelStep } from "@/lib/metrics";

interface SalesFunnelProps {
  steps: FunnelStep[];
}

/** Horizontal 4-stage sales funnel with step-to-step pass rates. */
export function SalesFunnel({ steps }: SalesFunnelProps) {
  const maxCount = Math.max(1, steps[0]?.count ?? 0);

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {steps.map((step, index) => {
        const widthPct = Math.max(6, Math.round((step.count / maxCount) * 100));
        return (
          <div
            key={step.id}
            className="relative flex flex-col justify-between gap-3 rounded-control border border-line bg-graphite p-4"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="ir-label">{step.label}</span>
              {index > 0 && (
                <span className="inline-flex items-center gap-1 text-12 font-medium text-muted tabular-nums">
                  <ArrowRight aria-hidden="true" className="h-3 w-3" />
                  {formatPercent(step.passRate, 0)}
                </span>
              )}
            </div>
            <p className="text-24 font-bold leading-none tracking-[-0.02em] text-fg tabular-nums">
              {step.count}
            </p>
            <div className="h-1.5 w-full overflow-hidden rounded-pill bg-surface-2">
              <div
                className="h-full rounded-pill bg-chumbo transition-[width] duration-200 ease-out"
                style={{ width: `${widthPct}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

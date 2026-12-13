import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export type Tone = "neutral" | "positive" | "danger" | "warn";

const TONES: Record<Tone, string> = {
  neutral: "border-line bg-surface-2 text-muted",
  positive: "border-positive/30 bg-positive/10 text-positive",
  danger: "border-danger/30 bg-danger/10 text-danger",
  warn: "border-warn/30 bg-warn/10 text-warn",
};

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: Tone;
}

export function Badge({ tone = "neutral", className, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-pill border px-2 py-0.5 text-12 font-medium",
        TONES[tone],
        className,
      )}
      {...props}
    />
  );
}

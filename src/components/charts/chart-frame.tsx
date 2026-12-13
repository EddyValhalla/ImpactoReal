"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/cn";

interface ChartFrameProps {
  height?: number;
  className?: string;
  children: ReactNode;
}

/**
 * Delays Recharts ResponsiveContainer mount until client hydration so SSR and
 * jsdom never emit zero-dimension warnings.
 */
export function ChartFrame({ height = 260, className, children }: ChartFrameProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <div className={cn("w-full min-w-0", className)} style={{ height }}>
      {mounted ? children : <Skeleton className="h-full w-full" />}
    </div>
  );
}

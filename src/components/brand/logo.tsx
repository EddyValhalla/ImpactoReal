import { cn } from "@/lib/cn";

interface LogoMarkProps {
  className?: string;
}

/** Arrow symbol rebuilt as SVG from the brand logo (lime + graphite facet). */
export function LogoSymbol({ className }: LogoMarkProps) {
  return (
    <svg
      viewBox="360 278 320 304"
      role="img"
      aria-label="Símbolo Impacto Real"
      className={cn("shrink-0", className)}
    >
      <polygon points="452,341 676,282 614,333 535,363" fill="var(--ir-lime)" />
      <polygon points="676,282 572,578 505,461 614,333" fill="var(--ir-lime)" />
      <polygon points="380,447 535,363 614,333 485,458" fill="var(--ir-chumbo)" />
      <polygon points="365,579 488,460 496,525" fill="var(--ir-lime)" />
    </svg>
  );
}

interface LogoProps extends LogoMarkProps {
  showWordmark?: boolean;
}

/** Symbol + white wordmark. Height capped at 28px. */
export function Logo({ showWordmark = true, className }: LogoProps) {
  return (
    <div className={cn("flex h-7 items-center gap-2.5", className)}>
      <LogoSymbol className="h-7 w-7" />
      {showWordmark && (
        <span className="text-16 leading-none tracking-[-0.02em] text-fg">
          <span className="font-extrabold">IMPACTO</span> <span className="font-normal">REAL</span>
        </span>
      )}
    </div>
  );
}

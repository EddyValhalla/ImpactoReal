import { cn } from "@/lib/cn";

interface LogoMarkProps {
  className?: string;
}

/** Real cropped symbol from public/brand/logo_impacto_real.png (never redrawn). */
export function LogoSymbol({ className }: LogoMarkProps) {
  return (
    <img
      src="/brand/logo-symbol.png"
      alt="Símbolo Impacto Real"
      width={28}
      height={28}
      decoding="async"
      className={cn("h-7 w-7 shrink-0 object-contain select-none", className)}
    />
  );
}

interface LogoProps extends LogoMarkProps {
  showWordmark?: boolean;
}

/** Symbol + white wordmark. Height capped at 28px, no shadow, no distortion. */
export function Logo({ showWordmark = true, className }: LogoProps) {
  return (
    <div className={cn("flex h-7 items-center gap-2.5", className)}>
      <LogoSymbol />
      {showWordmark && (
        <span className="text-16 leading-none tracking-[-0.02em] text-fg">
          <span className="font-extrabold">IMPACTO</span> <span className="font-normal">REAL</span>
        </span>
      )}
    </div>
  );
}

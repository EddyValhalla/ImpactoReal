import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

type Variant = "primary" | "secondary" | "ghost";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
}

const VARIANTS: Record<Variant, string> = {
  // Lime CTA: reserved for a single primary action per screen.
  primary: "bg-lime text-void hover:bg-lime-dim active:bg-lime-dim font-semibold",
  secondary: "border border-line bg-surface-2 text-fg hover:border-chumbo hover:bg-chumbo",
  ghost: "text-muted hover:bg-surface-2 hover:text-fg",
};

export function Button({ variant = "secondary", className, type = "button", ...props }: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex h-9 items-center justify-center gap-2 rounded-control px-4 text-14",
        "transition-colors duration-150 ease-out disabled:pointer-events-none disabled:opacity-50",
        VARIANTS[variant],
        className,
      )}
      {...props}
    />
  );
}

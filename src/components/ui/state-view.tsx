import type { ReactNode } from "react";
import { AlertTriangle, Inbox, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";

interface StateViewProps {
  kind: "empty" | "error";
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  icon?: LucideIcon;
  children?: ReactNode;
  className?: string;
}

/** Empty / error state with a useful message and an optional suggested action. */
export function StateView({
  kind,
  title,
  description,
  actionLabel,
  onAction,
  icon,
  children,
  className,
}: StateViewProps) {
  const Icon = icon ?? (kind === "error" ? AlertTriangle : Inbox);
  return (
    <div
      role={kind === "error" ? "alert" : "status"}
      className={cn(
        "flex flex-col items-center justify-center gap-3 rounded-card border border-dashed border-line px-6 py-12 text-center",
        className,
      )}
    >
      <Icon aria-hidden="true" className={cn("h-6 w-6", kind === "error" ? "text-danger" : "text-muted")} />
      <div className="space-y-1">
        <p className="text-16 font-semibold tracking-[-0.02em]">{title}</p>
        <p className="max-w-md text-14 text-muted">{description}</p>
      </div>
      {actionLabel && onAction && (
        <Button variant="secondary" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
      {children}
    </div>
  );
}

import type { HTMLAttributes, TdHTMLAttributes, ThHTMLAttributes } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { cn } from "@/lib/cn";

export function DataTableWrapper({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "w-full overflow-x-auto rounded-card border border-line bg-surface shadow-card",
        className,
      )}
      {...props}
    />
  );
}

export function Table({ className, ...props }: HTMLAttributes<HTMLTableElement>) {
  return <table className={cn("w-full border-collapse text-left text-14", className)} {...props} />;
}

export function TableHead({ className, ...props }: HTMLAttributes<HTMLTableSectionElement>) {
  return <thead className={cn("border-b border-line bg-graphite", className)} {...props} />;
}

export function TableBody({ className, ...props }: HTMLAttributes<HTMLTableSectionElement>) {
  return <tbody className={cn("divide-y divide-line", className)} {...props} />;
}

export function TableFooter({ className, ...props }: HTMLAttributes<HTMLTableSectionElement>) {
  return (
    <tfoot
      className={cn("border-t border-chumbo bg-graphite font-semibold text-fg", className)}
      {...props}
    />
  );
}

export function TableRow({ className, ...props }: HTMLAttributes<HTMLTableRowElement>) {
  return (
    <tr
      className={cn("transition-colors duration-150 hover:bg-surface-2/70", className)}
      {...props}
    />
  );
}

interface TableHeaderCellProps extends ThHTMLAttributes<HTMLTableCellElement> {
  stickyFirst?: boolean;
  align?: "left" | "right";
  sortDirection?: "asc" | "desc" | null;
  onSort?: () => void;
}

export function TableHeaderCell({
  stickyFirst = false,
  align = "left",
  sortDirection,
  onSort,
  className,
  children,
  ...props
}: TableHeaderCellProps) {
  const ariaSort =
    sortDirection === "asc"
      ? "ascending"
      : sortDirection === "desc"
        ? "descending"
        : onSort
          ? "none"
          : undefined;

  return (
    <th
      scope="col"
      aria-sort={ariaSort}
      className={cn(
        "whitespace-nowrap px-4 py-3 text-12 font-medium tracking-[0.1em] uppercase text-muted",
        align === "right" && "text-right",
        stickyFirst && "sticky left-0 z-20 border-r border-line bg-graphite md:static md:border-r-0",
        className,
      )}
      {...props}
    >
      {onSort ? (
        <button
          type="button"
          onClick={onSort}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-control py-0.5 text-12 font-medium tracking-[0.1em] uppercase text-muted transition-colors hover:text-fg",
            align === "right" && "ml-auto flex-row-reverse",
          )}
        >
          <span>{children}</span>
          {sortDirection === "asc" ? (
            <ArrowUp aria-hidden="true" className="h-3.5 w-3.5 text-lime" />
          ) : sortDirection === "desc" ? (
            <ArrowDown aria-hidden="true" className="h-3.5 w-3.5 text-lime" />
          ) : (
            <ArrowUpDown aria-hidden="true" className="h-3.5 w-3.5 opacity-60" />
          )}
        </button>
      ) : (
        children
      )}
    </th>
  );
}

interface TableCellProps extends TdHTMLAttributes<HTMLTableCellElement> {
  stickyFirst?: boolean;
  align?: "left" | "right";
}

export function TableCell({
  stickyFirst = false,
  align = "left",
  className,
  ...props
}: TableCellProps) {
  return (
    <td
      className={cn(
        "whitespace-nowrap px-4 py-3 text-14 text-fg",
        align === "right" && "text-right tabular-nums",
        stickyFirst && "sticky left-0 z-10 border-r border-line bg-surface font-medium md:static md:border-r-0 md:bg-transparent",
        className,
      )}
      {...props}
    />
  );
}

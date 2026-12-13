"use client";

import { useEffect, useRef } from "react";
import { PanelLeftClose, PanelLeftOpen, X } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { BRAND_SLOGAN, NAV_ITEMS, type ModuleId } from "@/lib/navigation";
import { cn } from "@/lib/cn";

interface NavListProps {
  active: ModuleId;
  collapsed: boolean;
  onNavigate: (id: ModuleId) => void;
}

function NavList({ active, collapsed, onNavigate }: NavListProps) {
  return (
    <nav aria-label="Navegação principal" className="flex-1 px-3 py-4">
      <ul className="space-y-1">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const isActive = id === active;
          return (
            <li key={id}>
              <button
                type="button"
                onClick={() => onNavigate(id)}
                aria-current={isActive ? "page" : undefined}
                title={collapsed ? label : undefined}
                className={cn(
                  "flex h-10 w-full items-center gap-3 rounded-control px-3 text-14 font-medium",
                  "transition-colors duration-150 ease-out",
                  collapsed && "justify-center px-0",
                  isActive ? "bg-surface-2 text-lime" : "text-muted hover:bg-surface hover:text-fg",
                )}
              >
                <Icon aria-hidden="true" className="h-[18px] w-[18px] shrink-0" />
                <span className={cn(collapsed && "sr-only")}>{label}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function SidebarFooter({ collapsed }: { collapsed: boolean }) {
  if (collapsed) return null;
  return <p className="ir-label px-6 pb-4 text-12 leading-relaxed">{BRAND_SLOGAN}</p>;
}

interface SidebarProps {
  active: ModuleId;
  collapsed: boolean;
  onToggleCollapsed: () => void;
  onNavigate: (id: ModuleId) => void;
}

export function DesktopSidebar({ active, collapsed, onToggleCollapsed, onNavigate }: SidebarProps) {
  return (
    <aside
      className="fixed inset-y-0 left-0 z-30 hidden flex-col border-r border-line bg-graphite transition-[width] duration-200 ease-out md:flex"
      style={{ width: collapsed ? "var(--ir-sidebar-w-collapsed)" : "var(--ir-sidebar-w)" }}
    >
      <div className={cn("flex h-16 items-center border-b border-line px-5", collapsed && "justify-center px-0")}>
        <Logo showWordmark={!collapsed} />
      </div>
      <NavList active={active} collapsed={collapsed} onNavigate={onNavigate} />
      <SidebarFooter collapsed={collapsed} />
      <div className={cn("border-t border-line p-3", collapsed && "flex justify-center")}>
        <button
          type="button"
          onClick={onToggleCollapsed}
          aria-label={collapsed ? "Expandir menu" : "Recolher menu"}
          aria-expanded={!collapsed}
          className="flex h-9 w-9 items-center justify-center rounded-control text-muted transition-colors duration-150 hover:bg-surface hover:text-fg"
        >
          {collapsed ? (
            <PanelLeftOpen aria-hidden="true" className="h-[18px] w-[18px]" />
          ) : (
            <PanelLeftClose aria-hidden="true" className="h-[18px] w-[18px]" />
          )}
        </button>
      </div>
    </aside>
  );
}

interface DrawerProps {
  active: ModuleId;
  open: boolean;
  onClose: () => void;
  onNavigate: (id: ModuleId) => void;
}

const FOCUSABLE = "button, [href], input, select, textarea, [tabindex]:not([tabindex='-1'])";

export function MobileDrawer({ active, open, onClose, onNavigate }: DrawerProps) {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    panelRef.current?.querySelector<HTMLElement>(FOCUSABLE)?.focus();
    return () => previous?.focus();
  }, [open]);

  if (!open) return null;

  function handleKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      onClose();
      return;
    }
    if (event.key !== "Tab" || !panelRef.current) return;
    const items = Array.from(panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE));
    if (items.length === 0) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  return (
    <div className="fixed inset-0 z-50 md:hidden" onKeyDown={handleKeyDown}>
      <button
        type="button"
        aria-label="Fechar menu"
        tabIndex={-1}
        onClick={onClose}
        className="absolute inset-0 bg-void/80"
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Menu de navegação"
        className="ir-enter absolute inset-y-0 left-0 flex w-[280px] max-w-[85vw] flex-col border-r border-line bg-graphite"
      >
        <div className="flex h-16 items-center justify-between border-b border-line px-5">
          <Logo />
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar menu"
            className="flex h-9 w-9 items-center justify-center rounded-control text-muted hover:bg-surface hover:text-fg"
          >
            <X aria-hidden="true" className="h-[18px] w-[18px]" />
          </button>
        </div>
        <NavList
          active={active}
          collapsed={false}
          onNavigate={(id) => {
            onNavigate(id);
            onClose();
          }}
        />
        <SidebarFooter collapsed={false} />
      </div>
    </div>
  );
}

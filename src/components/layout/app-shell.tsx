"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Menu } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { DesktopSidebar, MobileDrawer, type SessionMeta } from "@/components/layout/sidebar";
import type { ModuleId } from "@/lib/navigation";

interface AppShellProps extends SessionMeta {
  active: ModuleId;
  onNavigate: (id: ModuleId) => void;
  children: ReactNode;
}

const TABLET_QUERY = "(min-width: 768px) and (max-width: 1023px)";

export function AppShell({
  active,
  onNavigate,
  providerMode,
  userEmail,
  onLogout,
  loggingOut,
  children,
}: AppShellProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Tablet starts with the collapsed rail; desktop starts expanded.
  useEffect(() => {
    const media = window.matchMedia(TABLET_QUERY);
    const sync = () => setCollapsed(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  const sidebarWidth = collapsed ? "var(--ir-sidebar-w-collapsed)" : "var(--ir-sidebar-w)";

  return (
    <div className="min-h-dvh bg-void" style={{ ["--sb" as string]: sidebarWidth }}>
      <a
        href="#conteudo"
        className="sr-only rounded-control bg-surface-2 px-4 py-2 text-14 focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60]"
      >
        Pular para o conteúdo
      </a>

      <DesktopSidebar
        active={active}
        collapsed={collapsed}
        onToggleCollapsed={() => setCollapsed((value) => !value)}
        onNavigate={onNavigate}
        providerMode={providerMode}
        userEmail={userEmail}
        onLogout={onLogout}
        loggingOut={loggingOut}
      />
      <MobileDrawer
        active={active}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onNavigate={onNavigate}
        providerMode={providerMode}
        userEmail={userEmail}
        onLogout={onLogout}
        loggingOut={loggingOut}
      />

      <div className="transition-[padding] duration-200 ease-out md:pl-(--sb) print:pl-0">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-line bg-graphite/95 px-4 md:hidden print:hidden">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Abrir menu"
            aria-haspopup="dialog"
            aria-expanded={drawerOpen}
            className="flex h-9 w-9 items-center justify-center rounded-control text-muted hover:bg-surface hover:text-fg"
          >
            <Menu aria-hidden="true" className="h-5 w-5" />
          </button>
          <Logo />
        </header>

        <main id="conteudo" tabIndex={-1} className="mx-auto w-full max-w-[1440px] px-4 py-6 outline-none md:px-8 md:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}

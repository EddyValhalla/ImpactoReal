"use client";

import { useState } from "react";
import { Construction } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { StateView } from "@/components/ui/state-view";
import { NAV_ITEMS, type ModuleId } from "@/lib/navigation";

export function DashboardApp() {
  const [active, setActive] = useState<ModuleId>("overview");
  const current = NAV_ITEMS.find((item) => item.id === active) ?? NAV_ITEMS[0];

  return (
    <AppShell active={active} onNavigate={setActive}>
      <header className="ir-enter mb-8 space-y-2">
        <p className="ir-label">Impacto Real</p>
        <h1 className="text-32 font-bold tracking-[-0.03em]">{current.label}</h1>
      </header>
      {/* Modules are wired in steps 4–6; this keeps navigation honest meanwhile. */}
      <StateView
        kind="empty"
        icon={Construction}
        title="Módulo em construção"
        description={`O módulo ${current.label} será entregue nas próximas etapas do plano.`}
      />
    </AppShell>
  );
}

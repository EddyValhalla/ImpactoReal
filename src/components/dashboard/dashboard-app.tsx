"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, RefreshCw } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { AutomationsModule } from "@/components/modules/automations-module";
import { ClientsModule } from "@/components/modules/clients-module";
import { CommercialModule } from "@/components/modules/commercial-module";
import { FinancialModule } from "@/components/modules/financial-module";
import { OverviewModule } from "@/components/modules/overview-module";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, SectionLabel } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { StateView } from "@/components/ui/state-view";
import { formatCurrency } from "@/lib/format";
import { NAV_ITEMS, type ModuleId } from "@/lib/navigation";
import type { DashboardSnapshot } from "@/types/dashboard";

interface DashboardAppProps {
  initialSnapshot: DashboardSnapshot | null;
  initialError: string | null;
  providerMode: "demo" | "supabase";
  userEmail: string | null;
}

function LoadingSkeleton() {
  return (
    <div aria-busy="true" aria-label="Atualizando dados do painel" className="space-y-6">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <Card key={index} className="space-y-3 p-5">
            <Skeleton className="h-3 w-28" />
            <Skeleton className="h-9 w-24" />
            <Skeleton className="h-3 w-36" />
          </Card>
        ))}
      </div>
      <Card className="space-y-3 p-6">
        <Skeleton className="h-4 w-48" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
      </Card>
    </div>
  );
}

function ModulePreview({
  moduleId,
  snapshot,
  onRefresh,
  onNavigate,
}: {
  moduleId: ModuleId;
  snapshot: DashboardSnapshot;
  onRefresh: () => void;
  onNavigate: (id: ModuleId) => void;
}) {
  if (moduleId === "overview") {
    return <OverviewModule snapshot={snapshot} onRefresh={onRefresh} onNavigate={onNavigate} />;
  }

  if (moduleId === "commercial") {
    return <CommercialModule snapshot={snapshot} onRefresh={onRefresh} />;
  }

  if (moduleId === "clients") {
    return <ClientsModule snapshot={snapshot} onRefresh={onRefresh} />;
  }

  if (moduleId === "automations") {
    return <AutomationsModule snapshot={snapshot} onRefresh={onRefresh} />;
  }

  if (moduleId === "financial") {
    return <FinancialModule snapshot={snapshot} onRefresh={onRefresh} />;
  }

  // diagnostic
  const diagnosticLeads = snapshot.leads.filter((lead) => lead.stage === "diagnostico");
  if (diagnosticLeads.length === 0) {
    return (
      <StateView
        kind="empty"
        title="Nenhum diagnóstico em andamento"
        description="Leads na etapa de diagnóstico aparecerão aqui para o modo apresentação."
        actionLabel="Atualizar dados"
        onAction={onRefresh}
      />
    );
  }

  return (
    <Card className="space-y-4 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <SectionLabel>Dados reais do provider</SectionLabel>
          <p className="mt-1 text-16 font-semibold">{diagnosticLeads.length} leads em etapa de diagnóstico</p>
        </div>
        <Badge tone="neutral">Modo apresentação na Etapa 6</Badge>
      </div>
      <ul className="divide-y divide-line">
        {diagnosticLeads.map((lead) => (
          <li key={lead.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-14">
            <div>
              <p className="font-medium text-fg">{lead.company}</p>
              <p className="text-12 text-muted">{lead.contactName}</p>
            </div>
            <span className="text-14 font-medium text-fg">{formatCurrency(lead.estimatedValue)}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

export function DashboardApp({
  initialSnapshot,
  initialError,
  providerMode,
  userEmail,
}: DashboardAppProps) {
  const router = useRouter();
  const [active, setActive] = useState<ModuleId>("overview");
  const [snapshot, setSnapshot] = useState<DashboardSnapshot | null>(initialSnapshot);
  const [error, setError] = useState<string | null>(initialError);
  const [loading, setLoading] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  const current = NAV_ITEMS.find((item) => item.id === active) ?? NAV_ITEMS[0];

  const refreshData = useCallback(async () => {
    setLoading(true);
    setError(null);
    setSyncMessage(null);

    try {
      const response = await fetch("/api/dashboard", { cache: "no-store" });
      if (response.status === 401) {
        router.push("/entrar");
        router.refresh();
        return;
      }
      if (!response.ok) {
        const body = (await response.json().catch(() => ({}))) as { error?: string };
        setError(body.error ?? "Não foi possível atualizar os dados do painel.");
        return;
      }
      const next = (await response.json()) as DashboardSnapshot;
      setSnapshot(next);
      const time = new Date(next.generatedAt).toLocaleTimeString("pt-BR", {
        hour: "2-digit",
        minute: "2-digit",
      });
      setSyncMessage(`Dados atualizados às ${time}`);
    } catch {
      setError("Falha de conexão ao buscar os dados do painel.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  const handleLogout = useCallback(async () => {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/entrar");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }, [router]);

  return (
    <AppShell
      active={active}
      onNavigate={setActive}
      providerMode={snapshot?.provider ?? providerMode}
      userEmail={userEmail}
      onLogout={providerMode === "supabase" ? handleLogout : undefined}
      loggingOut={loggingOut}
    >
      <header className="ir-enter mb-8 flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <SectionLabel>Impacto Real</SectionLabel>
          <h1 className="text-32 font-bold tracking-[-0.03em]">{current.label}</h1>
        </div>
        <div className="flex items-center gap-3">
          {syncMessage && (
            <span role="status" className="inline-flex items-center gap-1.5 text-13 text-positive">
              <CheckCircle2 aria-hidden="true" className="h-4 w-4" />
              {syncMessage}
            </span>
          )}
          <Button variant="secondary" onClick={refreshData} disabled={loading}>
            <RefreshCw aria-hidden="true" className="h-4 w-4" />
            <span>{loading ? "Atualizando..." : "Atualizar dados"}</span>
          </Button>
        </div>
      </header>

      {loading ? (
        <LoadingSkeleton />
      ) : error ? (
        <StateView
          kind="error"
          title="Erro ao carregar o painel"
          description={error}
          actionLabel="Tentar novamente"
          onAction={refreshData}
        />
      ) : !snapshot ? (
        <StateView
          kind="empty"
          title="Sem dados disponíveis"
          description="Nenhum conjunto de dados foi recebido do servidor."
          actionLabel="Tentar novamente"
          onAction={refreshData}
        />
      ) : (
        <ModulePreview moduleId={active} snapshot={snapshot} onRefresh={refreshData} onNavigate={setActive} />
      )}
    </AppShell>
  );
}

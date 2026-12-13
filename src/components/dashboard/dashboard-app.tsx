"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, CheckCircle2, RefreshCw } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { Badge, type Tone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, SectionLabel } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { StateView } from "@/components/ui/state-view";
import { NAV_ITEMS, type ModuleId } from "@/lib/navigation";
import type { AutomationStatus, DashboardSnapshot, LeadStage } from "@/types/dashboard";

interface DashboardAppProps {
  initialSnapshot: DashboardSnapshot | null;
  initialError: string | null;
  providerMode: "demo" | "supabase";
  userEmail: string | null;
}

const STAGE_LABEL: Record<LeadStage, string> = {
  novo: "Novo",
  diagnostico: "Diagnóstico",
  proposta: "Proposta",
  fechado: "Fechado",
  perdido: "Perdido",
};

const AUTOMATION_TONE: Record<AutomationStatus, Tone> = {
  ativa: "positive",
  pausada: "warn",
  erro: "danger",
};

const AUTOMATION_LABEL: Record<AutomationStatus, string> = {
  ativa: "Ativa",
  pausada: "Pausada",
  erro: "Erro",
};

const BRL = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  maximumFractionDigits: 0,
});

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
}: {
  moduleId: ModuleId;
  snapshot: DashboardSnapshot;
  onRefresh: () => void;
}) {
  const failingAutomations = snapshot.automations.filter((item) => item.status === "erro");
  const activeClients = snapshot.clients.filter((item) => item.status === "ativo");
  const mrr = activeClients.reduce((sum, item) => sum + item.monthlyRecurring, 0);
  const totalHoursSaved = snapshot.clients.reduce((sum, item) => sum + item.monthlyHoursSaved, 0);

  if (moduleId === "overview") {
    const isEmpty =
      snapshot.leads.length === 0 &&
      snapshot.clients.length === 0 &&
      snapshot.automations.length === 0 &&
      snapshot.ledger.length === 0;

    if (isEmpty) {
      return (
        <StateView
          kind="empty"
          title="Nenhum dado registrado ainda"
          description="Conecte seus primeiros leads, clientes ou lançamentos no Supabase para popular a visão geral."
          actionLabel="Atualizar dados"
          onAction={onRefresh}
        />
      );
    }

    return (
      <div className="space-y-6">
        {failingAutomations.length > 0 && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-danger/30 bg-danger/10 px-4 py-3 text-14 text-danger"
          >
            <div className="flex items-center gap-2.5">
              <AlertTriangle aria-hidden="true" className="h-4 w-4 shrink-0" />
              <span>
                {failingAutomations.length} automação em erro:{" "}
                <strong className="font-semibold">{failingAutomations[0]?.name}</strong>
              </span>
            </div>
            <Badge tone="danger">Atenção imediata</Badge>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          <Card className="p-5">
            <SectionLabel>Leads no provider</SectionLabel>
            <p className="mt-2 text-32 font-bold tracking-[-0.03em] text-fg">{snapshot.leads.length}</p>
            <p className="mt-1 text-13 text-muted">
              {snapshot.leads.filter((lead) => lead.stage === "fechado").length} fechados no histórico
            </p>
          </Card>

          <Card className="p-5">
            <SectionLabel>MRR ativo</SectionLabel>
            <p className="mt-2 text-32 font-bold tracking-[-0.03em] text-lime">{BRL.format(mrr)}</p>
            <p className="mt-1 text-13 text-muted">{activeClients.length} clientes ativos</p>
          </Card>

          <Card className="p-5">
            <SectionLabel>Horas economizadas / mês</SectionLabel>
            <p className="mt-2 text-32 font-bold tracking-[-0.03em] text-fg">{totalHoursSaved}h</p>
            <p className="mt-1 text-13 text-positive">
              {snapshot.automations.filter((item) => item.status === "ativa").length} de {snapshot.automations.length}{" "}
              fluxos ativos
            </p>
          </Card>
        </div>

        <Card className="p-5">
          <SectionLabel>Status da etapa</SectionLabel>
          <p className="mt-2 text-14 text-muted">
            Dados reais carregados do adaptador <strong className="text-fg">{snapshot.provider}</strong> (
            {snapshot.executions.length} execuções e {snapshot.ledger.length} lançamentos). Os 6 KPIs completos,
            gráficos de 6 meses, funil e lista de próximas ações entram na Etapa 4.
          </p>
        </Card>
      </div>
    );
  }

  if (moduleId === "commercial") {
    if (snapshot.leads.length === 0) {
      return (
        <StateView
          kind="empty"
          title="Nenhum lead encontrado"
          description="Cadastre ou sincronize leads para acompanhar o funil comercial."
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
            <p className="mt-1 text-16 font-semibold">{snapshot.leads.length} leads carregados</p>
          </div>
          <Badge tone="neutral">Módulo completo na Etapa 4</Badge>
        </div>
        <ul className="divide-y divide-line">
          {snapshot.leads.slice(0, 5).map((lead) => (
            <li key={lead.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-14">
              <div>
                <p className="font-medium text-fg">{lead.company}</p>
                <p className="text-12 text-muted">{lead.contactName}</p>
              </div>
              <div className="flex items-center gap-3">
                <Badge tone={lead.stage === "fechado" ? "positive" : "neutral"}>{STAGE_LABEL[lead.stage]}</Badge>
                <span className="text-14 font-medium text-fg">{BRL.format(lead.estimatedValue)}</span>
              </div>
            </li>
          ))}
        </ul>
      </Card>
    );
  }

  if (moduleId === "clients") {
    if (snapshot.clients.length === 0) {
      return (
        <StateView
          kind="empty"
          title="Nenhum cliente cadastrado"
          description="Quando um cliente for registrado no banco, seus resultados e ROI aparecerão aqui."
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
            <p className="mt-1 text-16 font-semibold">{snapshot.clients.length} clientes carregados</p>
          </div>
          <Badge tone="neutral">Módulo completo na Etapa 5</Badge>
        </div>
        <ul className="divide-y divide-line">
          {snapshot.clients.map((client) => (
            <li key={client.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-14">
              <div>
                <p className="font-medium text-fg">{client.company}</p>
                <p className="text-12 text-muted">{client.monthlyHoursSaved}h economizadas/mês</p>
              </div>
              <div className="flex items-center gap-3">
                <Badge tone={client.status === "ativo" ? "positive" : "neutral"}>{client.status}</Badge>
                <span className="text-14 font-medium text-fg">{BRL.format(client.monthlyRecurring)}/mês</span>
              </div>
            </li>
          ))}
        </ul>
      </Card>
    );
  }

  if (moduleId === "automations") {
    if (snapshot.automations.length === 0) {
      return (
        <StateView
          kind="empty"
          title="Nenhuma automação monitorada"
          description="Conecte os fluxos do n8n para acompanhar execuções e alertas de erro."
          actionLabel="Atualizar dados"
          onAction={onRefresh}
        />
      );
    }

    return (
      <div className="space-y-4">
        {failingAutomations.length > 0 && (
          <div
            role="alert"
            className="flex items-center gap-2.5 rounded-card border border-danger/30 bg-danger/10 px-4 py-3 text-14 text-danger"
          >
            <AlertTriangle aria-hidden="true" className="h-4 w-4 shrink-0" />
            <span>
              {failingAutomations.length} fluxo com erro ativo ({failingAutomations.map((f) => f.name).join(", ")}).
            </span>
          </div>
        )}
        <Card className="space-y-4 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <SectionLabel>Dados reais do provider</SectionLabel>
              <p className="mt-1 text-16 font-semibold">
                {snapshot.automations.length} fluxos · {snapshot.executions.length} execuções
              </p>
            </div>
            <Badge tone="neutral">Módulo completo na Etapa 5</Badge>
          </div>
          <ul className="divide-y divide-line">
            {snapshot.automations.map((item) => (
              <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-14">
                <span className="font-medium text-fg">{item.name}</span>
                <Badge tone={AUTOMATION_TONE[item.status]}>{AUTOMATION_LABEL[item.status]}</Badge>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    );
  }

  if (moduleId === "financial") {
    if (snapshot.ledger.length === 0) {
      return (
        <StateView
          kind="empty"
          title="Nenhum lançamento financeiro"
          description="Registre receitas e custos para visualizar margem e evolução mensal."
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
            <p className="mt-1 text-16 font-semibold">{snapshot.ledger.length} lançamentos carregados</p>
          </div>
          <Badge tone="neutral">Módulo completo na Etapa 5</Badge>
        </div>
        <ul className="divide-y divide-line">
          {snapshot.ledger.slice(0, 5).map((entry) => (
            <li key={entry.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-14">
              <div>
                <p className="font-medium text-fg">{entry.description}</p>
                <p className="text-12 text-muted">
                  {entry.category} · {entry.occurredOn}
                </p>
              </div>
              <Badge tone={entry.type === "custo" ? "danger" : "positive"}>{BRL.format(entry.amount)}</Badge>
            </li>
          ))}
        </ul>
      </Card>
    );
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
            <span className="text-14 font-medium text-fg">{BRL.format(lead.estimatedValue)}</span>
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
        <ModulePreview moduleId={active} snapshot={snapshot} onRefresh={refreshData} />
      )}
    </AppShell>
  );
}

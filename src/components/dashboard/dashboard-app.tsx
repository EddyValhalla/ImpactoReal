"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, RefreshCw } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { AutomationsModule } from "@/components/modules/automations-module";
import type { ClientFormValues } from "@/components/modules/client-form-modal";
import { ClientsModule } from "@/components/modules/clients-module";
import { CommercialModule } from "@/components/modules/commercial-module";
import { DiagnosticModule } from "@/components/modules/diagnostic-module";
import { FinancialModule } from "@/components/modules/financial-module";
import type { LeadFormValues } from "@/components/modules/lead-form-modal";
import type { LedgerFormValues } from "@/components/modules/ledger-form-modal";
import { OverviewModule } from "@/components/modules/overview-module";
import { Button } from "@/components/ui/button";
import { Card, SectionLabel } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { StateView } from "@/components/ui/state-view";
import { NAV_ITEMS, type ModuleId } from "@/lib/navigation";
import type { Client, DashboardSnapshot, Lead, LeadStage, LedgerEntry } from "@/types/dashboard";

interface DashboardAppProps {
  initialSnapshot: DashboardSnapshot | null;
  initialError: string | null;
  providerMode: "demo" | "supabase";
  userEmail: string | null;
}

function makeLocalId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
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
  const effectiveMode = snapshot?.provider ?? providerMode;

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

  // ------------------------------------------------------------------ Leads CRUD
  const handleSaveLead = useCallback(
    async (values: LeadFormValues, editingId: string | null): Promise<string | null> => {
      const nowIso = new Date().toISOString();

      if (effectiveMode === "demo") {
        setSnapshot((prev) => {
          if (!prev) return prev;
          if (editingId) {
            return {
              ...prev,
              leads: prev.leads.map((item) =>
                item.id === editingId
                  ? {
                      ...item,
                      ...values,
                      lastContactAt: nowIso,
                      diagnosticAt:
                        values.stage === "diagnostico" && !item.diagnosticAt ? nowIso : item.diagnosticAt,
                      proposalAt:
                        values.stage === "proposta" && !item.proposalAt ? nowIso : item.proposalAt,
                      closedAt: values.stage === "fechado" && !item.closedAt ? nowIso : item.closedAt,
                    }
                  : item,
              ),
            };
          }
          const created: Lead = {
            id: makeLocalId("demo-lead"),
            ...values,
            createdAt: nowIso,
            lastContactAt: nowIso,
            diagnosticAt: values.stage === "diagnostico" || values.stage === "proposta" || values.stage === "fechado" ? nowIso : null,
            proposalAt: values.stage === "proposta" || values.stage === "fechado" ? nowIso : null,
            closedAt: values.stage === "fechado" ? nowIso : null,
          };
          return { ...prev, leads: [created, ...prev.leads] };
        });
        setSyncMessage(
          editingId
            ? "Lead atualizado localmente (modo demonstração)"
            : "Lead adicionado localmente (modo demonstração)",
        );
        return null;
      }

      const endpoint = editingId ? `/api/leads/${editingId}` : "/api/leads";
      const method = editingId ? "PATCH" : "POST";

      try {
        const res = await fetch(endpoint, {
          method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(values),
        });
        if (res.status === 401) {
          router.push("/entrar");
          return "Sessão expirada.";
        }
        const data = (await res.json().catch(() => ({}))) as { lead?: Lead; error?: string };
        if (!res.ok || !data.lead) {
          return data.error ?? "Não foi possível salvar o lead.";
        }
        const saved = data.lead;
        setSnapshot((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            leads: editingId
              ? prev.leads.map((item) => (item.id === editingId ? saved : item))
              : [saved, ...prev.leads],
          };
        });
        setSyncMessage(editingId ? "Lead atualizado" : "Lead cadastrado");
        return null;
      } catch {
        return "Falha de conexão ao salvar o lead.";
      }
    },
    [effectiveMode, router],
  );

  const handleMoveLeadStage = useCallback(
    async (leadId: string, nextStage: LeadStage): Promise<string | null> => {
      const nowIso = new Date().toISOString();

      if (effectiveMode === "demo") {
        setSnapshot((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            leads: prev.leads.map((item) =>
              item.id === leadId
                ? {
                    ...item,
                    stage: nextStage,
                    lastContactAt: nowIso,
                    diagnosticAt:
                      nextStage === "diagnostico" && !item.diagnosticAt ? nowIso : item.diagnosticAt,
                    proposalAt:
                      nextStage === "proposta" && !item.proposalAt ? nowIso : item.proposalAt,
                    closedAt: nextStage === "fechado" && !item.closedAt ? nowIso : item.closedAt,
                  }
                : item,
            ),
          };
        });
        setSyncMessage("Etapa movida localmente (modo demonstração)");
        return null;
      }

      try {
        const res = await fetch(`/api/leads/${leadId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ stage: nextStage }),
        });
        if (res.status === 401) {
          router.push("/entrar");
          return "Sessão expirada.";
        }
        const data = (await res.json().catch(() => ({}))) as { lead?: Lead; error?: string };
        if (!res.ok || !data.lead) {
          return data.error ?? "Não foi possível mover a etapa do lead.";
        }
        const saved = data.lead;
        setSnapshot((prev) =>
          prev
            ? { ...prev, leads: prev.leads.map((item) => (item.id === leadId ? saved : item)) }
            : prev,
        );
        setSyncMessage("Etapa atualizada");
        return null;
      } catch {
        return "Falha de conexão ao mover o lead.";
      }
    },
    [effectiveMode, router],
  );

  const handleDeleteLead = useCallback(
    async (id: string): Promise<string | null> => {
      if (effectiveMode === "demo") {
        setSnapshot((prev) =>
          prev ? { ...prev, leads: prev.leads.filter((item) => item.id !== id) } : prev,
        );
        setSyncMessage("Lead removido localmente (modo demonstração)");
        return null;
      }

      try {
        const res = await fetch(`/api/leads/${id}`, { method: "DELETE" });
        if (res.status === 401) {
          router.push("/entrar");
          return "Sessão expirada.";
        }
        if (!res.ok) {
          const data = (await res.json().catch(() => ({}))) as { error?: string };
          return data.error ?? "Não foi possível excluir o lead.";
        }
        setSnapshot((prev) =>
          prev ? { ...prev, leads: prev.leads.filter((item) => item.id !== id) } : prev,
        );
        setSyncMessage("Lead excluído");
        return null;
      } catch {
        return "Falha de conexão ao excluir o lead.";
      }
    },
    [effectiveMode, router],
  );

  // ---------------------------------------------------------------- Clients CRUD
  const handleSaveClient = useCallback(
    async (values: ClientFormValues, editingId: string | null): Promise<string | null> => {
      if (effectiveMode === "demo") {
        setSnapshot((prev) => {
          if (!prev) return prev;
          if (editingId) {
            return {
              ...prev,
              clients: prev.clients.map((item) =>
                item.id === editingId ? { ...item, ...values } : item,
              ),
            };
          }
          const created: Client = { id: makeLocalId("demo-client"), ...values };
          return { ...prev, clients: [created, ...prev.clients] };
        });
        setSyncMessage(
          editingId
            ? "Cliente atualizado localmente (modo demonstração)"
            : "Cliente adicionado localmente (modo demonstração)",
        );
        return null;
      }

      const endpoint = editingId ? `/api/clients/${editingId}` : "/api/clients";
      const method = editingId ? "PATCH" : "POST";

      try {
        const res = await fetch(endpoint, {
          method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(values),
        });
        if (res.status === 401) {
          router.push("/entrar");
          return "Sessão expirada.";
        }
        const data = (await res.json().catch(() => ({}))) as { client?: Client; error?: string };
        if (!res.ok || !data.client) {
          return data.error ?? "Não foi possível salvar o cliente.";
        }
        const saved = data.client;
        setSnapshot((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            clients: editingId
              ? prev.clients.map((item) => (item.id === editingId ? saved : item))
              : [saved, ...prev.clients],
          };
        });
        setSyncMessage(editingId ? "Cliente atualizado" : "Cliente cadastrado");
        return null;
      } catch {
        return "Falha de conexão ao salvar o cliente.";
      }
    },
    [effectiveMode, router],
  );

  const handleDeleteClient = useCallback(
    async (id: string): Promise<string | null> => {
      if (effectiveMode === "demo") {
        setSnapshot((prev) =>
          prev ? { ...prev, clients: prev.clients.filter((item) => item.id !== id) } : prev,
        );
        setSyncMessage("Cliente removido localmente (modo demonstração)");
        return null;
      }

      try {
        const res = await fetch(`/api/clients/${id}`, { method: "DELETE" });
        if (res.status === 401) {
          router.push("/entrar");
          return "Sessão expirada.";
        }
        if (!res.ok) {
          const data = (await res.json().catch(() => ({}))) as { error?: string };
          return data.error ?? "Não foi possível excluir o cliente.";
        }
        setSnapshot((prev) =>
          prev ? { ...prev, clients: prev.clients.filter((item) => item.id !== id) } : prev,
        );
        setSyncMessage("Cliente excluído");
        return null;
      } catch {
        return "Falha de conexão ao excluir o cliente.";
      }
    },
    [effectiveMode, router],
  );

  // ----------------------------------------------------------------- Ledger CRUD
  const handleCreateEntry = useCallback(
    async (values: LedgerFormValues): Promise<string | null> => {
      if (effectiveMode === "demo") {
        setSnapshot((prev) => {
          if (!prev) return prev;
          const created: LedgerEntry = { id: makeLocalId("demo-ledger"), ...values };
          return { ...prev, ledger: [created, ...prev.ledger] };
        });
        setSyncMessage("Lançamento adicionado localmente (modo demonstração)");
        return null;
      }

      try {
        const res = await fetch("/api/ledger", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(values),
        });
        if (res.status === 401) {
          router.push("/entrar");
          return "Sessão expirada.";
        }
        const data = (await res.json().catch(() => ({}))) as { entry?: LedgerEntry; error?: string };
        if (!res.ok || !data.entry) {
          return data.error ?? "Não foi possível registrar o lançamento.";
        }
        const saved = data.entry;
        setSnapshot((prev) => (prev ? { ...prev, ledger: [saved, ...prev.ledger] } : prev));
        setSyncMessage("Lançamento registrado");
        return null;
      } catch {
        return "Falha de conexão ao registrar o lançamento.";
      }
    },
    [effectiveMode, router],
  );

  const handleDeleteEntry = useCallback(
    async (id: string): Promise<string | null> => {
      if (effectiveMode === "demo") {
        setSnapshot((prev) =>
          prev ? { ...prev, ledger: prev.ledger.filter((item) => item.id !== id) } : prev,
        );
        setSyncMessage("Lançamento removido localmente (modo demonstração)");
        return null;
      }

      try {
        const res = await fetch(`/api/ledger/${id}`, { method: "DELETE" });
        if (res.status === 401) {
          router.push("/entrar");
          return "Sessão expirada.";
        }
        if (!res.ok) {
          const data = (await res.json().catch(() => ({}))) as { error?: string };
          return data.error ?? "Não foi possível excluir o lançamento.";
        }
        setSnapshot((prev) =>
          prev ? { ...prev, ledger: prev.ledger.filter((item) => item.id !== id) } : prev,
        );
        setSyncMessage("Lançamento excluído");
        return null;
      } catch {
        return "Falha de conexão ao excluir o lançamento.";
      }
    },
    [effectiveMode, router],
  );

  return (
    <AppShell
      active={active}
      onNavigate={setActive}
      providerMode={effectiveMode}
      userEmail={userEmail}
      onLogout={providerMode === "supabase" ? handleLogout : undefined}
      loggingOut={loggingOut}
    >
      <header className="ir-enter mb-8 flex flex-wrap items-end justify-between gap-4 print:hidden">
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
      ) : active === "overview" ? (
        <OverviewModule snapshot={snapshot} onRefresh={refreshData} onNavigate={setActive} />
      ) : active === "commercial" ? (
        <CommercialModule
          snapshot={snapshot}
          providerMode={effectiveMode}
          onRefresh={refreshData}
          onSaveLead={handleSaveLead}
          onDeleteLead={handleDeleteLead}
          onMoveLeadStage={handleMoveLeadStage}
        />
      ) : active === "clients" ? (
        <ClientsModule
          snapshot={snapshot}
          providerMode={effectiveMode}
          onSaveClient={handleSaveClient}
          onDeleteClient={handleDeleteClient}
        />
      ) : active === "automations" ? (
        <AutomationsModule snapshot={snapshot} onRefresh={refreshData} />
      ) : active === "financial" ? (
        <FinancialModule
          snapshot={snapshot}
          providerMode={effectiveMode}
          onCreateEntry={handleCreateEntry}
          onDeleteEntry={handleDeleteEntry}
        />
      ) : (
        <DiagnosticModule snapshot={snapshot} onRefresh={refreshData} />
      )}
    </AppShell>
  );
}

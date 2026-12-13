"use client";

import { useMemo } from "react";
import { AlertTriangle, CalendarClock } from "lucide-react";
import { LeadsClosingsChart } from "@/components/charts/leads-closings-chart";
import { SalesFunnel } from "@/components/charts/sales-funnel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, SectionLabel } from "@/components/ui/card";
import { KpiCard } from "@/components/ui/kpi-card";
import { StateView } from "@/components/ui/state-view";
import {
  formatCurrency,
  formatDateBR,
  formatHours,
  formatNumber,
  formatPercent,
  STAGE_LABELS,
} from "@/lib/format";
import { computeAutomationMetrics, computeOverviewMetrics } from "@/lib/metrics";
import type { ModuleId } from "@/lib/navigation";
import type { DashboardSnapshot } from "@/types/dashboard";

interface OverviewModuleProps {
  snapshot: DashboardSnapshot;
  onRefresh: () => void;
  onNavigate: (id: ModuleId) => void;
}

export function OverviewModule({ snapshot, onRefresh, onNavigate }: OverviewModuleProps) {
  const now = useMemo(() => new Date(snapshot.generatedAt), [snapshot.generatedAt]);
  const overview = useMemo(() => computeOverviewMetrics(snapshot, now), [snapshot, now]);
  const automations = useMemo(() => computeAutomationMetrics(snapshot), [snapshot]);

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
        description="Cadastre seus primeiros leads, clientes ou lançamentos para acompanhar os indicadores da operação."
        actionLabel="Atualizar dados"
        onAction={onRefresh}
      />
    );
  }

  const { kpis } = overview;

  return (
    <div className="space-y-6">
      {automations.failingAutomations.length > 0 && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-danger/30 bg-danger/10 px-4 py-3 text-14 text-danger"
        >
          <div className="flex items-center gap-2.5">
            <AlertTriangle aria-hidden="true" className="h-4 w-4 shrink-0" />
            <span>
              {automations.failingAutomations.length}{" "}
              {automations.failingAutomations.length === 1 ? "automação em erro" : "automações em erro"}:{" "}
              <strong className="font-semibold">
                {automations.failingAutomations.map((item) => item.name).join(", ")}
              </strong>
            </span>
          </div>
          <Button variant="secondary" onClick={() => onNavigate("automations")} className="h-8 px-3 text-13">
            Ver automações
          </Button>
        </div>
      )}

      {/* 6 KPI Cards — 3 cols desktop, 2 cols tablet, 1 col mobile. Lime reserved for MRR only. */}
      <section aria-label="Indicadores principais" className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        <KpiCard
          label="Leads recebidos (30d)"
          value={formatNumber(kpis.leadsReceived.value)}
          deltaPercent={kpis.leadsReceived.deltaPercent}
        />
        <KpiCard
          label="Diagnósticos realizados (30d)"
          value={formatNumber(kpis.diagnosticsDone.value)}
          deltaPercent={kpis.diagnosticsDone.deltaPercent}
        />
        <KpiCard
          label="Taxa de conversão"
          value={formatPercent(kpis.conversionRate.value, 1)}
          deltaPercent={kpis.conversionRate.deltaPercent}
        />
        <KpiCard
          label="MRR"
          value={formatCurrency(kpis.mrr.value)}
          deltaPercent={kpis.mrr.deltaPercent}
          comparisonLabel="vs. mês anterior"
          accent
        />
        <KpiCard
          label="Projetos ativos"
          value={formatNumber(kpis.activeProjects.value)}
          deltaPercent={kpis.activeProjects.deltaPercent}
        />
        <KpiCard
          label="Horas economizadas / mês"
          value={formatHours(kpis.monthlyHoursSaved.value)}
          deltaPercent={kpis.monthlyHoursSaved.deltaPercent}
        />
      </section>

      {/* Leads vs Closings (6 months) + Upcoming Actions */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="p-5 lg:col-span-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <SectionLabel>Evolução comercial</SectionLabel>
              <h2 className="mt-1 text-20 font-bold tracking-[-0.02em]">
                Leads vs. Fechamentos (6 meses)
              </h2>
            </div>
            <div className="flex items-center gap-4 text-12 text-muted">
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden="true" className="h-2.5 w-2.5 rounded-control bg-chumbo" />
                Leads
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden="true" className="h-0.5 w-4 rounded-pill bg-lime" />
                Fechamentos
              </span>
            </div>
          </div>
          <LeadsClosingsChart data={overview.monthlyLeadsVsClosings} />
        </Card>

        <Card className="flex flex-col p-5 lg:col-span-5">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <SectionLabel>Agenda comercial</SectionLabel>
              <h2 className="mt-1 text-20 font-bold tracking-[-0.02em]">Próximas ações</h2>
            </div>
            <Badge tone="neutral">
              {overview.upcomingActions.length}{" "}
              {overview.upcomingActions.length === 1 ? "pendente" : "pendentes"}
            </Badge>
          </div>

          {overview.upcomingActions.length === 0 ? (
            <StateView
              kind="empty"
              icon={CalendarClock}
              title="Nenhuma ação pendente"
              description="Todas as próximas etapas do funil estão em dia."
              className="flex-1 py-8"
            />
          ) : (
            <ul className="divide-y divide-line">
              {overview.upcomingActions.slice(0, 6).map((item) => (
                <li key={item.leadId} className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0 space-y-0.5">
                    <p className="truncate text-14 font-medium text-fg">{item.action}</p>
                    <p className="truncate text-12 text-muted">
                      {item.company} · {STAGE_LABELS[item.stage]}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    {item.isOverdue ? (
                      <Badge tone="danger">
                        Atrasado {Math.abs(item.daysDelta)}d
                      </Badge>
                    ) : item.daysDelta === 0 ? (
                      <Badge tone="warn">Hoje</Badge>
                    ) : (
                      <Badge tone="neutral">Em {item.daysDelta}d</Badge>
                    )}
                    <span className="text-12 text-muted tabular-nums">{formatDateBR(item.dueOn)}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {/* Horizontal 4-stage sales funnel */}
      <Card className="p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <SectionLabel>Conversão por etapa</SectionLabel>
            <h2 className="mt-1 text-20 font-bold tracking-[-0.02em]">Funil de vendas</h2>
          </div>
          <Button variant="ghost" onClick={() => onNavigate("commercial")} className="h-8 px-3 text-13">
            Abrir módulo comercial
          </Button>
        </div>
        <SalesFunnel steps={overview.funnel} />
      </Card>
    </div>
  );
}

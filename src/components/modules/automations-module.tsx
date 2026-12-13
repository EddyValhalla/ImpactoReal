"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, Play } from "lucide-react";
import { Badge, type Tone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, SectionLabel } from "@/components/ui/card";
import { Select } from "@/components/ui/input";
import { StateView } from "@/components/ui/state-view";
import {
  DataTableWrapper,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/cn";
import {
  AUTOMATION_STATUS_LABELS,
  EXECUTION_STATUS_LABELS,
  formatDateTimeBR,
  formatDurationMs,
  formatNumber,
  formatPercent,
} from "@/lib/format";
import { computeAutomationMetrics } from "@/lib/metrics";
import { AUTOMATION_STATUSES, type AutomationStatus, type DashboardSnapshot } from "@/types/dashboard";

interface AutomationsModuleProps {
  snapshot: DashboardSnapshot;
  onRefresh: () => void;
}

const STATUS_TONE: Record<AutomationStatus, Tone> = {
  ativa: "positive",
  pausada: "warn",
  erro: "danger",
};

const DOT_TONE: Record<AutomationStatus, string> = {
  ativa: "bg-positive",
  pausada: "bg-warn",
  erro: "bg-danger",
};

export function AutomationsModule({ snapshot, onRefresh }: AutomationsModuleProps) {
  const metrics = useMemo(() => computeAutomationMetrics(snapshot, 20), [snapshot]);
  const [statusFilter, setStatusFilter] = useState<AutomationStatus | "todos">("todos");
  const [retryingId, setRetryingId] = useState<string | null>(null);
  const [retryFeedback, setRetryFeedback] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  const visibleAutomations = useMemo(() => {
    if (statusFilter === "todos") return metrics.automations;
    return metrics.automations.filter((item) => item.status === statusFilter);
  }, [metrics.automations, statusFilter]);

  async function handleRetry(automationId: string, automationName: string) {
    setRetryingId(automationId);
    setRetryFeedback(null);

    try {
      const response = await fetch("/api/n8n/trigger", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          event: "automation_retry",
          entityId: automationId,
          metadata: { source: "dashboard" },
        }),
      });
      if (!response.ok) {
        const body = (await response.json().catch(() => ({}))) as { error?: string };
        setRetryFeedback({
          kind: "error",
          text: body.error ?? `Não foi possível reexecutar "${automationName}".`,
        });
        return;
      }
      setRetryFeedback({
        kind: "ok",
        text: `Reexecução solicitada para "${automationName}".`,
      });
    } catch {
      setRetryFeedback({
        kind: "error",
        text: "Falha de comunicação ao chamar o servidor do n8n.",
      });
    } finally {
      setRetryingId(null);
    }
  }

  if (snapshot.automations.length === 0) {
    return (
      <StateView
        kind="empty"
        title="Nenhuma automação monitorada"
        description="Cadastre fluxos n8n no banco para acompanhar execuções, latência e alertas de erro."
        actionLabel="Atualizar dados"
        onAction={onRefresh}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Persistent error banner — impossible to miss */}
      {metrics.failingAutomations.length > 0 && (
        <div
          role="alert"
          className="space-y-3 rounded-card border border-danger/30 bg-danger/10 p-4 text-danger"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <AlertTriangle aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0" />
              <div className="space-y-0.5">
                <p className="text-14 font-bold">
                  {metrics.failingAutomations.length}{" "}
                  {metrics.failingAutomations.length === 1 ? "automação em erro" : "automações em erro"} — ação
                  necessária
                </p>
                <p className="text-13 text-fg/90">
                  {metrics.failingAutomations
                    .map((item) => `${item.name} (${item.clientName})`)
                    .join(" · ")}
                </p>
              </div>
            </div>

            <Button
              variant="secondary"
              disabled={retryingId !== null}
              onClick={() =>
                handleRetry(metrics.failingAutomations[0].id, metrics.failingAutomations[0].name)
              }
              className="h-8 px-3 text-13"
            >
              <Play aria-hidden="true" className="h-3.5 w-3.5" />
              <span>{retryingId ? "Disparando..." : "Reexecutar via n8n"}</span>
            </Button>
          </div>
        </div>
      )}

      {retryFeedback && (
        <div
          role={retryFeedback.kind === "error" ? "alert" : "status"}
          className={cn(
            "flex items-center gap-2 rounded-control border px-3 py-2 text-13",
            retryFeedback.kind === "ok"
              ? "border-positive/30 bg-positive/10 text-positive"
              : "border-warn/30 bg-warn/10 text-warn",
          )}
        >
          {retryFeedback.kind === "ok" ? (
            <CheckCircle2 aria-hidden="true" className="h-4 w-4 shrink-0" />
          ) : (
            <AlertTriangle aria-hidden="true" className="h-4 w-4 shrink-0" />
          )}
          <span>{retryFeedback.text}</span>
        </div>
      )}

      {/* Compact health summary */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card className="p-5">
          <SectionLabel>Fluxos ativos</SectionLabel>
          <p className="mt-2 text-32 font-bold leading-none tracking-[-0.03em] text-fg tabular-nums">
            {metrics.automations.filter((item) => item.status === "ativa").length}
            <span className="text-16 font-normal text-muted"> / {metrics.automations.length}</span>
          </p>
        </Card>

        <Card className="p-5">
          <SectionLabel>Execuções (30d)</SectionLabel>
          <p className="mt-2 text-32 font-bold leading-none tracking-[-0.03em] text-fg tabular-nums">
            {formatNumber(metrics.totalExecutions)}
          </p>
        </Card>

        <Card className="p-5">
          <SectionLabel>Taxa de sucesso geral</SectionLabel>
          <p className="mt-2 text-32 font-bold leading-none tracking-[-0.03em] text-lime tabular-nums">
            {metrics.overallSuccessRate !== null ? formatPercent(metrics.overallSuccessRate, 1) : "—"}
          </p>
        </Card>
      </div>

      {/* Workflows health table */}
      <section aria-label="Saúde dos fluxos n8n" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <SectionLabel>Monitoramento n8n</SectionLabel>
            <h2 className="mt-1 text-20 font-bold tracking-[-0.02em]">Saúde dos fluxos</h2>
          </div>

          <Select
            aria-label="Filtrar automações por status"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value as AutomationStatus | "todos")}
          >
            <option value="todos">Todos os status</option>
            {AUTOMATION_STATUSES.map((status) => (
              <option key={status} value={status}>
                {AUTOMATION_STATUS_LABELS[status]}
              </option>
            ))}
          </Select>
        </div>

        {visibleAutomations.length === 0 ? (
          <StateView
            kind="empty"
            title="Nenhum fluxo neste status"
            description="Altere o filtro para visualizar todas as automações."
            actionLabel="Mostrar todos"
            onAction={() => setStatusFilter("todos")}
          />
        ) : (
          <DataTableWrapper>
            <Table>
              <TableHead>
                <TableRow className="hover:bg-transparent">
                  <TableHeaderCell stickyFirst>Fluxo</TableHeaderCell>
                  <TableHeaderCell>Cliente</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell align="right">Última execução</TableHeaderCell>
                  <TableHeaderCell align="right">Execuções</TableHeaderCell>
                  <TableHeaderCell align="right">Taxa de sucesso</TableHeaderCell>
                  <TableHeaderCell align="right">Tempo médio</TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {visibleAutomations.map((item) => (
                  <TableRow
                    key={item.id}
                    className={cn(item.status === "erro" && "border-l-2 border-l-danger bg-graphite/60")}
                  >
                    <TableCell stickyFirst>{item.name}</TableCell>
                    <TableCell className="text-muted">{item.clientName}</TableCell>
                    <TableCell>
                      <Badge tone={STATUS_TONE[item.status]}>
                        <span
                          aria-hidden="true"
                          className={cn("h-1.5 w-1.5 rounded-pill", DOT_TONE[item.status])}
                        />
                        {AUTOMATION_STATUS_LABELS[item.status]}
                      </Badge>
                    </TableCell>
                    <TableCell align="right" className="text-muted">
                      {formatDateTimeBR(item.lastExecutionAt)}
                    </TableCell>
                    <TableCell align="right">{formatNumber(item.executionCount)}</TableCell>
                    <TableCell
                      align="right"
                      className={cn(
                        "font-medium",
                        item.successRate === null
                          ? "text-muted"
                          : item.successRate >= 95
                            ? "text-positive"
                            : item.successRate >= 85
                              ? "text-warn"
                              : "text-danger",
                      )}
                    >
                      {item.successRate !== null ? formatPercent(item.successRate, 1) : "—"}
                    </TableCell>
                    <TableCell align="right" className="text-muted">
                      {formatDurationMs(item.avgDurationMs)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </DataTableWrapper>
        )}
      </section>

      {/* Recent executions table */}
      <section aria-label="Últimas execuções" className="space-y-3">
        <div>
          <SectionLabel>Histórico recente</SectionLabel>
          <h2 className="mt-1 text-20 font-bold tracking-[-0.02em]">Últimas execuções</h2>
        </div>

        {metrics.recentExecutions.length === 0 ? (
          <StateView
            kind="empty"
            title="Nenhuma execução registrada"
            description="As execuções dos fluxos n8n aparecerão aqui assim que forem disparadas."
          />
        ) : (
          <DataTableWrapper>
            <Table>
              <TableHead>
                <TableRow className="hover:bg-transparent">
                  <TableHeaderCell stickyFirst>Fluxo</TableHeaderCell>
                  <TableHeaderCell>Cliente</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell align="right">Início</TableHeaderCell>
                  <TableHeaderCell align="right">Duração</TableHeaderCell>
                  <TableHeaderCell>Detalhe</TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {metrics.recentExecutions.map((run) => (
                  <TableRow key={run.id} className={cn(run.status === "erro" && "border-l-2 border-l-danger bg-graphite/60")}>
                    <TableCell stickyFirst>{run.automationName}</TableCell>
                    <TableCell className="text-muted">{run.clientName}</TableCell>
                    <TableCell>
                      <Badge tone={run.status === "sucesso" ? "positive" : "danger"}>
                        {EXECUTION_STATUS_LABELS[run.status]}
                      </Badge>
                    </TableCell>
                    <TableCell align="right" className="text-muted">
                      {formatDateTimeBR(run.startedAt)}
                    </TableCell>
                    <TableCell align="right" className="text-muted">
                      {formatDurationMs(run.durationMs)}
                    </TableCell>
                    <TableCell className={cn(run.errorMessage ? "text-danger" : "text-muted")}>
                      {run.errorMessage ?? "—"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </DataTableWrapper>
        )}
      </section>
    </div>
  );
}

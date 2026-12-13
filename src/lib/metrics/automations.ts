import type { Automation, DashboardSnapshot, Execution } from "@/types/dashboard";

export interface AutomationHealth extends Automation {
  clientName: string;
  lastExecutionAt: string | null;
  executionCount: number;
  successCount: number;
  errorCount: number;
  successRate: number | null;
  avgDurationMs: number;
}

export interface EnrichedExecution extends Execution {
  automationName: string;
  clientName: string;
}

export interface AutomationMetrics {
  automations: AutomationHealth[];
  failingAutomations: AutomationHealth[];
  totalExecutions: number;
  overallSuccessRate: number | null;
  recentExecutions: EnrichedExecution[];
}

export function computeAutomationMetrics(
  snapshot: DashboardSnapshot,
  recentLimit = 20,
): AutomationMetrics {
  const clientNameById = new Map(snapshot.clients.map((client) => [client.id, client.company]));
  const executionsByAuto = new Map<string, Execution[]>();

  for (const execution of snapshot.executions) {
    const list = executionsByAuto.get(execution.automationId);
    if (list) list.push(execution);
    else executionsByAuto.set(execution.automationId, [execution]);
  }

  const automations: AutomationHealth[] = snapshot.automations.map((automation) => {
    const runs = (executionsByAuto.get(automation.id) ?? []).slice().sort((a, b) =>
      b.startedAt.localeCompare(a.startedAt),
    );
    const executionCount = runs.length;
    const successCount = runs.filter((run) => run.status === "sucesso").length;
    const errorCount = executionCount - successCount;
    const avgDurationMs =
      executionCount > 0
        ? Math.round(runs.reduce((sum, run) => sum + run.durationMs, 0) / executionCount)
        : 0;

    return {
      ...automation,
      clientName: automation.clientId
        ? (clientNameById.get(automation.clientId) ?? "Cliente vinculado")
        : "Impacto Real (interno)",
      lastExecutionAt: runs[0]?.startedAt ?? null,
      executionCount,
      successCount,
      errorCount,
      successRate: executionCount > 0 ? (successCount / executionCount) * 100 : null,
      avgDurationMs,
    };
  });

  const automationById = new Map(automations.map((item) => [item.id, item]));
  const failingAutomations = automations.filter((item) => item.status === "erro");

  const totalExecutions = snapshot.executions.length;
  const totalSuccess = snapshot.executions.filter((item) => item.status === "sucesso").length;
  const overallSuccessRate = totalExecutions > 0 ? (totalSuccess / totalExecutions) * 100 : null;

  const recentExecutions: EnrichedExecution[] = snapshot.executions
    .slice()
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt))
    .slice(0, recentLimit)
    .map((execution) => {
      const parent = automationById.get(execution.automationId);
      return {
        ...execution,
        automationName: parent?.name ?? "Fluxo desconhecido",
        clientName: parent?.clientName ?? "—",
      };
    });

  return {
    automations,
    failingAutomations,
    totalExecutions,
    overallSuccessRate,
    recentExecutions,
  };
}

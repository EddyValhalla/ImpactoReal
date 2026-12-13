import { getLastMonths, getMonthKey } from "@/lib/metrics/date-helpers";
import type { DashboardSnapshot, LedgerEntry } from "@/types/dashboard";

export interface MonthlyFinancialPoint {
  monthKey: string;
  label: string;
  recurring: number;
  project: number;
  costs: number;
  net: number;
}

export interface EnrichedLedgerEntry extends LedgerEntry {
  clientName: string;
}

export interface FinancialMetrics {
  currentMonthKey: string;
  kpis: {
    monthRevenue: number;
    mrr: number;
    projectRevenue: number;
    monthCosts: number;
    marginPercent: number | null;
  };
  monthlySeries: MonthlyFinancialPoint[];
  entries: EnrichedLedgerEntry[];
}

export function computeFinancialMetrics(
  snapshot: DashboardSnapshot,
  now: Date = new Date(),
): FinancialMetrics {
  const currentMonthKey = getMonthKey(now);
  const clientNameById = new Map(snapshot.clients.map((client) => [client.id, client.company]));

  const currentMonthEntries = snapshot.ledger.filter((entry) =>
    entry.occurredOn.startsWith(currentMonthKey),
  );

  const recurringMonth = currentMonthEntries
    .filter((entry) => entry.type === "receita_recorrente")
    .reduce((sum, entry) => sum + entry.amount, 0);

  const projectRevenue = currentMonthEntries
    .filter((entry) => entry.type === "receita_projeto")
    .reduce((sum, entry) => sum + entry.amount, 0);

  const monthCosts = currentMonthEntries
    .filter((entry) => entry.type === "custo")
    .reduce((sum, entry) => sum + entry.amount, 0);

  const activeMrr = snapshot.clients
    .filter((client) => client.status === "ativo")
    .reduce((sum, client) => sum + client.monthlyRecurring, 0);

  const monthRevenue = recurringMonth + projectRevenue;
  const marginPercent = monthRevenue > 0 ? ((monthRevenue - monthCosts) / monthRevenue) * 100 : null;

  const months = getLastMonths(now, 6);
  const monthlySeries: MonthlyFinancialPoint[] = months.map(({ monthKey, label }) => {
    const inMonth = snapshot.ledger.filter((entry) => entry.occurredOn.startsWith(monthKey));
    const recurring = inMonth
      .filter((entry) => entry.type === "receita_recorrente")
      .reduce((sum, entry) => sum + entry.amount, 0);
    const project = inMonth
      .filter((entry) => entry.type === "receita_projeto")
      .reduce((sum, entry) => sum + entry.amount, 0);
    const costs = inMonth
      .filter((entry) => entry.type === "custo")
      .reduce((sum, entry) => sum + entry.amount, 0);
    return {
      monthKey,
      label,
      recurring,
      project,
      costs,
      net: recurring + project - costs,
    };
  });

  const entries: EnrichedLedgerEntry[] = snapshot.ledger
    .slice()
    .sort((a, b) => b.occurredOn.localeCompare(a.occurredOn))
    .map((entry) => ({
      ...entry,
      clientName: entry.clientId
        ? (clientNameById.get(entry.clientId) ?? "Cliente")
        : entry.category,
    }));

  return {
    currentMonthKey,
    kpis: {
      monthRevenue,
      mrr: activeMrr,
      projectRevenue,
      monthCosts,
      marginPercent,
    },
    monthlySeries,
    entries,
  };
}

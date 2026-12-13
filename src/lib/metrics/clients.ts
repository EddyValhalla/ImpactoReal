import { daysSince } from "@/lib/metrics/date-helpers";
import type { Client, DashboardSnapshot } from "@/types/dashboard";

export interface ClientWithMetrics extends Client {
  monthsActive: number;
  totalPaid: number;
  estimatedValueReturned: number;
  /** ((estimatedValueReturned - totalPaid) / totalPaid) * 100, or null when totalPaid is 0. */
  roiPercent: number | null;
}

export interface ClientCase {
  clientId: string;
  company: string;
  service: Client["service"];
  context: string;
  automation: string;
  result: string;
  monthlyHoursSaved: number;
  roiPercent: number | null;
}

export interface ClientTotals {
  monthlyHoursSaved: number;
  monthlyRecurring: number;
  totalPaid: number;
  estimatedValueReturned: number;
  overallRoiPercent: number | null;
}

export interface ClientMetrics {
  clients: ClientWithMetrics[];
  totals: ClientTotals;
  cases: ClientCase[];
}

export function computeClientMetrics(
  snapshot: DashboardSnapshot,
  now: Date = new Date(),
): ClientMetrics {
  const paidByClient = new Map<string, number>();
  for (const entry of snapshot.ledger) {
    if (!entry.clientId || entry.type === "custo") continue;
    paidByClient.set(entry.clientId, (paidByClient.get(entry.clientId) ?? 0) + entry.amount);
  }

  const clients: ClientWithMetrics[] = snapshot.clients.map((client) => {
    const days = daysSince(client.startedOn, now);
    const monthsActive = Math.max(1, Math.round(days / 30));
    const totalPaid = paidByClient.get(client.id) ?? 0;
    const estimatedValueReturned = client.monthlyHoursSaved * monthsActive * client.hourlyCost;
    const roiPercent =
      totalPaid > 0 ? ((estimatedValueReturned - totalPaid) / totalPaid) * 100 : null;

    return {
      ...client,
      monthsActive,
      totalPaid,
      estimatedValueReturned,
      roiPercent,
    };
  });

  const monthlyHoursSaved = clients.reduce((sum, c) => sum + c.monthlyHoursSaved, 0);
  const monthlyRecurring = clients.reduce((sum, c) => sum + c.monthlyRecurring, 0);
  const totalPaid = clients.reduce((sum, c) => sum + c.totalPaid, 0);
  const estimatedValueReturned = clients.reduce((sum, c) => sum + c.estimatedValueReturned, 0);
  const overallRoiPercent =
    totalPaid > 0 ? ((estimatedValueReturned - totalPaid) / totalPaid) * 100 : null;

  const cases: ClientCase[] = clients
    .filter(
      (c): c is ClientWithMetrics & { caseContext: string; caseAutomation: string; caseResult: string } =>
        Boolean(c.caseContext && c.caseAutomation && c.caseResult),
    )
    .map((c) => ({
      clientId: c.id,
      company: c.company,
      service: c.service,
      context: c.caseContext,
      automation: c.caseAutomation,
      result: c.caseResult,
      monthlyHoursSaved: c.monthlyHoursSaved,
      roiPercent: c.roiPercent,
    }));

  return {
    clients,
    totals: {
      monthlyHoursSaved,
      monthlyRecurring,
      totalPaid,
      estimatedValueReturned,
      overallRoiPercent,
    },
    cases,
  };
}

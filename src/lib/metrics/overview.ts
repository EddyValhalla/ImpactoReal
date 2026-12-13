import {
  computeDeltaPercent,
  daysUntilDate,
  getLastMonths,
  getMonthKey,
  isWithinDays,
} from "@/lib/metrics/date-helpers";
import type { DashboardSnapshot, LeadStage } from "@/types/dashboard";

export interface KpiValue {
  value: number;
  previous: number;
  deltaPercent: number | null;
}

export interface LeadsClosingsPoint {
  monthKey: string;
  label: string;
  leads: number;
  closings: number;
}

export interface FunnelStep {
  id: "leads" | "diagnostico" | "proposta" | "fechado";
  label: string;
  count: number;
  /** Percentage moving from previous step to this step (100% for the first step). */
  passRate: number;
}

export interface UpcomingAction {
  leadId: string;
  company: string;
  contactName: string;
  stage: LeadStage;
  action: string;
  dueOn: string;
  daysDelta: number;
  isOverdue: boolean;
}

export interface OverviewMetrics {
  kpis: {
    leadsReceived: KpiValue;
    diagnosticsDone: KpiValue;
    conversionRate: KpiValue;
    mrr: KpiValue;
    activeProjects: KpiValue;
    monthlyHoursSaved: KpiValue;
  };
  monthlyLeadsVsClosings: LeadsClosingsPoint[];
  funnel: FunnelStep[];
  upcomingActions: UpcomingAction[];
}

export function computeOverviewMetrics(
  snapshot: DashboardSnapshot,
  now: Date = new Date(),
): OverviewMetrics {
  const leads30 = snapshot.leads.filter((lead) => isWithinDays(lead.createdAt, now, 30, 0)).length;
  const leadsPrev30 = snapshot.leads.filter((lead) => isWithinDays(lead.createdAt, now, 60, 30)).length;

  const diag30 = snapshot.leads.filter((lead) => isWithinDays(lead.diagnosticAt, now, 30, 0)).length;
  const diagPrev30 = snapshot.leads.filter((lead) => isWithinDays(lead.diagnosticAt, now, 60, 30)).length;

  const totalLeads = snapshot.leads.length;
  const closedTotal = snapshot.leads.filter((lead) => lead.stage === "fechado").length;
  const conversionCurrent = totalLeads > 0 ? (closedTotal / totalLeads) * 100 : 0;

  const leadsBefore30 = snapshot.leads.filter((lead) => !isWithinDays(lead.createdAt, now, 30, 0));
  const closedBefore30 = leadsBefore30.filter(
    (lead) => lead.closedAt !== null && !isWithinDays(lead.closedAt, now, 30, 0),
  ).length;
  const conversionPrevious = leadsBefore30.length > 0 ? (closedBefore30 / leadsBefore30.length) * 100 : 0;

  const activeClients = snapshot.clients.filter((client) => client.status === "ativo");
  const activeOrOnboarding = snapshot.clients.filter(
    (client) => client.status === "ativo" || client.status === "onboarding",
  );

  const mrrCurrent = activeClients.reduce((sum, client) => sum + client.monthlyRecurring, 0);
  const prevMonthDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
  const prevMonthKey = getMonthKey(prevMonthDate);
  const mrrPrevious = snapshot.ledger
    .filter((entry) => entry.type === "receita_recorrente" && entry.occurredOn.startsWith(prevMonthKey))
    .reduce((sum, entry) => sum + entry.amount, 0);

  const activeProjectsCurrent = activeOrOnboarding.length;
  const activeProjectsPrevious = activeOrOnboarding.filter(
    (client) => !isWithinDays(client.startedOn, now, 30, 0),
  ).length;

  const hoursCurrent = activeOrOnboarding.reduce((sum, client) => sum + client.monthlyHoursSaved, 0);
  const hoursPrevious = activeOrOnboarding
    .filter((client) => !isWithinDays(client.startedOn, now, 30, 0))
    .reduce((sum, client) => sum + client.monthlyHoursSaved, 0);

  const months = getLastMonths(now, 6);
  const monthlyLeadsVsClosings: LeadsClosingsPoint[] = months.map(({ monthKey, label }) => ({
    monthKey,
    label,
    leads: snapshot.leads.filter((lead) => lead.createdAt.startsWith(monthKey)).length,
    closings: snapshot.leads.filter((lead) => lead.closedAt?.startsWith(monthKey)).length,
  }));

  const countLeads = snapshot.leads.length;
  const countDiag = snapshot.leads.filter((lead) => lead.diagnosticAt !== null).length;
  const countProp = snapshot.leads.filter((lead) => lead.proposalAt !== null).length;
  const countClosed = snapshot.leads.filter((lead) => lead.closedAt !== null).length;

  const ratio = (num: number, den: number) => (den > 0 ? (num / den) * 100 : 0);

  const funnel: FunnelStep[] = [
    { id: "leads", label: "Leads recebidos", count: countLeads, passRate: countLeads > 0 ? 100 : 0 },
    { id: "diagnostico", label: "Diagnóstico", count: countDiag, passRate: ratio(countDiag, countLeads) },
    { id: "proposta", label: "Proposta", count: countProp, passRate: ratio(countProp, countDiag) },
    { id: "fechado", label: "Fechado", count: countClosed, passRate: ratio(countClosed, countProp) },
  ];

  const upcomingActions: UpcomingAction[] = snapshot.leads
    .filter(
      (lead): lead is typeof lead & { nextAction: string; nextActionDueOn: string } =>
        lead.stage !== "fechado" &&
        lead.stage !== "perdido" &&
        Boolean(lead.nextAction) &&
        Boolean(lead.nextActionDueOn),
    )
    .map((lead) => {
      const daysDelta = daysUntilDate(lead.nextActionDueOn, now);
      return {
        leadId: lead.id,
        company: lead.company,
        contactName: lead.contactName,
        stage: lead.stage,
        action: lead.nextAction,
        dueOn: lead.nextActionDueOn,
        daysDelta,
        isOverdue: daysDelta < 0,
      };
    })
    .sort((a, b) => a.dueOn.localeCompare(b.dueOn));

  return {
    kpis: {
      leadsReceived: {
        value: leads30,
        previous: leadsPrev30,
        deltaPercent: computeDeltaPercent(leads30, leadsPrev30),
      },
      diagnosticsDone: {
        value: diag30,
        previous: diagPrev30,
        deltaPercent: computeDeltaPercent(diag30, diagPrev30),
      },
      conversionRate: {
        value: conversionCurrent,
        previous: conversionPrevious,
        deltaPercent: computeDeltaPercent(conversionCurrent, conversionPrevious),
      },
      mrr: {
        value: mrrCurrent,
        previous: mrrPrevious,
        deltaPercent: computeDeltaPercent(mrrCurrent, mrrPrevious),
      },
      activeProjects: {
        value: activeProjectsCurrent,
        previous: activeProjectsPrevious,
        deltaPercent: computeDeltaPercent(activeProjectsCurrent, activeProjectsPrevious),
      },
      monthlyHoursSaved: {
        value: hoursCurrent,
        previous: hoursPrevious,
        deltaPercent: computeDeltaPercent(hoursCurrent, hoursPrevious),
      },
    },
    monthlyLeadsVsClosings,
    funnel,
    upcomingActions,
  };
}

import { describe, expect, it } from "vitest";
import { createDemoProvider } from "@/lib/data/demo-adapter";
import { loadSnapshot } from "@/lib/data/provider";
import {
  computeAutomationMetrics,
  computeClientMetrics,
  computeCommercialMetrics,
  computeFinancialMetrics,
  computeOverviewMetrics,
} from "@/lib/metrics";
import type { DashboardSnapshot } from "@/types/dashboard";

const NOW = new Date("2026-12-13T18:00:00.000Z");

const EMPTY_SNAPSHOT: DashboardSnapshot = {
  provider: "supabase",
  generatedAt: NOW.toISOString(),
  leads: [],
  clients: [],
  automations: [],
  executions: [],
  ledger: [],
};

describe("domain metrics — demo snapshot", () => {
  it("computes overview KPIs, 6-month series, 4-step funnel and upcoming actions", async () => {
    const snapshot = await loadSnapshot(createDemoProvider(NOW), NOW);
    const overview = computeOverviewMetrics(snapshot, NOW);

    expect(overview.kpis.mrr.value).toBe(5500);
    expect(overview.kpis.activeProjects.value).toBe(4);
    expect(overview.kpis.monthlyHoursSaved.value).toBe(157);
    expect(overview.kpis.conversionRate.value).toBeCloseTo((4 / 22) * 100, 1);

    expect(overview.monthlyLeadsVsClosings).toHaveLength(6);
    expect(overview.funnel).toHaveLength(4);
    expect(overview.funnel[0].passRate).toBe(100);
    expect(overview.funnel[3].count).toBe(4);

    expect(overview.upcomingActions.length).toBeGreaterThan(0);
    expect(overview.upcomingActions.some((a) => a.isOverdue)).toBe(true);
  });

  it("computes commercial metrics with stalled leads > 7 days and breakdowns", async () => {
    const snapshot = await loadSnapshot(createDemoProvider(NOW), NOW);
    const commercial = computeCommercialMetrics(snapshot, NOW);

    expect(commercial.stageSummary).toHaveLength(5);
    expect(commercial.stalledCount).toBeGreaterThan(0);
    expect(commercial.leads.filter((l) => l.isStalled).every((l) => l.daysStalled > 7)).toBe(true);
    expect(commercial.byOrigin.reduce((s, item) => s + item.count, 0)).toBe(snapshot.leads.length);
    expect(commercial.bySegment.reduce((s, item) => s + item.share, 0)).toBeCloseTo(100, 1);
  });

  it("computes client totals and ROI derived from ledger entries", async () => {
    const snapshot = await loadSnapshot(createDemoProvider(NOW), NOW);
    const clients = computeClientMetrics(snapshot, NOW);

    expect(clients.clients).toHaveLength(4);
    expect(clients.totals.monthlyHoursSaved).toBe(157);
    expect(clients.totals.monthlyRecurring).toBe(5500);
    expect(clients.totals.totalPaid).toBeGreaterThan(0);
    expect(clients.totals.overallRoiPercent).not.toBeNull();
    expect(clients.cases.length).toBe(4);
  });

  it("computes automation health and flags failing workflows", async () => {
    const snapshot = await loadSnapshot(createDemoProvider(NOW), NOW);
    const automations = computeAutomationMetrics(snapshot);

    expect(automations.automations).toHaveLength(7);
    expect(automations.failingAutomations).toHaveLength(1);
    expect(automations.failingAutomations[0].name).toContain("prazos processuais");
    expect(automations.recentExecutions.length).toBeLessThanOrEqual(20);
    expect(automations.overallSuccessRate).toBeGreaterThan(80);
  });

  it("computes financial KPIs and 6-month recurring/project/cost series consistently with overview MRR", async () => {
    const snapshot = await loadSnapshot(createDemoProvider(NOW), NOW);
    const overview = computeOverviewMetrics(snapshot, NOW);
    const financial = computeFinancialMetrics(snapshot, NOW);

    expect(financial.kpis.mrr).toBe(overview.kpis.mrr.value);
    expect(financial.monthlySeries).toHaveLength(6);
    expect(financial.kpis.monthRevenue).toBeGreaterThan(0);
    expect(financial.kpis.monthCosts).toBeGreaterThan(0);
    expect(financial.kpis.marginPercent).toBeGreaterThan(0);
    expect(financial.entries.length).toBe(snapshot.ledger.length);
  });
});

describe("domain metrics — empty snapshot resilience (no NaN / Infinity)", () => {
  it("handles completely empty datasets without NaN or Infinity", () => {
    const overview = computeOverviewMetrics(EMPTY_SNAPSHOT, NOW);
    const commercial = computeCommercialMetrics(EMPTY_SNAPSHOT, NOW);
    const clients = computeClientMetrics(EMPTY_SNAPSHOT, NOW);
    const automations = computeAutomationMetrics(EMPTY_SNAPSHOT);
    const financial = computeFinancialMetrics(EMPTY_SNAPSHOT, NOW);

    expect(Number.isFinite(overview.kpis.conversionRate.value)).toBe(true);
    expect(overview.funnel.every((step) => step.count === 0 && step.passRate === 0)).toBe(true);
    expect(commercial.openPipelineValue).toBe(0);
    expect(clients.totals.overallRoiPercent).toBeNull();
    expect(automations.overallSuccessRate).toBeNull();
    expect(financial.kpis.marginPercent).toBeNull();
  });
});

import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { createDemoProvider } from "@/lib/data/demo-adapter";
import { loadSnapshot, type DataProvider } from "@/lib/data/provider";
import { createSupabaseProvider } from "@/lib/data/supabase-adapter";
import { mapClient, mapLead } from "@/lib/data/supabase-rows";
import type { SupabaseClient } from "@supabase/supabase-js";

const NOW = new Date("2026-12-13T15:00:00.000Z");
const DAY_MS = 86_400_000;

describe("DataProvider contract — demo adapter", () => {
  const provider = createDemoProvider(NOW);

  it("loads a complete snapshot tagged as demo", async () => {
    const snapshot = await loadSnapshot(provider, NOW);
    expect(snapshot.provider).toBe("demo");
    expect(snapshot.leads.length).toBeGreaterThan(0);
    expect(snapshot.clients.length).toBeGreaterThanOrEqual(3);
    expect(snapshot.clients.length).toBeLessThanOrEqual(5);
    expect(snapshot.automations.length).toBeGreaterThan(0);
    expect(snapshot.executions.length).toBeGreaterThan(0);
    expect(snapshot.ledger.length).toBeGreaterThan(0);
  });

  it("is deterministic for a fixed clock", async () => {
    const again = createDemoProvider(NOW);
    expect(await again.listLeads()).toEqual(await provider.listLeads());
    expect(await again.listExecutions()).toEqual(await provider.listExecutions());
  });

  it("returns copies so callers cannot mutate the seed", async () => {
    const first = await provider.listClients();
    first[0].company = "ALTERADO";
    const second = await provider.listClients();
    expect(second[0].company).not.toBe("ALTERADO");
  });

  it("has unique ids and valid foreign keys", async () => {
    const s = await loadSnapshot(provider, NOW);
    for (const rows of [s.leads, s.clients, s.automations, s.executions, s.ledger]) {
      expect(new Set(rows.map((r) => r.id)).size).toBe(rows.length);
    }
    const clientIds = new Set(s.clients.map((c) => c.id));
    const automationIds = new Set(s.automations.map((a) => a.id));
    expect(s.automations.every((a) => a.clientId === null || clientIds.has(a.clientId))).toBe(true);
    expect(s.executions.every((e) => automationIds.has(e.automationId))).toBe(true);
    expect(s.ledger.every((l) => l.clientId === null || clientIds.has(l.clientId))).toBe(true);
  });

  it("matches the business profile: MRR 4–9k, project tickets 2–12k", async () => {
    const s = await loadSnapshot(provider, NOW);
    const mrr = s.clients.filter((c) => c.status === "ativo").reduce((sum, c) => sum + c.monthlyRecurring, 0);
    expect(mrr).toBeGreaterThanOrEqual(4000);
    expect(mrr).toBeLessThanOrEqual(9000);
    const projects = s.ledger.filter((l) => l.type === "receita_projeto");
    expect(projects.length).toBe(s.clients.length);
    expect(projects.every((p) => p.amount >= 2000 && p.amount <= 12000)).toBe(true);
  });

  it("never dates anything in the future and covers six ledger months", async () => {
    const s = await loadSnapshot(provider, NOW);
    expect(s.ledger.every((l) => new Date(`${l.occurredOn}T12:00:00Z`).getTime() <= NOW.getTime())).toBe(true);
    expect(s.executions.every((e) => new Date(e.startedAt).getTime() <= NOW.getTime())).toBe(true);
    const months = new Set(s.ledger.map((l) => l.occurredOn.slice(0, 7)));
    expect(months.size).toBeGreaterThanOrEqual(6);
  });

  it("exercises the states the UI must handle", async () => {
    const s = await loadSnapshot(provider, NOW);
    const open = s.leads.filter((l) => l.stage !== "fechado" && l.stage !== "perdido");
    const stalled = open.filter((l) => (NOW.getTime() - new Date(l.lastContactAt).getTime()) / DAY_MS > 7);
    expect(stalled.length).toBeGreaterThan(0);
    expect(open.some((l) => l.nextActionDueOn && l.nextActionDueOn < "2026-12-13")).toBe(true);
    expect(s.automations.map((a) => a.status)).toEqual(expect.arrayContaining(["ativa", "pausada", "erro"]));
    const failing = s.automations.find((a) => a.status === "erro");
    const recent = s.executions.filter((e) => e.automationId === failing?.id).slice(0, 3);
    expect(recent.every((e) => e.status === "erro" && e.errorMessage)).toBe(true);
  });

  it("keeps funnel timestamps consistent with the stage", async () => {
    const s = await loadSnapshot(provider, NOW);
    for (const lead of s.leads) {
      if (lead.stage === "fechado") expect(lead.closedAt).not.toBeNull();
      if (lead.proposalAt) expect(lead.diagnosticAt).not.toBeNull();
      if (lead.closedAt) expect(lead.proposalAt).not.toBeNull();
    }
  });
});

describe("DataProvider contract — supabase adapter", () => {
  const leadRow = {
    id: "5f0c1d0e-0000-4000-8000-000000000001",
    company: "Clínica Teste",
    contact_name: "Maria",
    segment: "clinica",
    origin: "google",
    stage: "novo",
    estimated_value: "4500.50",
    created_at: "2026-12-01T10:00:00Z",
    diagnostic_at: null,
    proposal_at: null,
    closed_at: null,
    last_contact_at: "2026-12-10T10:00:00Z",
    next_action: null,
    next_action_due_on: null,
  };

  function fakeClient(result: { data: unknown[] | null; error: { message: string } | null }): SupabaseClient {
    const query = {
      select: () => query,
      order: () => query,
      limit: () => Promise.resolve(result),
    };
    return { from: () => query } as unknown as SupabaseClient;
  }

  it("maps snake_case rows and coerces numeric strings", () => {
    const lead = mapLead(leadRow);
    expect(lead.contactName).toBe("Maria");
    expect(lead.estimatedValue).toBe(4500.5);
  });

  it("rejects rows that violate the schema (enum drift)", () => {
    expect(() => mapLead({ ...leadRow, stage: "ganho" })).toThrow();
    expect(() => mapClient({ id: "x" })).toThrow();
  });

  it("exposes the same interface as the demo adapter", async () => {
    const provider: DataProvider = createSupabaseProvider(fakeClient({ data: [leadRow], error: null }));
    expect(provider.kind).toBe("supabase");
    const leads = await provider.listLeads();
    expect(leads).toHaveLength(1);
    expect(leads[0].company).toBe("Clínica Teste");
  });

  it("surfaces database errors instead of returning empty data", async () => {
    const provider = createSupabaseProvider(fakeClient({ data: null, error: { message: "permission denied" } }));
    await expect(provider.listLeads()).rejects.toThrow(/permission denied/);
  });

  it("treats a missing result set as empty (RLS without session)", async () => {
    const provider = createSupabaseProvider(fakeClient({ data: [], error: null }));
    expect(await provider.listLeads()).toEqual([]);
  });
});

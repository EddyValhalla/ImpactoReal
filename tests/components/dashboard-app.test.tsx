// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DashboardApp } from "@/components/dashboard/dashboard-app";
import { createDemoProvider } from "@/lib/data/demo-adapter";
import { loadSnapshot } from "@/lib/data/provider";
import type { DashboardSnapshot } from "@/types/dashboard";

const mockPush = vi.fn();
const mockRefresh = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush, refresh: mockRefresh }),
}));

const NOW = new Date("2026-12-13T18:00:00.000Z");

describe("DashboardApp — Passo C integration", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    });
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("renders real provider data across all 6 modules in demo mode", async () => {
    const snapshot = await loadSnapshot(createDemoProvider(NOW), NOW);

    render(
      <DashboardApp
        initialSnapshot={snapshot}
        initialError={null}
        providerMode="demo"
        userEmail={null}
      />,
    );

    expect(screen.getByText("Modo demonstração")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Sair$/i })).not.toBeInTheDocument();
    expect(screen.getByText(/Resumo diário de prazos processuais/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Comercial" }));
    expect(screen.getByLabelText("Tabela de leads")).toBeInTheDocument();
    expect(screen.getByText("Clínica Sorriso Pleno")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Clientes e Resultados" }));
    expect(screen.getByLabelText("Carteira de clientes")).toBeInTheDocument();
    expect(screen.getAllByText("Clínica Aurora Odontologia").length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole("button", { name: "Automações" }));
    expect(screen.getByLabelText("Saúde dos fluxos n8n")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Financeiro" }));
    expect(screen.getByLabelText("Tabela de lançamentos")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Diagnóstico" }));
    expect(screen.getByLabelText("Selecionar cliente do diagnóstico")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Imprimir PDF/i })).toBeInTheDocument();
  });

  it("shows error state and recovers via retry", async () => {
    const snapshot = await loadSnapshot(createDemoProvider(NOW), NOW);
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify(snapshot), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    render(
      <DashboardApp
        initialSnapshot={null}
        initialError="Falha temporária no servidor."
        providerMode="demo"
        userEmail={null}
      />,
    );

    expect(screen.getByRole("alert")).toHaveTextContent("Falha temporária no servidor.");
    fireEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));

    await waitFor(() => {
      expect(screen.getByRole("status")).toHaveTextContent(/Dados atualizados às/);
    });
    expect(screen.getByText("MRR")).toBeInTheDocument();
  });

  it("renders empty state when snapshot arrays are empty", () => {
    const emptySnapshot: DashboardSnapshot = {
      provider: "supabase",
      generatedAt: NOW.toISOString(),
      leads: [],
      clients: [],
      automations: [],
      executions: [],
      ledger: [],
    };

    render(
      <DashboardApp
        initialSnapshot={emptySnapshot}
        initialError={null}
        providerMode="supabase"
        userEmail="fundador@impactoreal.com.br"
      />,
    );

    expect(screen.getByText("Supabase ativo")).toBeInTheDocument();
    expect(screen.getByText("fundador@impactoreal.com.br")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sair" })).toBeInTheDocument();
    expect(screen.getByText("Nenhum dado registrado ainda")).toBeInTheDocument();
  });
});

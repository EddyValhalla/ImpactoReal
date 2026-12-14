// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DashboardApp } from "@/components/dashboard/dashboard-app";
import { createDemoProvider } from "@/lib/data/demo-adapter";
import { loadSnapshot } from "@/lib/data/provider";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

const NOW = new Date("2026-12-13T18:00:00.000Z");

describe("CRUD modals and Commercial Kanban (demo mode)", () => {
  beforeEach(() => {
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

  it("creates a lead, switches to Kanban and moves a lead stage", async () => {
    const snapshot = await loadSnapshot(createDemoProvider(NOW), NOW);
    render(
      <DashboardApp
        initialSnapshot={snapshot}
        initialError={null}
        providerMode="demo"
        userEmail={null}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Comercial" }));
    fireEvent.click(screen.getByRole("button", { name: /Novo lead/i }));

    fireEvent.change(screen.getByLabelText("Empresa"), { target: { value: "Clínica Teste Kanban" } });
    fireEvent.change(screen.getByLabelText("Contato"), { target: { value: "Dr. Lucas" } });
    fireEvent.click(screen.getByRole("button", { name: "Cadastrar lead" }));

    await waitFor(() => {
      expect(screen.getByText("Clínica Teste Kanban")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: "Kanban" }));
    expect(screen.getByLabelText("Pipeline kanban de leads")).toBeInTheDocument();

    const stageSelect = screen.getByLabelText("Mover etapa de Clínica Teste Kanban");
    fireEvent.change(stageSelect, { target: { value: "proposta" } });

    await waitFor(() => {
      expect(screen.getByText(/Etapa movida localmente/)).toBeInTheDocument();
    });
  });

  it("creates a client in ClientsModule and a ledger entry in FinancialModule", async () => {
    const snapshot = await loadSnapshot(createDemoProvider(NOW), NOW);
    render(
      <DashboardApp
        initialSnapshot={snapshot}
        initialError={null}
        providerMode="demo"
        userEmail={null}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Clientes e Resultados" }));
    fireEvent.click(screen.getByRole("button", { name: /Novo cliente/i }));
    fireEvent.change(screen.getByLabelText("Empresa"), { target: { value: "Grupo Horizonte" } });
    fireEvent.click(screen.getByRole("button", { name: "Cadastrar cliente" }));

    await waitFor(() => {
      expect(screen.getAllByText("Grupo Horizonte").length).toBeGreaterThan(0);
    });

    fireEvent.click(screen.getByRole("button", { name: "Financeiro" }));
    fireEvent.click(screen.getByRole("button", { name: /Novo lançamento/i }));
    fireEvent.change(screen.getByLabelText("Descrição"), { target: { value: "Implantação CRM Horizonte" } });
    fireEvent.change(screen.getByLabelText("Valor (R$)"), { target: { value: "4500" } });
    fireEvent.click(screen.getByRole("button", { name: "Registrar lançamento" }));

    await waitFor(() => {
      expect(screen.getByText("Implantação CRM Horizonte")).toBeInTheDocument();
    });
  });
});

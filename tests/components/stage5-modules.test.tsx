// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AutomationsModule } from "@/components/modules/automations-module";
import { ClientsModule } from "@/components/modules/clients-module";
import { FinancialModule } from "@/components/modules/financial-module";
import { createDemoProvider } from "@/lib/data/demo-adapter";
import { loadSnapshot } from "@/lib/data/provider";

const NOW = new Date("2026-12-13T18:00:00.000Z");

describe("Stage 5 — Clients, Automations and Financial modules", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("renders client cards, comparative table with totals footer, hours chart and cases", async () => {
    const snapshot = await loadSnapshot(createDemoProvider(NOW), NOW);

    render(
      <ClientsModule
        snapshot={snapshot}
        providerMode="demo"
        onSaveClient={vi.fn().mockResolvedValue(null)}
        onDeleteClient={vi.fn().mockResolvedValue(null)}
      />,
    );

    expect(screen.getByLabelText("Carteira de clientes")).toBeInTheDocument();
    expect(screen.getByText("Total (4)")).toBeInTheDocument();
    expect(screen.getByText("Horas economizadas por cliente (mês)")).toBeInTheDocument();
    expect(screen.getByText("Cases documentados")).toBeInTheDocument();
  });

  it("renders persistent error banner, status filter and backend n8n retry in AutomationsModule", async () => {
    const snapshot = await loadSnapshot(createDemoProvider(NOW), NOW);
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ error: "Webhook n8n não configurado no servidor." }), {
        status: 503,
        headers: { "Content-Type": "application/json" },
      }),
    );

    render(<AutomationsModule snapshot={snapshot} onRefresh={vi.fn()} />);

    expect(screen.getByRole("alert")).toHaveTextContent(/automação em erro/i);
    expect(screen.getByLabelText("Últimas execuções")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Reexecutar via n8n/i }));

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        "/api/n8n/trigger",
        expect.objectContaining({ method: "POST" }),
      );
      expect(screen.getByText("Webhook n8n não configurado no servidor.")).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText("Filtrar automações por status"), {
      target: { value: "pausada" },
    });
    expect(screen.getByText("Sincronização de estoque → planilha")).toBeInTheDocument();
  });

  it("renders financial KPIs, 6-month chart and filterable ledger table", async () => {
    const snapshot = await loadSnapshot(createDemoProvider(NOW), NOW);

    render(
      <FinancialModule
        snapshot={snapshot}
        providerMode="demo"
        onCreateEntry={vi.fn().mockResolvedValue(null)}
        onDeleteEntry={vi.fn().mockResolvedValue(null)}
      />,
    );

    expect(screen.getByLabelText("Indicadores financeiros")).toBeInTheDocument();
    expect(screen.getByText("Recorrente vs. Projeto com linha de custos")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Filtrar lançamentos por tipo"), {
      target: { value: "custo" },
    });
    expect(screen.getAllByText("Hospedagem do n8n e banco de dados").length).toBeGreaterThan(0);

    fireEvent.change(screen.getByLabelText("Buscar lançamento"), {
      target: { value: "nao-existe-xyz" },
    });
    expect(screen.getByText("Nenhum lançamento encontrado")).toBeInTheDocument();
  });
});

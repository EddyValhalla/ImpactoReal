// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CommercialModule } from "@/components/modules/commercial-module";
import { OverviewModule } from "@/components/modules/overview-module";
import { createDemoProvider } from "@/lib/data/demo-adapter";
import { loadSnapshot } from "@/lib/data/provider";

const NOW = new Date("2026-12-13T18:00:00.000Z");

describe("Stage 4 — OverviewModule and CommercialModule", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders all 6 KPI cards, 4-stage funnel and overdue upcoming actions in OverviewModule", async () => {
    const snapshot = await loadSnapshot(createDemoProvider(NOW), NOW);
    const onNavigate = vi.fn();

    render(<OverviewModule snapshot={snapshot} onRefresh={vi.fn()} onNavigate={onNavigate} />);

    const kpiSection = screen.getByLabelText("Indicadores principais");
    expect(within(kpiSection).getByText("Leads recebidos (30d)")).toBeInTheDocument();
    expect(within(kpiSection).getByText("Diagnósticos realizados (30d)")).toBeInTheDocument();
    expect(within(kpiSection).getByText("Taxa de conversão")).toBeInTheDocument();
    expect(within(kpiSection).getByText("MRR")).toBeInTheDocument();
    expect(within(kpiSection).getByText("Projetos ativos")).toBeInTheDocument();
    expect(within(kpiSection).getByText("Horas economizadas / mês")).toBeInTheDocument();

    expect(screen.getByText("Leads vs. Fechamentos (6 meses)")).toBeInTheDocument();
    expect(screen.getByText("Funil de vendas")).toBeInTheDocument();
    expect(screen.getByText("Próximas ações")).toBeInTheDocument();
    expect(screen.getAllByText(/Atrasado \d+d/).length).toBeGreaterThan(0);

    // Alert banner shortcut navigates to automations
    fireEvent.click(screen.getByRole("button", { name: "Ver automações" }));
    expect(onNavigate).toHaveBeenCalledWith("automations");
  });

  it("filters, searches, sorts and highlights stalled leads (> 7 days) in CommercialModule", async () => {
    const snapshot = await loadSnapshot(createDemoProvider(NOW), NOW);

    render(
      <CommercialModule
        snapshot={snapshot}
        providerMode="demo"
        onRefresh={vi.fn()}
        onSaveLead={vi.fn().mockResolvedValue(null)}
        onDeleteLead={vi.fn().mockResolvedValue(null)}
        onMoveLeadStage={vi.fn().mockResolvedValue(null)}
      />,
    );

    expect(screen.getByText(/parados há mais de 7 dias/)).toBeInTheDocument();
    expect(screen.getByText("Leads por origem")).toBeInTheDocument();
    expect(screen.getByText("Distribuição por segmento")).toBeInTheDocument();

    // Filter by search term
    const search = screen.getByLabelText("Buscar lead por empresa ou contato");
    fireEvent.change(search, { target: { value: "Sorriso Pleno" } });
    expect(screen.getByText("Clínica Sorriso Pleno")).toBeInTheDocument();
    expect(screen.queryByText("Loja Bella Casa")).not.toBeInTheDocument();

    // Search with no match renders empty state with clear button
    fireEvent.change(search, { target: { value: "empresa-inexistente-xyz" } });
    expect(screen.getByText("Nenhum lead corresponde aos filtros")).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole("button", { name: "Limpar filtros" })[0]);
    expect(screen.getByText("Loja Bella Casa")).toBeInTheDocument();

    // Sort by Empresa toggles aria-sort
    const companyHeader = screen.getByRole("columnheader", { name: /Empresa/i });
    const sortBtn = within(companyHeader).getByRole("button");
    fireEvent.click(sortBtn);
    expect(companyHeader).toHaveAttribute("aria-sort", "ascending");
  });
});

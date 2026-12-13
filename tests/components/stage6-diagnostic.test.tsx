// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DiagnosticModule } from "@/components/modules/diagnostic-module";
import { createDemoProvider } from "@/lib/data/demo-adapter";
import { loadSnapshot } from "@/lib/data/provider";
import type { DashboardSnapshot } from "@/types/dashboard";

const NOW = new Date("2026-12-13T18:00:00.000Z");

describe("Stage 6 — DiagnosticModule (presentation mode)", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("navigates across all 5 slides using ArrowRight and ArrowLeft keyboard keys", async () => {
    const snapshot = await loadSnapshot(createDemoProvider(NOW), NOW);

    render(<DiagnosticModule snapshot={snapshot} onRefresh={vi.fn()} />);

    expect(screen.getByText(/Slide 1 de 5/)).toBeInTheDocument();
    expect(screen.getAllByText(/AUTOMAÇÃO QUE DEVOLVE TEMPO/).length).toBeGreaterThan(0);

    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(screen.getByText(/Slide 2 de 5/)).toBeInTheDocument();

    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(screen.getByText(/Slide 3 de 5/)).toBeInTheDocument();

    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(screen.getByText(/Slide 4 de 5/)).toBeInTheDocument();

    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(screen.getByText(/Slide 5 de 5/)).toBeInTheDocument();

    fireEvent.keyDown(window, { key: "ArrowLeft" });
    expect(screen.getByText(/Slide 4 de 5/)).toBeInTheDocument();
  });

  it("triggers window.print when clicking Imprimir PDF and switches clients via selector", async () => {
    const snapshot = await loadSnapshot(createDemoProvider(NOW), NOW);
    const printSpy = vi.spyOn(window, "print").mockImplementation(() => {});

    render(<DiagnosticModule snapshot={snapshot} onRefresh={vi.fn()} />);

    fireEvent.click(screen.getByRole("button", { name: /Imprimir PDF/i }));
    expect(printSpy).toHaveBeenCalledTimes(1);

    const select = screen.getByLabelText("Selecionar cliente do diagnóstico") as HTMLSelectElement;
    expect(select.options.length).toBeGreaterThan(1);
    fireEvent.change(select, { target: { value: select.options[1].value } });
    expect(screen.getByText(/Slide 1 de 5/)).toBeInTheDocument();
  });

  it("renders empty state when no lead is in diagnostic or proposal stage", () => {
    const emptySnapshot: DashboardSnapshot = {
      provider: "supabase",
      generatedAt: NOW.toISOString(),
      leads: [],
      clients: [],
      automations: [],
      executions: [],
      ledger: [],
    };

    render(<DiagnosticModule snapshot={emptySnapshot} onRefresh={vi.fn()} />);
    expect(screen.getByText("Nenhum diagnóstico pronto para apresentação")).toBeInTheDocument();
  });
});

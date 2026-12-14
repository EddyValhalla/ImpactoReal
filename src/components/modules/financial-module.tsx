"use client";

import { useMemo, useState } from "react";
import { Plus, Search, Trash2 } from "lucide-react";
import { RevenueCostChart } from "@/components/charts/revenue-cost-chart";
import { LedgerFormModal, type LedgerFormValues } from "@/components/modules/ledger-form-modal";
import { Badge, type Tone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, SectionLabel } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { StateView } from "@/components/ui/state-view";
import {
  DataTableWrapper,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/cn";
import {
  ENTRY_TYPE_LABELS,
  formatCurrency,
  formatDateBR,
  formatMonthShort,
  formatPercent,
} from "@/lib/format";
import { computeFinancialMetrics } from "@/lib/metrics";
import { ENTRY_TYPES, type DashboardSnapshot, type EntryType } from "@/types/dashboard";

interface FinancialModuleProps {
  snapshot: DashboardSnapshot;
  providerMode: "demo" | "supabase";
  onCreateEntry: (values: LedgerFormValues) => Promise<string | null>;
  onDeleteEntry: (id: string) => Promise<string | null>;
}

const ENTRY_TONE: Record<EntryType, Tone> = {
  receita_recorrente: "positive",
  receita_projeto: "neutral",
  custo: "danger",
};

export function FinancialModule({
  snapshot,
  providerMode,
  onCreateEntry,
  onDeleteEntry,
}: FinancialModuleProps) {
  const now = useMemo(() => new Date(snapshot.generatedAt), [snapshot.generatedAt]);
  const financial = useMemo(() => computeFinancialMetrics(snapshot, now), [snapshot, now]);

  const [typeFilter, setTypeFilter] = useState<EntryType | "todos">("todos");
  const [query, setQuery] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const filteredEntries = useMemo(() => {
    const q = query.trim().toLowerCase();
    return financial.entries.filter((entry) => {
      if (typeFilter !== "todos" && entry.type !== typeFilter) return false;
      if (q.length > 0) {
        const hay = `${entry.description} ${entry.clientName} ${entry.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [financial.entries, typeFilter, query]);

  async function handleDelete(id: string) {
    if (confirmDeleteId !== id) {
      setConfirmDeleteId(id);
      return;
    }
    setDeletingId(id);
    try {
      await onDeleteEntry(id);
    } finally {
      setDeletingId(null);
      setConfirmDeleteId(null);
    }
  }

  const { kpis } = financial;
  const monthLabel = formatMonthShort(financial.currentMonthKey);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-13 text-muted tabular-nums">
          Competência atual: <strong className="text-fg">{monthLabel}</strong> · {snapshot.ledger.length}{" "}
          {snapshot.ledger.length === 1 ? "lançamento" : "lançamentos"} no histórico
        </p>
        <Button variant="primary" onClick={() => setModalOpen(true)}>
          <Plus aria-hidden="true" className="h-4 w-4" />
          <span>Novo lançamento</span>
        </Button>
      </div>

      {snapshot.ledger.length === 0 ? (
        <StateView
          kind="empty"
          title="Nenhum lançamento financeiro"
          description="Registre mensalidades, projetos e custos operacionais para acompanhar receita e margem."
          actionLabel="Registrar primeiro lançamento"
          onAction={() => setModalOpen(true)}
        />
      ) : (
        <>
          {/* 5 Financial KPIs — Lime reserved for month revenue only */}
          <section
            aria-label="Indicadores financeiros"
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5"
          >
            <Card className="ir-enter p-5">
              <SectionLabel>Receita ({monthLabel})</SectionLabel>
              <p className="mt-2 text-24 font-bold leading-none tracking-[-0.03em] text-lime tabular-nums">
                {formatCurrency(kpis.monthRevenue)}
              </p>
            </Card>

            <Card className="ir-enter p-5">
              <SectionLabel>MRR ativo</SectionLabel>
              <p className="mt-2 text-24 font-bold leading-none tracking-[-0.03em] text-fg tabular-nums">
                {formatCurrency(kpis.mrr)}
              </p>
            </Card>

            <Card className="ir-enter p-5">
              <SectionLabel>Projetos ({monthLabel})</SectionLabel>
              <p className="mt-2 text-24 font-bold leading-none tracking-[-0.03em] text-fg tabular-nums">
                {formatCurrency(kpis.projectRevenue)}
              </p>
            </Card>

            <Card className="ir-enter p-5">
              <SectionLabel>Custos ({monthLabel})</SectionLabel>
              <p className="mt-2 text-24 font-bold leading-none tracking-[-0.03em] text-danger tabular-nums">
                {formatCurrency(kpis.monthCosts)}
              </p>
            </Card>

            <Card className="ir-enter p-5">
              <SectionLabel>Margem ({monthLabel})</SectionLabel>
              <p
                className={cn(
                  "mt-2 text-24 font-bold leading-none tracking-[-0.03em] tabular-nums",
                  kpis.marginPercent === null
                    ? "text-muted"
                    : kpis.marginPercent >= 0
                      ? "text-positive"
                      : "text-danger",
                )}
              >
                {kpis.marginPercent !== null ? formatPercent(kpis.marginPercent, 1) : "—"}
              </p>
            </Card>
          </section>

          {/* Stacked bars (recurring vs project) + overlaid costs line */}
          <Card className="p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <SectionLabel>Histórico de 6 meses</SectionLabel>
                <h2 className="mt-1 text-20 font-bold tracking-[-0.02em]">
                  Recorrente vs. Projeto com linha de custos
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-4 text-12 text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <span aria-hidden="true" className="h-2.5 w-2.5 rounded-control bg-muted" />
                  Recorrente
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span aria-hidden="true" className="h-2.5 w-2.5 rounded-control bg-chumbo" />
                  Projeto
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span aria-hidden="true" className="h-0.5 w-4 rounded-pill bg-danger" />
                  Custos
                </span>
              </div>
            </div>
            <RevenueCostChart data={financial.monthlySeries} />
          </Card>

          {/* Ledger table */}
          <section aria-label="Tabela de lançamentos" className="space-y-4">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div>
                <SectionLabel>Movimentação</SectionLabel>
                <h2 className="mt-1 text-20 font-bold tracking-[-0.02em]">Lançamentos</h2>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative w-full sm:w-64">
                  <Search
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                  />
                  <Input
                    type="search"
                    aria-label="Buscar lançamento"
                    placeholder="Buscar descrição ou cliente..."
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    className="pl-9"
                  />
                </div>

                <Select
                  aria-label="Filtrar lançamentos por tipo"
                  value={typeFilter}
                  onChange={(event) => setTypeFilter(event.target.value as EntryType | "todos")}
                >
                  <option value="todos">Todos os tipos</option>
                  {ENTRY_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {ENTRY_TYPE_LABELS[type]}
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            {filteredEntries.length === 0 ? (
              <StateView
                kind="empty"
                title="Nenhum lançamento encontrado"
                description="Ajuste a busca ou o filtro de tipo para visualizar os registros."
                actionLabel="Limpar filtros"
                onAction={() => {
                  setQuery("");
                  setTypeFilter("todos");
                }}
              />
            ) : (
              <DataTableWrapper>
                <Table>
                  <TableHead>
                    <TableRow className="hover:bg-transparent">
                      <TableHeaderCell stickyFirst>Descrição</TableHeaderCell>
                      <TableHeaderCell>Tipo</TableHeaderCell>
                      <TableHeaderCell>Cliente / Categoria</TableHeaderCell>
                      <TableHeaderCell align="right">Data</TableHeaderCell>
                      <TableHeaderCell align="right">Valor</TableHeaderCell>
                      <TableHeaderCell align="right">Ações</TableHeaderCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {filteredEntries.map((entry) => {
                      const isConfirming = confirmDeleteId === entry.id;
                      return (
                        <TableRow key={entry.id}>
                          <TableCell stickyFirst>{entry.description}</TableCell>
                          <TableCell>
                            <Badge tone={ENTRY_TONE[entry.type]}>
                              {ENTRY_TYPE_LABELS[entry.type]}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-muted">{entry.clientName}</TableCell>
                          <TableCell align="right" className="text-muted">
                            {formatDateBR(entry.occurredOn)}
                          </TableCell>
                          <TableCell
                            align="right"
                            className={cn(
                              "font-semibold",
                              entry.type === "custo" ? "text-danger" : "text-positive",
                            )}
                          >
                            {entry.type === "custo"
                              ? `- ${formatCurrency(entry.amount)}`
                              : formatCurrency(entry.amount)}
                          </TableCell>
                          <TableCell align="right">
                            <button
                              type="button"
                              disabled={deletingId === entry.id}
                              aria-label={
                                isConfirming
                                  ? `Confirmar exclusão de ${entry.description}`
                                  : `Excluir ${entry.description}`
                              }
                              onClick={() => void handleDelete(entry.id)}
                              className={cn(
                                "inline-flex h-8 items-center justify-center gap-1 rounded-control px-2 text-12 transition-colors disabled:opacity-50",
                                isConfirming
                                  ? "border border-danger/30 bg-danger/10 font-medium text-danger"
                                  : "text-muted hover:bg-surface-2 hover:text-danger",
                              )}
                            >
                              <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                              {isConfirming && <span>Confirmar</span>}
                            </button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </DataTableWrapper>
            )}
          </section>
        </>
      )}

      <LedgerFormModal
        open={modalOpen}
        clients={snapshot.clients}
        providerMode={providerMode}
        onClose={() => setModalOpen(false)}
        onSave={onCreateEntry}
      />
    </div>
  );
}

"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, Search, X } from "lucide-react";
import { OriginBarChart } from "@/components/charts/origin-bar-chart";
import { SegmentDonutChart } from "@/components/charts/segment-donut-chart";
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
  formatCurrency,
  formatDateBR,
  ORIGIN_LABELS,
  SEGMENT_LABELS,
  STAGE_LABELS,
} from "@/lib/format";
import { computeCommercialMetrics, STALLED_THRESHOLD_DAYS } from "@/lib/metrics";
import { LEAD_ORIGINS, LEAD_STAGES, type DashboardSnapshot, type LeadOrigin, type LeadStage } from "@/types/dashboard";

interface CommercialModuleProps {
  snapshot: DashboardSnapshot;
  onRefresh: () => void;
}

type SortKey = "company" | "stage" | "estimatedValue" | "lastContactAt" | "daysStalled";
type SortDir = "asc" | "desc";

const STAGE_ORDER: Record<LeadStage, number> = {
  novo: 0,
  diagnostico: 1,
  proposta: 2,
  fechado: 3,
  perdido: 4,
};

const STAGE_TONE: Record<LeadStage, Tone> = {
  novo: "neutral",
  diagnostico: "warn",
  proposta: "neutral",
  fechado: "positive",
  perdido: "danger",
};

export function CommercialModule({ snapshot, onRefresh }: CommercialModuleProps) {
  const now = useMemo(() => new Date(snapshot.generatedAt), [snapshot.generatedAt]);
  const commercial = useMemo(() => computeCommercialMetrics(snapshot, now), [snapshot, now]);

  const [query, setQuery] = useState("");
  const [stageFilter, setStageFilter] = useState<LeadStage | "todos">("todos");
  const [originFilter, setOriginFilter] = useState<LeadOrigin | "todas">("todas");
  const [stalledOnly, setStalledOnly] = useState(false);
  const [sortKey, setSortKey] = useState<SortKey>("daysStalled");
  const [sortDir, setSortDir] = useState<SortDir>("desc");

  const hasFilters =
    query.trim().length > 0 || stageFilter !== "todos" || originFilter !== "todas" || stalledOnly;

  const filteredLeads = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    return commercial.leads
      .filter((lead) => {
        if (stageFilter !== "todos" && lead.stage !== stageFilter) return false;
        if (originFilter !== "todas" && lead.origin !== originFilter) return false;
        if (stalledOnly && !lead.isStalled) return false;
        if (normalizedQuery.length > 0) {
          const haystack = `${lead.company} ${lead.contactName}`.toLowerCase();
          if (!haystack.includes(normalizedQuery)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        let diff = 0;
        if (sortKey === "company") diff = a.company.localeCompare(b.company, "pt-BR");
        else if (sortKey === "stage") diff = STAGE_ORDER[a.stage] - STAGE_ORDER[b.stage];
        else if (sortKey === "estimatedValue") diff = a.estimatedValue - b.estimatedValue;
        else if (sortKey === "lastContactAt") diff = a.lastContactAt.localeCompare(b.lastContactAt);
        else diff = a.daysStalled - b.daysStalled;
        return sortDir === "asc" ? diff : -diff;
      });
  }, [commercial.leads, query, stageFilter, originFilter, stalledOnly, sortKey, sortDir]);

  function toggleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir(key === "company" ? "asc" : "desc");
    }
  }

  function clearFilters() {
    setQuery("");
    setStageFilter("todos");
    setOriginFilter("todas");
    setStalledOnly(false);
  }

  if (snapshot.leads.length === 0) {
    return (
      <StateView
        kind="empty"
        title="Nenhum lead cadastrado"
        description="Adicione leads ou conecte a ingestão pelo n8n para acompanhar o funil comercial."
        actionLabel="Atualizar dados"
        onAction={onRefresh}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Detailed funnel by stage with count + potential value (click to filter) */}
      <section aria-label="Funil detalhado por etapa" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <SectionLabel>Funil detalhado (clique para filtrar)</SectionLabel>
          <p className="text-13 text-muted tabular-nums">
            Pipeline aberto:{" "}
            <strong className="font-semibold text-fg">{formatCurrency(commercial.openPipelineValue)}</strong>
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {commercial.stageSummary.map((item) => {
            const active = stageFilter === item.stage;
            return (
              <button
                key={item.stage}
                type="button"
                aria-pressed={active}
                onClick={() => setStageFilter(active ? "todos" : item.stage)}
                className={cn(
                  "flex flex-col gap-2 rounded-card border p-4 text-left transition-colors duration-150",
                  active
                    ? "border-lime bg-surface-2"
                    : "border-line bg-surface hover:border-chumbo hover:bg-surface-2/60",
                )}
              >
                <span className="ir-label">{item.label}</span>
                <span className="text-24 font-bold leading-none tracking-[-0.02em] text-fg tabular-nums">
                  {item.count}
                </span>
                <span className="text-13 text-muted tabular-nums">{formatCurrency(item.totalValue)}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Stalled alert summary */}
      {commercial.stalledCount > 0 && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-warn/30 bg-warn/10 px-4 py-3 text-14 text-warn"
        >
          <div className="flex items-center gap-2.5">
            <AlertTriangle aria-hidden="true" className="h-4 w-4 shrink-0" />
            <span>
              <strong className="font-semibold tabular-nums">{commercial.stalledCount}</strong>{" "}
              {commercial.stalledCount === 1 ? "lead aberto parado" : "leads abertos parados"} há mais de{" "}
              {STALLED_THRESHOLD_DAYS} dias sem contato.
            </span>
          </div>
          <Button
            variant="secondary"
            onClick={() => setStalledOnly((prev) => !prev)}
            className="h-8 px-3 text-13"
          >
            {stalledOnly ? "Mostrar todos" : "Filtrar parados"}
          </Button>
        </div>
      )}

      {/* Filter bar + Leads table */}
      <section aria-label="Tabela de leads" className="space-y-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1 md:max-w-sm">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
            />
            <Input
              type="search"
              aria-label="Buscar lead por empresa ou contato"
              placeholder="Buscar empresa ou contato..."
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="pl-9"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Select
              aria-label="Filtrar por etapa"
              value={stageFilter}
              onChange={(event) => setStageFilter(event.target.value as LeadStage | "todos")}
            >
              <option value="todos">Todas as etapas</option>
              {LEAD_STAGES.map((stage) => (
                <option key={stage} value={stage}>
                  {STAGE_LABELS[stage]}
                </option>
              ))}
            </Select>

            <Select
              aria-label="Filtrar por origem"
              value={originFilter}
              onChange={(event) => setOriginFilter(event.target.value as LeadOrigin | "todas")}
            >
              <option value="todas">Todas as origens</option>
              {LEAD_ORIGINS.map((origin) => (
                <option key={origin} value={origin}>
                  {ORIGIN_LABELS[origin]}
                </option>
              ))}
            </Select>

            {hasFilters && (
              <Button variant="ghost" onClick={clearFilters} className="h-9 px-3 text-13">
                <X aria-hidden="true" className="h-3.5 w-3.5" />
                Limpar filtros
              </Button>
            )}
          </div>
        </div>

        {filteredLeads.length === 0 ? (
          <StateView
            kind="empty"
            title="Nenhum lead corresponde aos filtros"
            description="Ajuste a busca ou limpe os filtros para visualizar todos os leads cadastrados."
            actionLabel="Limpar filtros"
            onAction={clearFilters}
          />
        ) : (
          <DataTableWrapper>
            <Table>
              <TableHead>
                <TableRow className="hover:bg-transparent">
                  <TableHeaderCell
                    stickyFirst
                    sortDirection={sortKey === "company" ? sortDir : null}
                    onSort={() => toggleSort("company")}
                  >
                    Empresa
                  </TableHeaderCell>
                  <TableHeaderCell>Segmento</TableHeaderCell>
                  <TableHeaderCell>Origem</TableHeaderCell>
                  <TableHeaderCell
                    sortDirection={sortKey === "stage" ? sortDir : null}
                    onSort={() => toggleSort("stage")}
                  >
                    Etapa
                  </TableHeaderCell>
                  <TableHeaderCell
                    align="right"
                    sortDirection={sortKey === "estimatedValue" ? sortDir : null}
                    onSort={() => toggleSort("estimatedValue")}
                  >
                    Valor estimado
                  </TableHeaderCell>
                  <TableHeaderCell
                    align="right"
                    sortDirection={sortKey === "lastContactAt" ? sortDir : null}
                    onSort={() => toggleSort("lastContactAt")}
                  >
                    Último contato
                  </TableHeaderCell>
                  <TableHeaderCell
                    align="right"
                    sortDirection={sortKey === "daysStalled" ? sortDir : null}
                    onSort={() => toggleSort("daysStalled")}
                  >
                    Dias parado
                  </TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredLeads.map((lead) => (
                  <TableRow
                    key={lead.id}
                    className={cn(lead.isStalled && "border-l-2 border-l-danger bg-graphite/60")}
                  >
                    <TableCell stickyFirst className={cn(lead.isStalled && "bg-surface")}>
                      <div className="space-y-0.5">
                        <p className="font-medium text-fg">{lead.company}</p>
                        <p className="text-12 text-muted">{lead.contactName}</p>
                      </div>
                    </TableCell>
                    <TableCell className="text-muted">{SEGMENT_LABELS[lead.segment]}</TableCell>
                    <TableCell className="text-muted">{ORIGIN_LABELS[lead.origin]}</TableCell>
                    <TableCell>
                      <Badge tone={STAGE_TONE[lead.stage]}>{STAGE_LABELS[lead.stage]}</Badge>
                    </TableCell>
                    <TableCell align="right">{formatCurrency(lead.estimatedValue)}</TableCell>
                    <TableCell align="right" className="text-muted">
                      {formatDateBR(lead.lastContactAt)}
                    </TableCell>
                    <TableCell align="right">
                      {lead.stage === "fechado" || lead.stage === "perdido" ? (
                        <span className="text-muted">—</span>
                      ) : lead.isStalled ? (
                        <Badge tone="danger">
                          <AlertTriangle aria-hidden="true" className="h-3 w-3" />
                          {lead.daysStalled}d
                        </Badge>
                      ) : (
                        <span className="text-muted">{lead.daysStalled}d</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </DataTableWrapper>
        )}
      </section>

      {/* Origin bar chart + Segment donut chart */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="p-5 lg:col-span-7">
          <div className="mb-4">
            <SectionLabel>Aquisição</SectionLabel>
            <h2 className="mt-1 text-20 font-bold tracking-[-0.02em]">Leads por origem</h2>
          </div>
          <OriginBarChart data={commercial.byOrigin} />
        </Card>

        <Card className="p-5 lg:col-span-5">
          <div className="mb-4">
            <SectionLabel>Perfil da base</SectionLabel>
            <h2 className="mt-1 text-20 font-bold tracking-[-0.02em]">Distribuição por segmento</h2>
          </div>
          <SegmentDonutChart data={commercial.bySegment} />
        </Card>
      </div>
    </div>
  );
}

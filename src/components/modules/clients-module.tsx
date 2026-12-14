"use client";

import { useMemo, useState } from "react";
import { Pencil, Plus } from "lucide-react";
import { HoursBarChart } from "@/components/charts/hours-bar-chart";
import { ClientFormModal, type ClientFormValues } from "@/components/modules/client-form-modal";
import { Badge, type Tone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, SectionLabel } from "@/components/ui/card";
import { StateView } from "@/components/ui/state-view";
import {
  DataTableWrapper,
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/cn";
import {
  CLIENT_STATUS_LABELS,
  formatCurrency,
  formatDateBR,
  formatHours,
  formatSignedPercent,
  SERVICE_LABELS,
} from "@/lib/format";
import { computeClientMetrics } from "@/lib/metrics";
import type { Client, ClientStatus, DashboardSnapshot } from "@/types/dashboard";

interface ClientsModuleProps {
  snapshot: DashboardSnapshot;
  providerMode: "demo" | "supabase";
  onSaveClient: (values: ClientFormValues, editingId: string | null) => Promise<string | null>;
  onDeleteClient: (id: string) => Promise<string | null>;
}

const STATUS_TONE: Record<ClientStatus, Tone> = {
  ativo: "positive",
  onboarding: "warn",
  pausado: "neutral",
  concluido: "neutral",
};

export function ClientsModule({
  snapshot,
  providerMode,
  onSaveClient,
  onDeleteClient,
}: ClientsModuleProps) {
  const now = useMemo(() => new Date(snapshot.generatedAt), [snapshot.generatedAt]);
  const { clients, totals, cases } = useMemo(
    () => computeClientMetrics(snapshot, now),
    [snapshot, now],
  );

  const [modalOpen, setModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);

  function openNewClient() {
    setEditingClient(null);
    setModalOpen(true);
  }

  function openEditClient(client: Client) {
    setEditingClient(client);
    setModalOpen(true);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-13 text-muted tabular-nums">
          {clients.length} {clients.length === 1 ? "cliente na carteira" : "clientes na carteira"} ·{" "}
          <strong className="text-fg">{formatHours(totals.monthlyHoursSaved)}/mês</strong> devolvidas
        </p>
        <Button variant="primary" onClick={openNewClient}>
          <Plus aria-hidden="true" className="h-4 w-4" />
          <span>Novo cliente</span>
        </Button>
      </div>

      {clients.length === 0 ? (
        <StateView
          kind="empty"
          title="Nenhum cliente cadastrado"
          description="Quando um cliente iniciar a operação, painéis de entrega, horas economizadas e ROI aparecerão aqui."
          actionLabel="Cadastrar primeiro cliente"
          onAction={openNewClient}
        />
      ) : (
        <>
          {/* Client Cards */}
          <section
            aria-label="Carteira de clientes"
            className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3"
          >
            {clients.map((client) => {
              const roiPositive = client.roiPercent !== null && client.roiPercent >= 0;
              return (
                <Card
                  key={client.id}
                  className="ir-enter flex flex-col justify-between gap-4 p-5 hover:-translate-y-0.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <SectionLabel>{SERVICE_LABELS[client.service]}</SectionLabel>
                      <h2 className="truncate text-16 font-bold tracking-[-0.02em] text-fg">
                        {client.company}
                      </h2>
                      <p className="text-12 text-muted">Início em {formatDateBR(client.startedOn)}</p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Badge tone={STATUS_TONE[client.status]}>
                        {CLIENT_STATUS_LABELS[client.status]}
                      </Badge>
                      <button
                        type="button"
                        aria-label={`Editar ${client.company}`}
                        onClick={() => openEditClient(client)}
                        className="flex h-7 w-7 items-center justify-center rounded-control text-muted transition-colors hover:bg-surface-2 hover:text-fg"
                      >
                        <Pencil aria-hidden="true" className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-3 border-t border-line pt-4">
                    <div>
                      <p className="text-12 text-muted">Horas/mês</p>
                      <p className="mt-0.5 text-16 font-bold text-fg tabular-nums">
                        {formatHours(client.monthlyHoursSaved)}
                      </p>
                    </div>
                    <div>
                      <p className="text-12 text-muted">Valor pago</p>
                      <p className="mt-0.5 text-16 font-bold text-fg tabular-nums">
                        {formatCurrency(client.totalPaid)}
                      </p>
                    </div>
                    <div>
                      <p className="text-12 text-muted">ROI</p>
                      <p
                        className={cn(
                          "mt-0.5 text-16 font-bold tabular-nums",
                          client.roiPercent === null
                            ? "text-muted"
                            : roiPositive
                              ? "text-positive"
                              : "text-danger",
                        )}
                      >
                        {formatSignedPercent(client.roiPercent, 0)}
                      </p>
                    </div>
                  </div>
                </Card>
              );
            })}
          </section>

          {/* Comparative table with totals in footer */}
          <section aria-label="Tabela comparativa de clientes" className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <SectionLabel>Comparativo financeiro e operacional</SectionLabel>
                <h2 className="mt-1 text-20 font-bold tracking-[-0.02em]">Resultados por cliente</h2>
              </div>
              <span className="text-13 text-muted tabular-nums">
                Total devolvido:{" "}
                <strong className="text-fg">{formatHours(totals.monthlyHoursSaved)}/mês</strong>
              </span>
            </div>

            <DataTableWrapper>
              <Table>
                <TableHead>
                  <TableRow className="hover:bg-transparent">
                    <TableHeaderCell stickyFirst>Cliente</TableHeaderCell>
                    <TableHeaderCell>Serviço</TableHeaderCell>
                    <TableHeaderCell>Status</TableHeaderCell>
                    <TableHeaderCell align="right">Início</TableHeaderCell>
                    <TableHeaderCell align="right">Horas/mês</TableHeaderCell>
                    <TableHeaderCell align="right">Recorrência</TableHeaderCell>
                    <TableHeaderCell align="right">Valor pago</TableHeaderCell>
                    <TableHeaderCell align="right">Retorno est.</TableHeaderCell>
                    <TableHeaderCell align="right">ROI</TableHeaderCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {clients.map((client) => (
                    <TableRow key={client.id}>
                      <TableCell stickyFirst>{client.company}</TableCell>
                      <TableCell className="text-muted">{SERVICE_LABELS[client.service]}</TableCell>
                      <TableCell>
                        <Badge tone={STATUS_TONE[client.status]}>
                          {CLIENT_STATUS_LABELS[client.status]}
                        </Badge>
                      </TableCell>
                      <TableCell align="right" className="text-muted">
                        {formatDateBR(client.startedOn)}
                      </TableCell>
                      <TableCell align="right">{formatHours(client.monthlyHoursSaved)}</TableCell>
                      <TableCell align="right" className="text-muted">
                        {client.monthlyRecurring > 0 ? formatCurrency(client.monthlyRecurring) : "—"}
                      </TableCell>
                      <TableCell align="right">{formatCurrency(client.totalPaid)}</TableCell>
                      <TableCell align="right">
                        {formatCurrency(client.estimatedValueReturned)}
                      </TableCell>
                      <TableCell
                        align="right"
                        className={cn(
                          "font-semibold",
                          client.roiPercent === null
                            ? "text-muted"
                            : client.roiPercent >= 0
                              ? "text-positive"
                              : "text-danger",
                        )}
                      >
                        {formatSignedPercent(client.roiPercent, 0)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
                <TableFooter>
                  <TableRow className="hover:bg-transparent">
                    <TableCell stickyFirst className="bg-graphite md:bg-transparent">
                      Total ({clients.length})
                    </TableCell>
                    <TableCell colSpan={3} className="text-muted">
                      Consolidado da carteira
                    </TableCell>
                    <TableCell align="right">{formatHours(totals.monthlyHoursSaved)}</TableCell>
                    <TableCell align="right">{formatCurrency(totals.monthlyRecurring)}</TableCell>
                    <TableCell align="right">{formatCurrency(totals.totalPaid)}</TableCell>
                    <TableCell align="right">
                      {formatCurrency(totals.estimatedValueReturned)}
                    </TableCell>
                    <TableCell
                      align="right"
                      className={cn(
                        totals.overallRoiPercent !== null && totals.overallRoiPercent >= 0
                          ? "text-positive"
                          : "text-muted",
                      )}
                    >
                      {formatSignedPercent(totals.overallRoiPercent, 0)}
                    </TableCell>
                  </TableRow>
                </TableFooter>
              </Table>
            </DataTableWrapper>
          </section>

          {/* Horizontal bar chart: hours saved per client */}
          <Card className="p-5">
            <div className="mb-4">
              <SectionLabel>Impacto operacional</SectionLabel>
              <h2 className="mt-1 text-20 font-bold tracking-[-0.02em]">
                Horas economizadas por cliente (mês)
              </h2>
            </div>
            <HoursBarChart clients={clients} />
          </Card>

          {/* Cases block */}
          {cases.length > 0 && (
            <section aria-label="Cases de entrega" className="space-y-3">
              <div>
                <SectionLabel>Provas de entrega</SectionLabel>
                <h2 className="mt-1 text-20 font-bold tracking-[-0.02em]">Cases documentados</h2>
              </div>

              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {cases.map((item) => (
                  <Card key={item.clientId} className="space-y-4 p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <SectionLabel>{SERVICE_LABELS[item.service]}</SectionLabel>
                        <h3 className="mt-1 text-16 font-bold tracking-[-0.02em] text-fg">
                          {item.company}
                        </h3>
                      </div>
                      <Badge tone="positive">{formatHours(item.monthlyHoursSaved)}/mês</Badge>
                    </div>

                    <dl className="space-y-2.5 text-13">
                      <div>
                        <dt className="font-medium text-muted">Contexto</dt>
                        <dd className="mt-0.5 text-fg">{item.context}</dd>
                      </div>
                      <div>
                        <dt className="font-medium text-muted">Automação implantada</dt>
                        <dd className="mt-0.5 text-fg">{item.automation}</dd>
                      </div>
                      <div className="rounded-control border border-line bg-graphite px-3 py-2">
                        <dt className="text-12 font-medium text-muted">Resultado</dt>
                        <dd className="mt-0.5 text-14 font-semibold text-positive">{item.result}</dd>
                      </div>
                    </dl>
                  </Card>
                ))}
              </div>
            </section>
          )}
        </>
      )}

      <ClientFormModal
        open={modalOpen}
        initialClient={editingClient}
        providerMode={providerMode}
        onClose={() => setModalOpen(false)}
        onSave={onSaveClient}
        onDelete={onDeleteClient}
      />
    </div>
  );
}

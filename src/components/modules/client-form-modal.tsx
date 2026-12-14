"use client";

import { useEffect, useState, type FormEvent } from "react";
import { AlertCircle, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input, Select } from "@/components/ui/input";
import { CLIENT_STATUS_LABELS, SERVICE_LABELS } from "@/lib/format";
import {
  CLIENT_STATUSES,
  SERVICE_TYPES,
  type Client,
  type ClientStatus,
  type ServiceType,
} from "@/types/dashboard";

export interface ClientFormValues {
  company: string;
  service: ServiceType;
  status: ClientStatus;
  startedOn: string;
  monthlyHoursSaved: number;
  hourlyCost: number;
  monthlyRecurring: number;
  caseContext: string | null;
  caseAutomation: string | null;
  caseResult: string | null;
}

interface ClientFormModalProps {
  open: boolean;
  initialClient: Client | null;
  providerMode: "demo" | "supabase";
  onClose: () => void;
  onSave: (values: ClientFormValues, editingId: string | null) => Promise<string | null>;
  onDelete?: (id: string) => Promise<string | null>;
}

export function ClientFormModal({
  open,
  initialClient,
  providerMode,
  onClose,
  onSave,
  onDelete,
}: ClientFormModalProps) {
  const [company, setCompany] = useState("");
  const [service, setService] = useState<ServiceType>("automacao");
  const [status, setStatus] = useState<ClientStatus>("ativo");
  const [startedOn, setStartedOn] = useState("");
  const [monthlyHoursSaved, setMonthlyHoursSaved] = useState("40");
  const [hourlyCost, setHourlyCost] = useState("50");
  const [monthlyRecurring, setMonthlyRecurring] = useState("1800");
  const [caseContext, setCaseContext] = useState("");
  const [caseAutomation, setCaseAutomation] = useState("");
  const [caseResult, setCaseResult] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setConfirmDelete(false);
    if (initialClient) {
      setCompany(initialClient.company);
      setService(initialClient.service);
      setStatus(initialClient.status);
      setStartedOn(initialClient.startedOn);
      setMonthlyHoursSaved(String(initialClient.monthlyHoursSaved));
      setHourlyCost(String(initialClient.hourlyCost));
      setMonthlyRecurring(String(initialClient.monthlyRecurring));
      setCaseContext(initialClient.caseContext ?? "");
      setCaseAutomation(initialClient.caseAutomation ?? "");
      setCaseResult(initialClient.caseResult ?? "");
    } else {
      setCompany("");
      setService("automacao");
      setStatus("ativo");
      setStartedOn(new Date().toISOString().slice(0, 10));
      setMonthlyHoursSaved("40");
      setHourlyCost("50");
      setMonthlyRecurring("1800");
      setCaseContext("");
      setCaseAutomation("");
      setCaseResult("");
    }
  }, [open, initialClient]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const hours = Number(monthlyHoursSaved);
    const rate = Number(hourlyCost);
    const recurring = Number(monthlyRecurring);

    if (!Number.isFinite(hours) || hours < 0 || !Number.isFinite(rate) || rate < 0 || !Number.isFinite(recurring) || recurring < 0) {
      setError("Verifique os valores numéricos informados.");
      return;
    }

    setSubmitting(true);
    try {
      const saveError = await onSave(
        {
          company: company.trim(),
          service,
          status,
          startedOn,
          monthlyHoursSaved: hours,
          hourlyCost: rate,
          monthlyRecurring: recurring,
          caseContext: caseContext.trim() || null,
          caseAutomation: caseAutomation.trim() || null,
          caseResult: caseResult.trim() || null,
        },
        initialClient?.id ?? null,
      );
      if (saveError) {
        setError(saveError);
        return;
      }
      onClose();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete() {
    if (!initialClient || !onDelete) return;
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const err = await onDelete(initialClient.id);
      if (err) {
        setError(err);
        return;
      }
      onClose();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={initialClient ? "Editar cliente" : "Novo cliente"}
      description={
        providerMode === "demo"
          ? "Alteração local na sessão atual (modo demonstração)."
          : "Os dados serão validados e gravados no Supabase."
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="client-company" className="ir-label block">
            Empresa
          </label>
          <Input
            id="client-company"
            required
            minLength={2}
            value={company}
            onChange={(event) => setCompany(event.target.value)}
            placeholder="Ex.: Clínica Vida Nova"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <label htmlFor="client-service" className="ir-label block">
              Serviço
            </label>
            <Select
              id="client-service"
              value={service}
              onChange={(event) => setService(event.target.value as ServiceType)}
              className="w-full"
            >
              {SERVICE_TYPES.map((item) => (
                <option key={item} value={item}>
                  {SERVICE_LABELS[item]}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="client-status" className="ir-label block">
              Status
            </label>
            <Select
              id="client-status"
              value={status}
              onChange={(event) => setStatus(event.target.value as ClientStatus)}
              className="w-full"
            >
              {CLIENT_STATUSES.map((item) => (
                <option key={item} value={item}>
                  {CLIENT_STATUS_LABELS[item]}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="client-started" className="ir-label block">
              Data de início
            </label>
            <Input
              id="client-started"
              type="date"
              required
              value={startedOn}
              onChange={(event) => setStartedOn(event.target.value)}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <label htmlFor="client-hours" className="ir-label block">
              Horas/mês
            </label>
            <Input
              id="client-hours"
              type="number"
              min={0}
              step="1"
              required
              value={monthlyHoursSaved}
              onChange={(event) => setMonthlyHoursSaved(event.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="client-rate" className="ir-label block">
              Custo/hora (R$)
            </label>
            <Input
              id="client-rate"
              type="number"
              min={0}
              step="5"
              required
              value={hourlyCost}
              onChange={(event) => setHourlyCost(event.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="client-mrr" className="ir-label block">
              Recorrência (R$)
            </label>
            <Input
              id="client-mrr"
              type="number"
              min={0}
              step="100"
              required
              value={monthlyRecurring}
              onChange={(event) => setMonthlyRecurring(event.target.value)}
            />
          </div>
        </div>

        <div className="space-y-3 border-t border-line pt-3">
          <p className="ir-label">Case de resultado (opcional)</p>
          <Input
            aria-label="Contexto do case"
            value={caseContext}
            onChange={(event) => setCaseContext(event.target.value)}
            placeholder="Contexto inicial do cliente..."
          />
          <Input
            aria-label="Automação implantada"
            value={caseAutomation}
            onChange={(event) => setCaseAutomation(event.target.value)}
            placeholder="Automação ou agente implantado..."
          />
          <Input
            aria-label="Resultado em números"
            value={caseResult}
            onChange={(event) => setCaseResult(event.target.value)}
            placeholder="Ex.: 45 horas/mês devolvidas ao time."
          />
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-control border border-danger/30 bg-danger/10 px-3 py-2 text-13 text-danger"
          >
            <AlertCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
          {initialClient && onDelete ? (
            <Button
              variant="ghost"
              disabled={submitting}
              onClick={handleDelete}
              className="text-danger hover:bg-danger/10 hover:text-danger"
            >
              <Trash2 aria-hidden="true" className="h-4 w-4" />
              <span>{confirmDelete ? "Confirmar exclusão" : "Excluir"}</span>
            </Button>
          ) : (
            <span />
          )}

          <div className="flex items-center gap-2">
            <Button variant="secondary" onClick={onClose} disabled={submitting}>
              Cancelar
            </Button>
            <Button type="submit" variant="primary" disabled={submitting}>
              {submitting ? "Salvando..." : initialClient ? "Salvar alterações" : "Cadastrar cliente"}
            </Button>
          </div>
        </div>
      </form>
    </Dialog>
  );
}

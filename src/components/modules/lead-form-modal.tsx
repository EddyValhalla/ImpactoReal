"use client";

import { useEffect, useState, type FormEvent } from "react";
import { AlertCircle, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input, Select } from "@/components/ui/input";
import { ORIGIN_LABELS, SEGMENT_LABELS, STAGE_LABELS } from "@/lib/format";
import {
  LEAD_ORIGINS,
  LEAD_SEGMENTS,
  LEAD_STAGES,
  type Lead,
  type LeadOrigin,
  type LeadSegment,
  type LeadStage,
} from "@/types/dashboard";

export interface LeadFormValues {
  company: string;
  contactName: string;
  segment: LeadSegment;
  origin: LeadOrigin;
  stage: LeadStage;
  estimatedValue: number;
  nextAction: string | null;
  nextActionDueOn: string | null;
}

interface LeadFormModalProps {
  open: boolean;
  initialLead: Lead | null;
  providerMode: "demo" | "supabase";
  onClose: () => void;
  onSave: (values: LeadFormValues, editingId: string | null) => Promise<string | null>;
  onDelete?: (id: string) => Promise<string | null>;
}

export function LeadFormModal({
  open,
  initialLead,
  providerMode,
  onClose,
  onSave,
  onDelete,
}: LeadFormModalProps) {
  const [company, setCompany] = useState("");
  const [contactName, setContactName] = useState("");
  const [segment, setSegment] = useState<LeadSegment>("clinica");
  const [origin, setOrigin] = useState<LeadOrigin>("indicacao");
  const [stage, setStage] = useState<LeadStage>("novo");
  const [estimatedValue, setEstimatedValue] = useState("5000");
  const [nextAction, setNextAction] = useState("");
  const [nextActionDueOn, setNextActionDueOn] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setConfirmDelete(false);
    if (initialLead) {
      setCompany(initialLead.company);
      setContactName(initialLead.contactName);
      setSegment(initialLead.segment);
      setOrigin(initialLead.origin);
      setStage(initialLead.stage);
      setEstimatedValue(String(initialLead.estimatedValue));
      setNextAction(initialLead.nextAction ?? "");
      setNextActionDueOn(initialLead.nextActionDueOn ?? "");
    } else {
      setCompany("");
      setContactName("");
      setSegment("clinica");
      setOrigin("indicacao");
      setStage("novo");
      setEstimatedValue("5000");
      setNextAction("");
      setNextActionDueOn("");
    }
  }, [open, initialLead]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const numericValue = Number(estimatedValue);
    if (!Number.isFinite(numericValue) || numericValue < 0) {
      setError("Informe um valor estimado válido.");
      return;
    }

    setSubmitting(true);
    try {
      const saveError = await onSave(
        {
          company: company.trim(),
          contactName: contactName.trim(),
          segment,
          origin,
          stage,
          estimatedValue: numericValue,
          nextAction: nextAction.trim() || null,
          nextActionDueOn: nextActionDueOn.trim() || null,
        },
        initialLead?.id ?? null,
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
    if (!initialLead || !onDelete) return;
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const deleteError = await onDelete(initialLead.id);
      if (deleteError) {
        setError(deleteError);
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
      title={initialLead ? "Editar lead" : "Novo lead"}
      description={
        providerMode === "demo"
          ? "Alteração local na sessão atual (modo demonstração)."
          : "Os dados serão validados e gravados no Supabase."
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="lead-company" className="ir-label block">
              Empresa
            </label>
            <Input
              id="lead-company"
              required
              minLength={2}
              value={company}
              onChange={(event) => setCompany(event.target.value)}
              placeholder="Ex.: Clínica Saúde Plena"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="lead-contact" className="ir-label block">
              Contato
            </label>
            <Input
              id="lead-contact"
              required
              minLength={2}
              value={contactName}
              onChange={(event) => setContactName(event.target.value)}
              placeholder="Ex.: Dra. Carla Souza"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <label htmlFor="lead-segment" className="ir-label block">
              Segmento
            </label>
            <Select
              id="lead-segment"
              value={segment}
              onChange={(event) => setSegment(event.target.value as LeadSegment)}
              className="w-full"
            >
              {LEAD_SEGMENTS.map((item) => (
                <option key={item} value={item}>
                  {SEGMENT_LABELS[item]}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="lead-origin" className="ir-label block">
              Origem
            </label>
            <Select
              id="lead-origin"
              value={origin}
              onChange={(event) => setOrigin(event.target.value as LeadOrigin)}
              className="w-full"
            >
              {LEAD_ORIGINS.map((item) => (
                <option key={item} value={item}>
                  {ORIGIN_LABELS[item]}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="lead-stage" className="ir-label block">
              Etapa
            </label>
            <Select
              id="lead-stage"
              value={stage}
              onChange={(event) => setStage(event.target.value as LeadStage)}
              className="w-full"
            >
              {LEAD_STAGES.map((item) => (
                <option key={item} value={item}>
                  {STAGE_LABELS[item]}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="lead-value" className="ir-label block">
              Valor estimado (R$)
            </label>
            <Input
              id="lead-value"
              type="number"
              min={0}
              step="100"
              required
              value={estimatedValue}
              onChange={(event) => setEstimatedValue(event.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="lead-due" className="ir-label block">
              Data da próxima ação
            </label>
            <Input
              id="lead-due"
              type="date"
              value={nextActionDueOn}
              onChange={(event) => setNextActionDueOn(event.target.value)}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="lead-action" className="ir-label block">
            Próxima ação
          </label>
          <Input
            id="lead-action"
            value={nextAction}
            onChange={(event) => setNextAction(event.target.value)}
            placeholder="Ex.: Enviar proposta revisada"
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
          {initialLead && onDelete ? (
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
              {submitting ? "Salvando..." : initialLead ? "Salvar alterações" : "Cadastrar lead"}
            </Button>
          </div>
        </div>
      </form>
    </Dialog>
  );
}

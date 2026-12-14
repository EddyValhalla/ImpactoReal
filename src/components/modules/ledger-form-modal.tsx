"use client";

import { useEffect, useState, type FormEvent } from "react";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input, Select } from "@/components/ui/input";
import { ENTRY_TYPE_LABELS } from "@/lib/format";
import { ENTRY_TYPES, type Client, type EntryType } from "@/types/dashboard";

export interface LedgerFormValues {
  clientId: string | null;
  type: EntryType;
  description: string;
  category: string;
  amount: number;
  occurredOn: string;
}

interface LedgerFormModalProps {
  open: boolean;
  clients: Client[];
  providerMode: "demo" | "supabase";
  onClose: () => void;
  onSave: (values: LedgerFormValues) => Promise<string | null>;
}

export function LedgerFormModal({
  open,
  clients,
  providerMode,
  onClose,
  onSave,
}: LedgerFormModalProps) {
  const [type, setType] = useState<EntryType>("receita_recorrente");
  const [clientId, setClientId] = useState<string>("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Recorrência");
  const [amount, setAmount] = useState("1800");
  const [occurredOn, setOccurredOn] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setType("receita_recorrente");
    setClientId("");
    setDescription("");
    setCategory("Recorrência");
    setAmount("1800");
    setOccurredOn(new Date().toISOString().slice(0, 10));
  }, [open]);

  function handleTypeChange(nextType: EntryType) {
    setType(nextType);
    if (nextType === "receita_recorrente") setCategory("Recorrência");
    else if (nextType === "receita_projeto") setCategory("Projeto");
    else setCategory("Infraestrutura");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError("O valor deve ser maior que zero.");
      return;
    }

    setSubmitting(true);
    try {
      const saveError = await onSave({
        clientId: clientId || null,
        type,
        description: description.trim(),
        category: category.trim(),
        amount: numericAmount,
        occurredOn,
      });
      if (saveError) {
        setError(saveError);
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
      title="Novo lançamento"
      description={
        providerMode === "demo"
          ? "Alteração local na sessão atual (modo demonstração)."
          : "O lançamento será validado e gravado no Supabase."
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="ledger-type" className="ir-label block">
              Tipo
            </label>
            <Select
              id="ledger-type"
              value={type}
              onChange={(event) => handleTypeChange(event.target.value as EntryType)}
              className="w-full"
            >
              {ENTRY_TYPES.map((item) => (
                <option key={item} value={item}>
                  {ENTRY_TYPE_LABELS[item]}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="ledger-date" className="ir-label block">
              Data
            </label>
            <Input
              id="ledger-date"
              type="date"
              required
              value={occurredOn}
              onChange={(event) => setOccurredOn(event.target.value)}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="ledger-description" className="ir-label block">
            Descrição
          </label>
          <Input
            id="ledger-description"
            required
            minLength={2}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Ex.: Mensalidade de operação — Clínica Aurora"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="ledger-category" className="ir-label block">
              Categoria
            </label>
            <Input
              id="ledger-category"
              required
              minLength={2}
              value={category}
              onChange={(event) => setCategory(event.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="ledger-amount" className="ir-label block">
              Valor (R$)
            </label>
            <Input
              id="ledger-amount"
              type="number"
              min="1"
              step="0.01"
              required
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
            />
          </div>
        </div>

        {type !== "custo" && (
          <div className="space-y-1.5">
            <label htmlFor="ledger-client" className="ir-label block">
              Cliente vinculado (opcional)
            </label>
            <Select
              id="ledger-client"
              value={clientId}
              onChange={(event) => setClientId(event.target.value)}
              className="w-full"
            >
              <option value="">Sem vínculo direto</option>
              {clients.map((client) => (
                <option key={client.id} value={client.id}>
                  {client.company}
                </option>
              ))}
            </Select>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-control border border-danger/30 bg-danger/10 px-3 py-2 text-13 text-danger"
          >
            <AlertCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex items-center justify-end gap-2 border-t border-line pt-4">
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancelar
          </Button>
          <Button type="submit" variant="primary" disabled={submitting}>
            {submitting ? "Salvando..." : "Registrar lançamento"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

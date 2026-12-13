"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };

      if (!response.ok) {
        setError(data.error ?? "Não foi possível entrar. Tente novamente.");
        return;
      }

      router.push("/");
      router.refresh();
    } catch {
      setError("Falha de conexão com o servidor.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <div className="space-y-1.5">
        <label htmlFor="email" className="ir-label block">
          E-mail
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="voce@impactoreal.com.br"
          className="h-10 w-full rounded-control border border-line bg-graphite px-3 text-14 text-fg placeholder:text-muted/60 focus-visible:border-lime"
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor="password" className="ir-label block">
          Senha
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="••••••••"
          className="h-10 w-full rounded-control border border-line bg-graphite px-3 text-14 text-fg placeholder:text-muted/60 focus-visible:border-lime"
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

      <Button type="submit" variant="primary" disabled={submitting} className="h-10 w-full">
        {submitting ? "Entrando..." : "Entrar no painel"}
      </Button>
    </form>
  );
}

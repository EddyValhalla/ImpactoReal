import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { LoginForm } from "@/components/auth/login-form";
import { Card } from "@/components/ui/card";
import { getDataConfig } from "@/lib/data";
import { BRAND_SLOGAN } from "@/lib/navigation";

export const dynamic = "force-dynamic";

export default function LoginPage() {
  const config = getDataConfig();

  return (
    <main className="flex min-h-dvh items-center justify-center bg-void px-4 py-12">
      <div className="w-full max-w-sm space-y-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <Logo />
          <p className="ir-label">{BRAND_SLOGAN}</p>
        </div>

        <Card className="p-6">
          <div className="mb-5 space-y-1">
            <h1 className="text-20 font-bold tracking-[-0.02em]">Acesso ao painel</h1>
            <p className="text-13 text-muted">Entre com sua conta para acessar a operação.</p>
          </div>

          {config.kind === "demo" ? (
            <div className="space-y-4">
              <p className="rounded-control border border-line bg-graphite px-3 py-2.5 text-13 text-muted">
                O painel está em modo demonstração e não exige autenticação.
              </p>
              <Link
                href="/"
                className="inline-flex h-10 w-full items-center justify-center rounded-control bg-lime px-4 text-14 font-semibold text-void transition-colors duration-150 hover:bg-lime-dim"
              >
                Abrir painel em modo demonstração
              </Link>
            </div>
          ) : (
            <LoginForm />
          )}
        </Card>
      </div>
    </main>
  );
}

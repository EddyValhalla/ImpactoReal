import { NextResponse } from "next/server";
import { getAuthContext } from "@/lib/auth/supabase-server";
import { triggerN8nWebhook } from "@/lib/n8n/client";
import { n8nTriggerSchema } from "@/lib/validation/schemas";

const NO_STORE = { "Cache-Control": "private, no-store" };

export async function POST(request: Request) {
  const auth = await getAuthContext();
  if (auth.mode === "supabase" && !auth.user) {
    return NextResponse.json({ error: "Autenticação obrigatória." }, { status: 401, headers: NO_STORE });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Corpo da requisição inválido." }, { status: 400, headers: NO_STORE });
  }

  const parsed = n8nTriggerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Payload inválido para automação." },
      { status: 400, headers: NO_STORE },
    );
  }

  if (auth.mode === "demo") {
    return NextResponse.json(
      { error: "Modo demonstração não dispara webhooks externos do n8n." },
      { status: 409, headers: NO_STORE },
    );
  }

  const result = await triggerN8nWebhook(parsed.data);
  if (!result.ok) {
    const message =
      result.reason === "not-configured"
        ? "Webhook n8n não configurado no servidor."
        : "Não foi possível disparar a automação no n8n.";
    const status = result.reason === "not-configured" ? 503 : 502;
    return NextResponse.json({ error: message }, { status, headers: NO_STORE });
  }

  return NextResponse.json({ ok: true }, { status: 202, headers: NO_STORE });
}

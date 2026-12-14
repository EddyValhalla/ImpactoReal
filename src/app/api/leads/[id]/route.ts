import { NextResponse } from "next/server";
import { getAuthContext } from "@/lib/auth/supabase-server";
import { mapLead } from "@/lib/data/supabase-rows";
import { entityIdParamSchema, updateLeadSchema } from "@/lib/validation/schemas";

const NO_STORE = { "Cache-Control": "private, no-store" };

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: Request, context: RouteContext) {
  const auth = await getAuthContext();
  if (auth.mode === "supabase" && !auth.user) {
    return NextResponse.json({ error: "Autenticação obrigatória." }, { status: 401, headers: NO_STORE });
  }

  const { id } = await context.params;
  const parsedId = entityIdParamSchema.safeParse(id);
  if (!parsedId.success) {
    return NextResponse.json({ error: "Identificador de lead inválido." }, { status: 400, headers: NO_STORE });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Corpo da requisição inválido." }, { status: 400, headers: NO_STORE });
  }

  const parsed = updateLeadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Dados do lead inválidos." },
      { status: 400, headers: NO_STORE },
    );
  }

  if (auth.mode === "demo" || !auth.client) {
    return NextResponse.json(
      { error: "Modo demonstração é somente leitura no servidor." },
      { status: 409, headers: NO_STORE },
    );
  }

  try {
    const input = parsed.data;
    const now = new Date().toISOString();
    const patch: Record<string, unknown> = {};

    if (input.company !== undefined) patch.company = input.company;
    if (input.contactName !== undefined) patch.contact_name = input.contactName;
    if (input.segment !== undefined) patch.segment = input.segment;
    if (input.origin !== undefined) patch.origin = input.origin;
    if (input.estimatedValue !== undefined) patch.estimated_value = input.estimatedValue;
    if (input.nextAction !== undefined) patch.next_action = input.nextAction;
    if (input.nextActionDueOn !== undefined) patch.next_action_due_on = input.nextActionDueOn;
    if (input.touchLastContact) patch.last_contact_at = now;

    if (input.stage !== undefined) {
      patch.stage = input.stage;
      patch.last_contact_at = now;
      if (input.stage === "diagnostico") patch.diagnostic_at = now;
      if (input.stage === "proposta") patch.proposal_at = now;
      if (input.stage === "fechado") patch.closed_at = now;
    }

    const { data, error } = await auth.client
      .from("leads")
      .update(patch)
      .eq("id", parsedId.data)
      .select("*")
      .single();

    if (error || !data) {
      return NextResponse.json({ error: "Não foi possível atualizar o lead." }, { status: 404, headers: NO_STORE });
    }

    return NextResponse.json({ lead: mapLead(data) }, { status: 200, headers: NO_STORE });
  } catch {
    return NextResponse.json({ error: "Não foi possível atualizar o lead." }, { status: 500, headers: NO_STORE });
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const auth = await getAuthContext();
  if (auth.mode === "supabase" && !auth.user) {
    return NextResponse.json({ error: "Autenticação obrigatória." }, { status: 401, headers: NO_STORE });
  }

  const { id } = await context.params;
  const parsedId = entityIdParamSchema.safeParse(id);
  if (!parsedId.success) {
    return NextResponse.json({ error: "Identificador de lead inválido." }, { status: 400, headers: NO_STORE });
  }

  if (auth.mode === "demo" || !auth.client) {
    return NextResponse.json(
      { error: "Modo demonstração é somente leitura no servidor." },
      { status: 409, headers: NO_STORE },
    );
  }

  try {
    const { error } = await auth.client.from("leads").delete().eq("id", parsedId.data);
    if (error) {
      return NextResponse.json({ error: "Não foi possível remover o lead." }, { status: 500, headers: NO_STORE });
    }
    return NextResponse.json({ ok: true }, { status: 200, headers: NO_STORE });
  } catch {
    return NextResponse.json({ error: "Não foi possível remover o lead." }, { status: 500, headers: NO_STORE });
  }
}

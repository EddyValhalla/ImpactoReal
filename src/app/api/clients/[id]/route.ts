import { NextResponse } from "next/server";
import { getAuthContext } from "@/lib/auth/supabase-server";
import { mapClient } from "@/lib/data/supabase-rows";
import { entityIdParamSchema, updateClientSchema } from "@/lib/validation/schemas";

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
    return NextResponse.json({ error: "Identificador de cliente inválido." }, { status: 400, headers: NO_STORE });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Corpo da requisição inválido." }, { status: 400, headers: NO_STORE });
  }

  const parsed = updateClientSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Dados do cliente inválidos." },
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
    const patch: Record<string, unknown> = {};
    if (input.company !== undefined) patch.company = input.company;
    if (input.service !== undefined) patch.service = input.service;
    if (input.status !== undefined) patch.status = input.status;
    if (input.startedOn !== undefined) patch.started_on = input.startedOn;
    if (input.monthlyHoursSaved !== undefined) patch.monthly_hours_saved = input.monthlyHoursSaved;
    if (input.hourlyCost !== undefined) patch.hourly_cost = input.hourlyCost;
    if (input.monthlyRecurring !== undefined) patch.monthly_recurring = input.monthlyRecurring;
    if (input.caseContext !== undefined) patch.case_context = input.caseContext;
    if (input.caseAutomation !== undefined) patch.case_automation = input.caseAutomation;
    if (input.caseResult !== undefined) patch.case_result = input.caseResult;

    const { data, error } = await auth.client
      .from("clientes")
      .update(patch)
      .eq("id", parsedId.data)
      .select("*")
      .single();

    if (error || !data) {
      return NextResponse.json({ error: "Não foi possível atualizar o cliente." }, { status: 404, headers: NO_STORE });
    }

    return NextResponse.json({ client: mapClient(data) }, { status: 200, headers: NO_STORE });
  } catch {
    return NextResponse.json({ error: "Não foi possível atualizar o cliente." }, { status: 500, headers: NO_STORE });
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
    return NextResponse.json({ error: "Identificador de cliente inválido." }, { status: 400, headers: NO_STORE });
  }

  if (auth.mode === "demo" || !auth.client) {
    return NextResponse.json(
      { error: "Modo demonstração é somente leitura no servidor." },
      { status: 409, headers: NO_STORE },
    );
  }

  try {
    const { error } = await auth.client.from("clientes").delete().eq("id", parsedId.data);
    if (error) {
      return NextResponse.json({ error: "Não foi possível remover o cliente." }, { status: 500, headers: NO_STORE });
    }
    return NextResponse.json({ ok: true }, { status: 200, headers: NO_STORE });
  } catch {
    return NextResponse.json({ error: "Não foi possível remover o cliente." }, { status: 500, headers: NO_STORE });
  }
}

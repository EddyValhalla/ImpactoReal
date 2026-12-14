import { NextResponse } from "next/server";
import { getAuthContext } from "@/lib/auth/supabase-server";
import { getDataProvider } from "@/lib/data";
import { mapClient } from "@/lib/data/supabase-rows";
import { createClientSchema } from "@/lib/validation/schemas";

const NO_STORE = { "Cache-Control": "private, no-store" };

export async function GET() {
  const auth = await getAuthContext();
  if (auth.mode === "supabase" && !auth.user) {
    return NextResponse.json({ error: "Autenticação obrigatória." }, { status: 401, headers: NO_STORE });
  }

  try {
    const clients = await getDataProvider(auth.client).listClients();
    return NextResponse.json({ clients }, { status: 200, headers: NO_STORE });
  } catch {
    return NextResponse.json({ error: "Não foi possível listar os clientes." }, { status: 500, headers: NO_STORE });
  }
}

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

  const parsed = createClientSchema.safeParse(body);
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
    const { data, error } = await auth.client
      .from("clientes")
      .insert({
        company: input.company,
        service: input.service,
        status: input.status,
        started_on: input.startedOn,
        monthly_hours_saved: input.monthlyHoursSaved,
        hourly_cost: input.hourlyCost,
        monthly_recurring: input.monthlyRecurring,
        case_context: input.caseContext ?? null,
        case_automation: input.caseAutomation ?? null,
        case_result: input.caseResult ?? null,
      })
      .select("*")
      .single();

    if (error || !data) {
      return NextResponse.json({ error: "Não foi possível cadastrar o cliente." }, { status: 500, headers: NO_STORE });
    }

    return NextResponse.json({ client: mapClient(data) }, { status: 201, headers: NO_STORE });
  } catch {
    return NextResponse.json({ error: "Não foi possível cadastrar o cliente." }, { status: 500, headers: NO_STORE });
  }
}

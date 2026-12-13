import { NextResponse } from "next/server";
import { getAuthContext } from "@/lib/auth/supabase-server";
import { getDataProvider } from "@/lib/data";
import { mapLead } from "@/lib/data/supabase-rows";
import { createLeadSchema } from "@/lib/validation/schemas";

const NO_STORE = { "Cache-Control": "private, no-store" };

export async function GET() {
  const auth = await getAuthContext();
  if (auth.mode === "supabase" && !auth.user) {
    return NextResponse.json({ error: "Autenticação obrigatória." }, { status: 401, headers: NO_STORE });
  }

  try {
    const leads = await getDataProvider(auth.client).listLeads();
    return NextResponse.json({ leads }, { status: 200, headers: NO_STORE });
  } catch {
    return NextResponse.json({ error: "Não foi possível listar os leads." }, { status: 500, headers: NO_STORE });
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

  const parsed = createLeadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Dados do lead inválidos." },
      { status: 400, headers: NO_STORE },
    );
  }

  if (auth.mode === "demo" || !auth.client) {
    return NextResponse.json(
      { error: "Modo demonstração é somente leitura. Configure o Supabase para gravar leads." },
      { status: 409, headers: NO_STORE },
    );
  }

  try {
    const now = new Date().toISOString();
    const payload = parsed.data;
    const { data, error } = await auth.client
      .from("leads")
      .insert({
        company: payload.company,
        contact_name: payload.contactName,
        segment: payload.segment,
        origin: payload.origin,
        stage: payload.stage,
        estimated_value: payload.estimatedValue,
        closed_at: payload.stage === "fechado" ? now : null,
        next_action: payload.nextAction ?? null,
        next_action_due_on: payload.nextActionDueOn ?? null,
      })
      .select("*")
      .single();

    if (error || !data) {
      return NextResponse.json({ error: "Não foi possível registrar o lead." }, { status: 500, headers: NO_STORE });
    }

    return NextResponse.json({ lead: mapLead(data) }, { status: 201, headers: NO_STORE });
  } catch {
    return NextResponse.json({ error: "Não foi possível registrar o lead." }, { status: 500, headers: NO_STORE });
  }
}

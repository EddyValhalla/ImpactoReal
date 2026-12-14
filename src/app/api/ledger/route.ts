import { NextResponse } from "next/server";
import { getAuthContext } from "@/lib/auth/supabase-server";
import { getDataProvider } from "@/lib/data";
import { mapLedgerEntry } from "@/lib/data/supabase-rows";
import { createLedgerEntrySchema } from "@/lib/validation/schemas";

const NO_STORE = { "Cache-Control": "private, no-store" };

export async function GET() {
  const auth = await getAuthContext();
  if (auth.mode === "supabase" && !auth.user) {
    return NextResponse.json({ error: "Autenticação obrigatória." }, { status: 401, headers: NO_STORE });
  }

  try {
    const entries = await getDataProvider(auth.client).listLedger();
    return NextResponse.json({ entries }, { status: 200, headers: NO_STORE });
  } catch {
    return NextResponse.json({ error: "Não foi possível listar os lançamentos." }, { status: 500, headers: NO_STORE });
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

  const parsed = createLedgerEntrySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Dados do lançamento inválidos." },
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
      .from("lancamentos")
      .insert({
        cliente_id: input.clientId ?? null,
        type: input.type,
        description: input.description,
        category: input.category,
        amount: input.amount,
        occurred_on: input.occurredOn,
      })
      .select("*")
      .single();

    if (error || !data) {
      return NextResponse.json({ error: "Não foi possível registrar o lançamento." }, { status: 500, headers: NO_STORE });
    }

    return NextResponse.json({ entry: mapLedgerEntry(data) }, { status: 201, headers: NO_STORE });
  } catch {
    return NextResponse.json({ error: "Não foi possível registrar o lançamento." }, { status: 500, headers: NO_STORE });
  }
}

import { NextResponse } from "next/server";
import { getAuthContext } from "@/lib/auth/supabase-server";
import { entityIdParamSchema } from "@/lib/validation/schemas";

const NO_STORE = { "Cache-Control": "private, no-store" };

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function DELETE(_request: Request, context: RouteContext) {
  const auth = await getAuthContext();
  if (auth.mode === "supabase" && !auth.user) {
    return NextResponse.json({ error: "Autenticação obrigatória." }, { status: 401, headers: NO_STORE });
  }

  const { id } = await context.params;
  const parsedId = entityIdParamSchema.safeParse(id);
  if (!parsedId.success) {
    return NextResponse.json({ error: "Identificador de lançamento inválido." }, { status: 400, headers: NO_STORE });
  }

  if (auth.mode === "demo" || !auth.client) {
    return NextResponse.json(
      { error: "Modo demonstração é somente leitura no servidor." },
      { status: 409, headers: NO_STORE },
    );
  }

  try {
    const { error } = await auth.client.from("lancamentos").delete().eq("id", parsedId.data);
    if (error) {
      return NextResponse.json({ error: "Não foi possível remover o lançamento." }, { status: 500, headers: NO_STORE });
    }
    return NextResponse.json({ ok: true }, { status: 200, headers: NO_STORE });
  } catch {
    return NextResponse.json({ error: "Não foi possível remover o lançamento." }, { status: 500, headers: NO_STORE });
  }
}

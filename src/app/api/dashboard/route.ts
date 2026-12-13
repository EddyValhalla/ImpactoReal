import { NextResponse } from "next/server";
import { getAuthContext } from "@/lib/auth/supabase-server";
import { getDataProvider, loadSnapshot } from "@/lib/data";

const NO_STORE = { "Cache-Control": "private, no-store" };

export async function GET() {
  const auth = await getAuthContext();
  if (auth.mode === "supabase" && !auth.user) {
    return NextResponse.json(
      { error: "Autenticação obrigatória." },
      { status: 401, headers: NO_STORE },
    );
  }

  try {
    const provider = getDataProvider(auth.client);
    const snapshot = await loadSnapshot(provider);
    return NextResponse.json(snapshot, { status: 200, headers: NO_STORE });
  } catch {
    return NextResponse.json(
      { error: "Não foi possível carregar os dados do painel." },
      { status: 500, headers: NO_STORE },
    );
  }
}

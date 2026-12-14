# Dashboard Impacto Real

**AUTOMAÇÃO QUE DEVOLVE TEMPO**

Painel de operação comercial, entrega de clientes, monitoramento de fluxos n8n, financeiro e apresentação de diagnósticos da **Impacto Real**.

---

## Stack e Arquitetura

- **Frontend / BFF:** Next.js 16 (App Router) + React 19 + TypeScript
- **Estilo:** Tailwind CSS v4 com tokens institucionais `--ir-*` em [src/app/globals.css](src/app/globals.css) (zero hex hardcoded em componentes)
- **Gráficos:** Recharts 3 estilizado exclusivamente com variáveis `--ir-*`
- **Dados:** Provider único ([src/lib/data/provider.ts](src/lib/data/provider.ts)) com dois adaptadores intercambiáveis por variável de ambiente:
  - `demo` (padrão sem credenciais): dataset determinístico realista para demonstração imediata
  - `supabase`: PostgreSQL + Supabase Auth (sessão em cookie via `@supabase/ssr` + `src/proxy.ts`) + RLS obrigatória por usuário
- **Automações:** Disparo de webhooks **n8n** exclusivamente pelo backend (`/api/n8n/trigger`), nunca expondo URL nem segredo no bundle do cliente
- **Validação e testes:** Zod no servidor + Vitest + React Testing Library

---

## Como Rodar Localmente

### Pré-requisitos
- Node.js 20+ (testado em Node 26)
- npm

### 1. Instalar dependências
```bash
npm install
```

### 2. Rodar em modo demonstração (sem credenciais)
Nenhuma variável de ambiente é necessária para subir em modo `demo`:
```bash
npm run dev
```
Acesse `http://localhost:3000`.

### 3. Comandos de verificação
```bash
npm run typecheck   # tsc --noEmit
npm test            # vitest run
npm run build       # build de produção Next.js
```

*(No Windows PowerShell com política de execução restrita para `.ps1`, use `npm.cmd` e `npx.cmd`.)*

---

## Variáveis de Ambiente

Copie `.env.example` para `.env.local` quando for conectar ao Supabase e ao n8n:

```bash
cp .env.example .env.local
```

| Variável | Obrigatória | Escopo | Descrição |
| :--- | :--- | :--- | :--- |
| `DATA_PROVIDER` | Não | Servidor | `demo` (padrão) ou `supabase`. Sem credenciais válidas, cai automaticamente em `demo` sem erro. |
| `SUPABASE_URL` | No modo `supabase` | Servidor | URL do projeto Supabase (`Settings → API`). |
| `SUPABASE_ANON_KEY` | No modo `supabase` | Servidor | Chave `anon` pública do Supabase (mantida apenas no servidor via SSR). |
| `N8N_WEBHOOK_URL` | Opcional | Servidor | URL completa (`http://` ou `https://`) do webhook no n8n para disparos pelo painel. |
| `N8N_WEBHOOK_SECRET` | Opcional | Servidor | Segredo enviado no header `X-Webhook-Secret` em cada chamada ao n8n. |

**Regras de segurança:**
- Nunca adicione o prefixo `NEXT_PUBLIC_` a nenhuma variável acima.
- Nunca configure a chave `service_role` do Supabase nesta aplicação.

---

## Banco de Dados, Migração e RLS (Supabase)

O schema versionado está em [supabase/migrations/0001_initial_schema.sql](supabase/migrations/0001_initial_schema.sql) e cria as 5 tabelas:
- `public.leads`
- `public.clientes`
- `public.automacoes`
- `public.execucoes`
- `public.lancamentos`

### Aplicar a migração

**Opção A — Supabase CLI:**
```bash
supabase link --project-ref <SEU_PROJECT_REF>
supabase db push
```

**Opção B — SQL Editor no painel do Supabase:**
1. Abra **SQL Editor** no seu projeto Supabase.
2. Cole o conteúdo de `supabase/migrations/0001_initial_schema.sql` e execute.
3. Em **Authentication → Users**, crie o usuário do fundador (e-mail e senha) para acessar `/entrar`.

### Políticas de Acesso (RLS)
- `ENABLE ROW LEVEL SECURITY` e `FORCE ROW LEVEL SECURITY` estão ativos nas 5 tabelas.
- O papel `anon` tem todos os privilégios revogados (`REVOKE ALL ... FROM anon`).
- Cada tabela possui 4 políticas explícitas (`SELECT`, `INSERT`, `UPDATE`, `DELETE`) restritas ao papel `authenticated` com `owner_id = (select auth.uid())`.
- Nenhuma política utiliza `using (true)` ou `with check (true)`.
- Tabelas com chaves estrangeiras (`automacoes`, `execucoes`, `lancamentos`) verificam via `EXISTS` que o registro pai pertence ao mesmo `auth.uid()`, impedindo vínculo entre contas diferentes.

---

## Conexão com o n8n via Webhook

O painel dispara eventos de automação exclusivamente pelo endpoint server-side `POST /api/n8n/trigger` (validado com Zod em [src/lib/validation/schemas.ts](src/lib/validation/schemas.ts)):

1. No n8n, crie um nó **Webhook** (`HTTP Method: POST`).
2. Configure validação de header exigindo `X-Webhook-Secret` igual ao valor definido em `N8N_WEBHOOK_SECRET`.
3. Configure `N8N_WEBHOOK_URL` e `N8N_WEBHOOK_SECRET` no `.env.local` do servidor Next.js.

### Payload enviado pelo backend ao n8n
```json
{
  "event": "automation_retry",
  "entityId": "demo-auto-4",
  "metadata": {
    "source": "dashboard"
  },
  "sentAt": "2026-12-13T18:00:00.000Z"
}
```

Eventos aceitos pelo schema do servidor:
- `lead_created`
- `diagnostic_ready` (disparado no módulo **Diagnóstico**)
- `automation_retry` (disparado no banner de erro do módulo **Automações**)
- `manual_sync`

---

## Estrutura de Módulos

1. **Visão Geral:** 6 KPIs com variação de período, gráfico Leads vs. Fechamentos (6 meses), funil horizontal de 4 etapas e lista de próximas ações com etiqueta de atraso.
2. **Comercial:** Funil detalhado clicável por etapa, alternância **Tabela / Kanban drag-and-drop** (com seletor de etapa acessível por teclado), destaque de alerta para leads parados `> 7 dias`, busca/filtros/ordenação, modal de criação/edição/exclusão de leads (`POST /api/leads`, `PATCH/DELETE /api/leads/[id]`) e gráficos por origem e segmento.
3. **Clientes e Resultados:** Cards com ROI calculado a partir de `lancamentos`, modal de criação/edição/exclusão de clientes (`POST /api/clients`, `PATCH/DELETE /api/clients/[id]`), tabela comparativa com totais no rodapé, gráfico horizontal de horas economizadas e bloco de cases.
4. **Automações:** Banner persistente de erro com reexecução via backend n8n, saúde dos fluxos e histórico das últimas execuções.
5. **Financeiro:** KPIs mensais, barras empilhadas (recorrente vs. projeto) com linha de custos sobreposta nos últimos 6 meses, modal de criação e exclusão de lançamentos (`POST /api/ledger`, `DELETE /api/ledger/[id]`) e tabela filtrável.
6. **Diagnóstico:** Modo apresentação em 5 slides com navegação por teclado (`←` / `→`), seletor de cliente, tela cheia e exportação limpa via impressão PDF.

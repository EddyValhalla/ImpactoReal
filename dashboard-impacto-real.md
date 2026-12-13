# Plano de Execução — Dashboard Impacto Real

## Stack Escolhida e Justificativa
- **Next.js (App Router) + TypeScript**: BFF server-side para proteger credenciais do Supabase e URLs/segredos de webhooks do n8n fora do bundle cliente.
- **Tailwind CSS + CSS Custom Properties (`:root`)**: todos os tokens `--ir-*` declarados na raiz; zero hex hardcoded em componentes.
- **Componentes UI (estilo shadcn/ui reestilizado)**: primitivos próprios/inspirados no shadcn com tokens `--ir-surface`, `--ir-line`, foco em `--ir-lime` e raio de `12px`.
- **Recharts**: gráficos customizados com cores exclusivamente dos tokens `--ir-*`.
- **Supabase (Postgres + Auth + RLS)** + **Provider único** (`demo` / `supabase`): sobe em `demo` automaticamente quando não há credenciais configuradas.
- **Vitest + React Testing Library**: suíte mínima automatizada (contrato do provider, renderização dos 6 módulos e verificação estática de RLS/segurança).

## Estrutura de Pastas Planejada
```text
├── public/brand/logo_impacto_real.png
├── supabase/migrations/0001_initial_schema.sql
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── dashboard/route.ts
│   │   │   ├── leads/route.ts
│   │   │   └── n8n/trigger/route.ts
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── components/
│   │   ├── brand/logo-mark.tsx
│   │   ├── charts/
│   │   ├── dashboard/dashboard-app.tsx
│   │   ├── layout/{app-shell.tsx, sidebar.tsx}
│   │   ├── modules/{overview, commercial, clients, automations, financial, diagnostic}-module.tsx
│   │   └── ui/{card, badge, button, skeleton, table, state-view}.tsx
│   ├── lib/
│   │   ├── data/{index.ts, provider.ts, demo-adapter.ts, supabase-adapter.ts}
│   │   ├── n8n/client.ts
│   │   ├── validation/schemas.ts
│   │   └── env.ts
│   └── types/dashboard.ts
├── tests/{provider.test.ts, modules.test.tsx, security-rls.test.ts}
├── .env.example
└── README.md
```

## Etapas Numeradas

1. **Etapa 1 — Scaffold Next.js + Design System + Shell**
   - Arquivos: `package.json`, `tsconfig.json`, `next.config.ts`, `postcss.config.mjs`, `src/app/globals.css`, `src/app/layout.tsx`, `src/components/brand/logo-mark.tsx`, `src/components/layout/*`, `src/components/ui/*`.
   - Dependências: nenhuma.
   - Aceite: build/typecheck limpos; tokens `--ir-*` ativos; logo no topo (`<= 28px`) e favicon; sidebar responsiva; `pt-BR`.

2. **Etapa 2 — Modelo de Dados, Migração SQL + RLS e Provider (`demo` / `supabase`)**
   - Arquivos: `supabase/migrations/0001_initial_schema.sql`, `src/types/dashboard.ts`, `src/lib/data/*`, `src/lib/env.ts`, `.env.example`.
   - Dependências: Etapa 1.
   - Aceite: 5 tabelas (`leads`, `clientes`, `automacoes`, `lancamentos`, `execucoes`) com PK `uuid`, FKs, índices, enums/constraints e RLS com políticas por `auth.uid()`; modo `demo` funcional sem credenciais.

3. **Etapa 3 — Endpoints Server-Side (BFF + Webhook n8n + Validação)**
   - Arquivos: `src/app/api/dashboard/route.ts`, `src/app/api/leads/route.ts`, `src/app/api/n8n/trigger/route.ts`, `src/lib/validation/schemas.ts`, `src/lib/n8n/client.ts`.
   - Dependências: Etapa 2.
   - Aceite: validação Zod no servidor; nenhuma chave ou URL de webhook no bundle cliente.

4. **Etapa 4 — Módulos 1 e 2: Visão Geral + Comercial**
   - Arquivos: `src/components/modules/overview-module.tsx`, `src/components/modules/commercial-module.tsx`, `src/components/charts/{leads-closings-chart, origin-bar-chart, segment-donut-chart, sales-funnel}.tsx`.
   - Dependências: Etapas 1, 2, 3.
   - Aceite: 6 KPIs com `tabular-nums`, gráficos com tokens, funil, ações com atraso, tabela filtrável/ordenável com alerta `> 7 dias` parado.

5. **Etapa 5 — Módulos 3, 4 e 5: Clientes e Resultados + Automações + Financeiro**
   - Arquivos: `src/components/modules/{clients, automations, financial}-module.tsx`, `src/components/charts/{hours-bar-chart, revenue-cost-chart}.tsx`.
   - Dependências: Etapas 1, 2, 3.
   - Aceite: ROI calculado e totais no rodapé em Clientes; banner persistente de erro em Automações; barras empilhadas + linha de custos em Financeiro.

6. **Etapa 6 — Módulo 6: Diagnóstico (Apresentação) + Integração SPA**
   - Arquivos: `src/components/modules/diagnostic-module.tsx`, `src/components/dashboard/dashboard-app.tsx`, `src/app/page.tsx`.
   - Dependências: Etapas 4, 5.
   - Aceite: 5 slides com navegação `←` / `→`, tela cheia e impressão PDF; 6 módulos navegáveis sem recarregar página.

7. **Etapa 7 — Testes, Segurança (`/coordinate`), Verificação Final (`/verify`) e README**
   - Arquivos: `vitest.config.ts`, `tests/*`, `README.md`.
   - Dependências: Etapa 6.
   - Aceite: todos os 11 critérios de aceite do briefing aprovados por execução real.

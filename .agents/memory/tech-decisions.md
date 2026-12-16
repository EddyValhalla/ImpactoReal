---
type: project
created: 2026-07-18
updated: 2026-12-13
---

# Technical Decisions

## AG Kit
- Component metadata uses SemVer while the toolkit release keeps CalVer.
- `manifest.json` and `manifest.lock.json` must remain synchronized with component frontmatter.

## Dashboard Impacto Real (2026-12-13)
- **Supabase Project:** `impacto-real` (`ref: dmqquzoaoaztjylhbved`, region `sa-east-1`, org `oxudtnkhwnudqqgudufo`), migration `initial_schema` applied (`0` security advisor lints).
- **Stack:** Next.js 16.5 (App Router + `src/proxy.ts`), React 19, TypeScript strict, Tailwind CSS v4 (`@theme inline` with `--color-*: initial`), Recharts 3 (`isAnimationActive={false}`), Zod 4, `@supabase/ssr` + `@supabase/supabase-js`, Vitest + Testing Library (`jsdom`).
- **Database tables (`supabase/migrations/0001_initial_schema.sql`):** `public.leads`, `public.clientes`, `public.automacoes`, `public.execucoes`, `public.lancamentos` — all with `uuid` PK, `owner_id` FK to `auth.users`, `created_at`/`updated_at` trigger, `ENABLE` + `FORCE ROW LEVEL SECURITY`, `REVOKE ALL` from `public, anon, authenticated` before narrow `SELECT/INSERT/UPDATE/DELETE` grants to `authenticated`, and per-owner `auth.uid()` policies with cross-tenant `EXISTS` checks on FKs.
- **Data Provider:** Single `DataProvider` interface (`src/lib/data/provider.ts`) with `demo` (default, deterministic seed) and `supabase` adapters. Server write endpoints (`POST /api/leads`, `PATCH/DELETE /api/leads/[id]`, `POST /api/clients`, `PATCH/DELETE /api/clients/[id]`, `POST /api/ledger`, `DELETE /api/ledger/[id]`, `POST /api/n8n/trigger`) validate with Zod and return `409` in `demo` mode; in `demo` mode the UI applies mutations locally in session memory for live client demos.
- **Auth & Security:** Cookie-based SSR auth via `@supabase/ssr` (`/entrar`, `/api/auth/login`, `/api/auth/logout`, `src/proxy.ts`). Zero `NEXT_PUBLIC_` secrets, zero `service_role` key; `server-only` guards on Supabase/n8n server modules; `redirect: "error"` and `502` masking on n8n webhook calls.
- **UI & Brand Patterns:**
  - Real cropped logo symbol at `public/brand/logo-symbol.png` (`28px` height in header) and `src/app/icon.png` (`32px` favicon); `public/brand/logo_impacto_real.png` untouched.
  - All 13 `--ir-*` CSS variables declared in `src/app/globals.css`; zero hardcoded hex in `src/components/**`; max 3 lime elements per viewport; WCAG AA contrast (>= 4.5:1) enforced in automated tests.
  - Pure metrics layer in `src/lib/metrics/` (`overview`, `commercial`, `clients`, `automations`, `financial`, `diagnostic`) and `pt-BR` formatters in `src/lib/format.ts`.
  - Reusable primitives in `src/components/ui/` (`card`, `button`, `badge`, `dialog`, `skeleton`, `state-view`, `kpi-card`, `table` with `stickyFirst` for mobile, `input`/`select`) + Commercial Kanban drag-and-drop with keyboard stage selector.

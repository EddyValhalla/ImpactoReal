---
type: project
created: 2026-12-13
updated: 2026-12-13
---

# Impacto Real — Identidade, Marca e Stack

## Identidade
- **Empresa**: Impacto Real — sistemas de IA aplicada, fundador solo.
- **Idioma**: Interface 100% em português do Brasil (`pt-BR`). Código, variáveis, tipos e comentários em inglês.
- **Slogan oficial**: `AUTOMAÇÃO QUE DEVOLVE TEMPO` (caixa alta, peso leve, tracking amplo; nunca reescrever nem traduzir).
- **Logo**: `public/brand/logo_impacto_real.png` (seta facetada em lime + wordmark "IMPACTO REAL" em branco sobre grafite).

## Paleta Institucional (Tokens Obrigatórios)
- `--ir-void`: `#0B0C0B` (fundo raiz da aplicação)
- `--ir-graphite`: `#121212` (fundo de seções)
- `--ir-surface`: `#1A1B19` (cards e painéis)
- `--ir-surface-2`: `#212320` (elementos elevados, hover)
- `--ir-line`: `#2A2C28` (bordas de 1px)
- `--ir-chumbo`: `#333333` (divisores e estados inativos)
- `--ir-lime`: `#CCFF33` (acento único da marca — **nunca preenchimento** de áreas grandes, cards ou seções; máximo 3 elementos em lime por viewport)
- `--ir-lime-dim`: `#A8D62A` (acento em hover/pressed)
- `--ir-text`: `#F5F6F4` (texto principal)
- `--ir-muted`: `#9AA096` (texto secundário)
- `--ir-positive`: `#7FD94A` (métrica positiva)
- `--ir-danger`: `#F2545B` (alerta e negativo)
- `--ir-warn`: `#F0B429` (atenção)

## Regra de Precedência
- Os tokens de marca e regras visuais do briefing da Impacto Real **vencem qualquer regra de design genérica do kit** em caso de conflito.

## Stack
- **Frontend / BFF**: Next.js (App Router) + TypeScript + Tailwind CSS + shadcn/ui (reestilizado) + Recharts.
- **Backend / Dados**: Supabase (Postgres + Auth + RLS) com camada de provider única (`demo` e `supabase`).
- **Automações**: n8n via webhooks chamados exclusivamente pelo backend.
- **Ambiente**: Google Antigravity IDE com AG Kit.

# Memory Index

## Project
- [project] Always create a new dedicated branch for major code changes → project-conventions.md
- [project] AG Kit only supports Gemini CLI and Google Antigravity (not other AI coding tools) → project-conventions.md
- [project] Component metadata uses SemVer while toolkit releases use CalVer → tech-decisions.md
- [project] Impacto Real: applied AI systems, solo founder, pt-BR UI / EN code → impacto-real-brand.md
- [project] Brand tokens (--ir-void #0B0C0B, --ir-lime #CCFF33 accent only, never fill) override generic kit design rules → impacto-real-brand.md
- [project] Stack: Next.js (App Router) + Supabase (Postgres/Auth/RLS) + n8n webhooks (server-only) → impacto-real-brand.md
- [project] Tables: leads, clientes, automacoes, execucoes, lancamentos (RLS+FORCE, owner_id=auth.uid(), demo/supabase provider) → tech-decisions.md
- [project] Brand assets: public/brand/logo-symbol.png (28px header) + src/app/icon.png (32px favicon); pure metrics in src/lib/metrics/ → tech-decisions.md

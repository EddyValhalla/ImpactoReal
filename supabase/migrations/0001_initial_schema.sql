-- Impacto Real dashboard — initial schema
-- Every table: uuid PK, explicit FKs, indexes on filter/sort columns,
-- created_at/updated_at, enums for status/stage, and RLS scoped per user.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------- enums
create type public.lead_stage         as enum ('novo', 'diagnostico', 'proposta', 'fechado', 'perdido');
create type public.lead_origin        as enum ('indicacao', 'linkedin', 'instagram', 'google', 'whatsapp', 'evento', 'outro');
create type public.lead_segment       as enum ('clinica', 'escritorio', 'servicos', 'comercio', 'outro');
create type public.service_type       as enum ('automacao', 'agente_ia', 'crm');
create type public.client_status      as enum ('onboarding', 'ativo', 'pausado', 'concluido');
create type public.automation_status  as enum ('ativa', 'pausada', 'erro');
create type public.execution_status   as enum ('sucesso', 'erro');
create type public.entry_type         as enum ('receita_recorrente', 'receita_projeto', 'custo');

-- ------------------------------------------------------- updated_at trigger
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------- leads
create table public.leads (
  id                uuid primary key default gen_random_uuid(),
  owner_id          uuid not null default auth.uid() references auth.users (id) on delete cascade,
  company           text not null check (length(btrim(company)) > 0),
  contact_name      text not null check (length(btrim(contact_name)) > 0),
  segment           public.lead_segment not null,
  origin            public.lead_origin not null,
  stage             public.lead_stage not null default 'novo',
  estimated_value   numeric(12, 2) not null default 0 check (estimated_value >= 0),
  diagnostic_at     timestamptz,
  proposal_at       timestamptz,
  closed_at         timestamptz,
  last_contact_at   timestamptz not null default now(),
  next_action       text,
  next_action_due_on date,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  check (stage <> 'fechado' or closed_at is not null)
);

create index leads_owner_stage_idx        on public.leads (owner_id, stage);
create index leads_owner_origin_idx       on public.leads (owner_id, origin);
create index leads_owner_last_contact_idx on public.leads (owner_id, last_contact_at desc);
create index leads_owner_created_idx      on public.leads (owner_id, created_at desc);

-- -------------------------------------------------------------- clientes
create table public.clientes (
  id                  uuid primary key default gen_random_uuid(),
  owner_id            uuid not null default auth.uid() references auth.users (id) on delete cascade,
  company             text not null check (length(btrim(company)) > 0),
  service             public.service_type not null,
  status              public.client_status not null default 'onboarding',
  started_on          date not null,
  monthly_hours_saved numeric(8, 1) not null default 0 check (monthly_hours_saved >= 0),
  hourly_cost         numeric(10, 2) not null default 0 check (hourly_cost >= 0),
  monthly_recurring   numeric(12, 2) not null default 0 check (monthly_recurring >= 0),
  case_context        text,
  case_automation     text,
  case_result         text,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create index clientes_owner_status_idx  on public.clientes (owner_id, status);
create index clientes_owner_started_idx on public.clientes (owner_id, started_on desc);

-- ------------------------------------------------------------ automacoes
create table public.automacoes (
  id               uuid primary key default gen_random_uuid(),
  owner_id         uuid not null default auth.uid() references auth.users (id) on delete cascade,
  cliente_id       uuid references public.clientes (id) on delete set null,
  name             text not null check (length(btrim(name)) > 0),
  status           public.automation_status not null default 'ativa',
  n8n_workflow_id  text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index automacoes_owner_status_idx  on public.automacoes (owner_id, status);
create index automacoes_owner_created_idx on public.automacoes (owner_id, created_at desc);
create index automacoes_cliente_idx       on public.automacoes (cliente_id);

-- ------------------------------------------------------------- execucoes
create table public.execucoes (
  id            uuid primary key default gen_random_uuid(),
  owner_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  automacao_id  uuid not null references public.automacoes (id) on delete cascade,
  status        public.execution_status not null,
  started_at    timestamptz not null default now(),
  duration_ms   integer not null default 0 check (duration_ms >= 0),
  error_message text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  check (status <> 'erro' or (error_message is not null and length(btrim(error_message)) > 0))
);

create index execucoes_automacao_started_idx on public.execucoes (automacao_id, started_at desc);
create index execucoes_owner_started_idx     on public.execucoes (owner_id, started_at desc);

-- ----------------------------------------------------------- lancamentos
create table public.lancamentos (
  id           uuid primary key default gen_random_uuid(),
  owner_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  cliente_id   uuid references public.clientes (id) on delete set null,
  type         public.entry_type not null,
  description  text not null check (length(btrim(description)) > 0),
  category     text not null check (length(btrim(category)) > 0),
  amount       numeric(12, 2) not null check (amount > 0),
  occurred_on  date not null,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index lancamentos_owner_occurred_idx on public.lancamentos (owner_id, occurred_on desc);
create index lancamentos_owner_type_idx     on public.lancamentos (owner_id, type);
create index lancamentos_cliente_idx        on public.lancamentos (cliente_id);

-- --------------------------------------------------- updated_at triggers
create trigger leads_set_updated_at       before update on public.leads       for each row execute function public.set_updated_at();
create trigger clientes_set_updated_at    before update on public.clientes    for each row execute function public.set_updated_at();
create trigger automacoes_set_updated_at  before update on public.automacoes  for each row execute function public.set_updated_at();
create trigger execucoes_set_updated_at   before update on public.execucoes   for each row execute function public.set_updated_at();
create trigger lancamentos_set_updated_at before update on public.lancamentos for each row execute function public.set_updated_at();

-- ------------------------------------------------------------------ RLS
-- Enabled on EVERY table. No `using (true)` anywhere: each policy ties the row
-- to its owner. Rows that reference another table must reference one the same
-- user owns, so a user can never attach data to someone else's records.
alter table public.leads       enable row level security;
alter table public.clientes    enable row level security;
alter table public.automacoes  enable row level security;
alter table public.execucoes   enable row level security;
alter table public.lancamentos enable row level security;

alter table public.leads       force row level security;
alter table public.clientes    force row level security;
alter table public.automacoes  force row level security;
alter table public.execucoes   force row level security;
alter table public.lancamentos force row level security;

revoke all on public.leads, public.clientes, public.automacoes, public.execucoes, public.lancamentos from public, anon, authenticated;
grant select, insert, update, delete
  on public.leads, public.clientes, public.automacoes, public.execucoes, public.lancamentos
  to authenticated;

-- leads
create policy leads_select_own on public.leads for select to authenticated
  using (owner_id = (select auth.uid()));
create policy leads_insert_own on public.leads for insert to authenticated
  with check (owner_id = (select auth.uid()));
create policy leads_update_own on public.leads for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));
create policy leads_delete_own on public.leads for delete to authenticated
  using (owner_id = (select auth.uid()));

-- clientes
create policy clientes_select_own on public.clientes for select to authenticated
  using (owner_id = (select auth.uid()));
create policy clientes_insert_own on public.clientes for insert to authenticated
  with check (owner_id = (select auth.uid()));
create policy clientes_update_own on public.clientes for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));
create policy clientes_delete_own on public.clientes for delete to authenticated
  using (owner_id = (select auth.uid()));

-- automacoes (cliente_id, when set, must belong to the same user)
create policy automacoes_select_own on public.automacoes for select to authenticated
  using (owner_id = (select auth.uid()));
create policy automacoes_insert_own on public.automacoes for insert to authenticated
  with check (
    owner_id = (select auth.uid())
    and (cliente_id is null or exists (
      select 1 from public.clientes c
      where c.id = cliente_id and c.owner_id = (select auth.uid())
    ))
  );
create policy automacoes_update_own on public.automacoes for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (
    owner_id = (select auth.uid())
    and (cliente_id is null or exists (
      select 1 from public.clientes c
      where c.id = cliente_id and c.owner_id = (select auth.uid())
    ))
  );
create policy automacoes_delete_own on public.automacoes for delete to authenticated
  using (owner_id = (select auth.uid()));

-- execucoes (automacao_id must belong to the same user)
create policy execucoes_select_own on public.execucoes for select to authenticated
  using (owner_id = (select auth.uid()));
create policy execucoes_insert_own on public.execucoes for insert to authenticated
  with check (
    owner_id = (select auth.uid())
    and exists (
      select 1 from public.automacoes a
      where a.id = automacao_id and a.owner_id = (select auth.uid())
    )
  );
create policy execucoes_update_own on public.execucoes for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (
    owner_id = (select auth.uid())
    and exists (
      select 1 from public.automacoes a
      where a.id = automacao_id and a.owner_id = (select auth.uid())
    )
  );
create policy execucoes_delete_own on public.execucoes for delete to authenticated
  using (owner_id = (select auth.uid()));

-- lancamentos (cliente_id, when set, must belong to the same user)
create policy lancamentos_select_own on public.lancamentos for select to authenticated
  using (owner_id = (select auth.uid()));
create policy lancamentos_insert_own on public.lancamentos for insert to authenticated
  with check (
    owner_id = (select auth.uid())
    and (cliente_id is null or exists (
      select 1 from public.clientes c
      where c.id = cliente_id and c.owner_id = (select auth.uid())
    ))
  );
create policy lancamentos_update_own on public.lancamentos for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (
    owner_id = (select auth.uid())
    and (cliente_id is null or exists (
      select 1 from public.clientes c
      where c.id = cliente_id and c.owner_id = (select auth.uid())
    ))
  );
create policy lancamentos_delete_own on public.lancamentos for delete to authenticated
  using (owner_id = (select auth.uid()));

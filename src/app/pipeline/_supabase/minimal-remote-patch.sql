-- Minimal patch for the current remote Supabase project.
-- Verified remotely on 2026-05-15 with the public API:
-- existing: pipeline_leads, pipeline_projects, pipeline_post_delivery, pipeline_activity
-- missing: pipeline_team_tasks, pipeline_finance_expenses, pipeline_finance_reserves
--
-- Paste this file in Supabase SQL Editor only if you want to add the missing
-- timeline + finance tables without replaying the full schema.sql.

create extension if not exists pgcrypto;

create or replace function public.pipeline_set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.pipeline_is_allowed_user()
returns boolean
language sql
stable
set search_path = public
as $$
  select coalesce(
    lower(auth.jwt() ->> 'email') = 'valhora.ia@gmail.com',
    false
  );
$$;

create table if not exists public.pipeline_team_tasks (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  owner_user_id uuid not null,
  title text not null,
  responsible text not null check (
    responsible in (
      'Juan León',
      'Santiago Navarrete',
      'Santiago Gordillo',
      'Camilo Contreras'
    )
  ),
  start_date date not null,
  end_date date not null,
  project_id uuid null references public.pipeline_projects(id) on delete set null,
  check (end_date >= start_date)
);

create index if not exists idx_pipeline_team_tasks_owner_dates
on public.pipeline_team_tasks(owner_user_id, responsible, start_date, end_date);

drop trigger if exists trg_pipeline_team_tasks_updated_at on public.pipeline_team_tasks;
create trigger trg_pipeline_team_tasks_updated_at
before update on public.pipeline_team_tasks
for each row
execute function public.pipeline_set_updated_at();

alter table public.pipeline_team_tasks enable row level security;

drop policy if exists pipeline_team_tasks_select_own on public.pipeline_team_tasks;
create policy pipeline_team_tasks_select_own
on public.pipeline_team_tasks
for select
using (owner_user_id = auth.uid() and public.pipeline_is_allowed_user());

drop policy if exists pipeline_team_tasks_insert_own on public.pipeline_team_tasks;
create policy pipeline_team_tasks_insert_own
on public.pipeline_team_tasks
for insert
with check (owner_user_id = auth.uid() and public.pipeline_is_allowed_user());

drop policy if exists pipeline_team_tasks_update_own on public.pipeline_team_tasks;
create policy pipeline_team_tasks_update_own
on public.pipeline_team_tasks
for update
using (owner_user_id = auth.uid() and public.pipeline_is_allowed_user())
with check (owner_user_id = auth.uid() and public.pipeline_is_allowed_user());

drop policy if exists pipeline_team_tasks_delete_own on public.pipeline_team_tasks;
create policy pipeline_team_tasks_delete_own
on public.pipeline_team_tasks
for delete
using (owner_user_id = auth.uid() and public.pipeline_is_allowed_user());

create table if not exists public.pipeline_finance_expenses (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz,
  owner_user_id uuid not null,
  name text not null,
  category text not null check (
    category in (
      'Software',
      'Infraestructura',
      'Hosting',
      'Dominio',
      'Nomina',
      'Operaciones',
      'Marketing',
      'Impuestos',
      'Otro'
    )
  ),
  amount numeric not null check (amount >= 0),
  currency text not null check (currency in ('COP', 'USD')),
  frequency text not null check (frequency in ('monthly', 'annual', 'one_time')),
  status text not null check (status in ('active', 'pending', 'paid', 'paused')),
  date date not null,
  subscription_start_date date,
  renewal_day int check (renewal_day between 1 and 31),
  notes text not null default '',
  related_project_id uuid null references public.pipeline_projects(id) on delete set null
);

create table if not exists public.pipeline_finance_reserves (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz,
  owner_user_id uuid not null,
  client_name text not null,
  reserve_type text not null check (
    reserve_type in (
      'subscription',
      'domain',
      'hosting',
      'lovable',
      'chatgpt',
      'buffer',
      'tax',
      'custom'
    )
  ),
  expense_id uuid null references public.pipeline_finance_expenses(id) on delete set null,
  amount numeric not null check (amount >= 0),
  currency text not null check (currency in ('COP', 'USD')),
  coverage_start_date date,
  coverage_months int check (coverage_months is null or coverage_months >= 0),
  renewal_date date,
  status text not null check (status in ('reserved', 'pending', 'released')),
  notes text not null default '',
  related_project_id uuid null references public.pipeline_projects(id) on delete set null
);

create table if not exists public.pipeline_finance_reserve_history (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  reserve_id uuid not null references public.pipeline_finance_reserves(id) on delete cascade,
  amount numeric not null check (amount >= 0),
  currency text not null check (currency in ('COP', 'USD')),
  months_added int check (months_added is null or months_added >= 0),
  coverage_start_date date,
  coverage_end_date date,
  note text not null default ''
);

create table if not exists public.pipeline_finance_hosting (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz,
  owner_user_id uuid not null,
  client_name text not null,
  plan text not null check (plan in ('monthly', 'annual')),
  amount_charged numeric not null check (amount_charged >= 0),
  currency text not null check (currency in ('COP', 'USD')),
  start_date date not null,
  renewal_date date not null,
  payment_status text not null check (payment_status in ('paid', 'pending', 'overdue')),
  notes text not null default '',
  related_project_id uuid null references public.pipeline_projects(id) on delete set null
);

create table if not exists public.pipeline_finance_settings (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  owner_user_id uuid not null unique,
  exchange_rate_usd_to_cop numeric not null check (exchange_rate_usd_to_cop > 0)
);

create table if not exists public.pipeline_finance_logs (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  owner_user_id uuid not null,
  entity_type text not null check (entity_type in ('expense', 'reserve', 'hosting', 'settings')),
  entity_id uuid null,
  action text not null check (action in ('create', 'update', 'archive', 'restore', 'revert')),
  title text not null,
  description text not null default '',
  amount numeric null,
  currency text null check (currency in ('COP', 'USD')),
  before_data jsonb null,
  after_data jsonb null,
  reverted_at timestamptz null,
  reverted_by_log_id uuid null references public.pipeline_finance_logs(id) on delete set null
);

alter table public.pipeline_finance_expenses
  add column if not exists archived_at timestamptz;

alter table public.pipeline_finance_reserves
  add column if not exists archived_at timestamptz;

alter table public.pipeline_finance_hosting
  add column if not exists archived_at timestamptz;

create index if not exists idx_pipeline_finance_logs_owner_created
on public.pipeline_finance_logs(owner_user_id, created_at desc);

create unique index if not exists idx_pipeline_finance_reserves_unique_expense
on public.pipeline_finance_reserves(expense_id)
where expense_id is not null;

create index if not exists idx_pipeline_finance_expenses_owner_date
on public.pipeline_finance_expenses(owner_user_id, frequency, date);

create index if not exists idx_pipeline_finance_reserves_owner_status
on public.pipeline_finance_reserves(owner_user_id, status, renewal_date);

create index if not exists idx_pipeline_finance_history_reserve_created
on public.pipeline_finance_reserve_history(reserve_id, created_at desc);

create index if not exists idx_pipeline_finance_hosting_owner_renewal
on public.pipeline_finance_hosting(owner_user_id, payment_status, renewal_date);

drop trigger if exists trg_pipeline_finance_expenses_updated_at on public.pipeline_finance_expenses;
create trigger trg_pipeline_finance_expenses_updated_at
before update on public.pipeline_finance_expenses
for each row
execute function public.pipeline_set_updated_at();

drop trigger if exists trg_pipeline_finance_reserves_updated_at on public.pipeline_finance_reserves;
create trigger trg_pipeline_finance_reserves_updated_at
before update on public.pipeline_finance_reserves
for each row
execute function public.pipeline_set_updated_at();

drop trigger if exists trg_pipeline_finance_hosting_updated_at on public.pipeline_finance_hosting;
create trigger trg_pipeline_finance_hosting_updated_at
before update on public.pipeline_finance_hosting
for each row
execute function public.pipeline_set_updated_at();

drop trigger if exists trg_pipeline_finance_settings_updated_at on public.pipeline_finance_settings;
create trigger trg_pipeline_finance_settings_updated_at
before update on public.pipeline_finance_settings
for each row
execute function public.pipeline_set_updated_at();

alter table public.pipeline_finance_expenses enable row level security;
alter table public.pipeline_finance_reserves enable row level security;
alter table public.pipeline_finance_reserve_history enable row level security;
alter table public.pipeline_finance_hosting enable row level security;
alter table public.pipeline_finance_settings enable row level security;
alter table public.pipeline_finance_logs enable row level security;

drop policy if exists pipeline_finance_expenses_select_own on public.pipeline_finance_expenses;
create policy pipeline_finance_expenses_select_own
on public.pipeline_finance_expenses
for select
using (owner_user_id = auth.uid() and public.pipeline_is_allowed_user());

drop policy if exists pipeline_finance_expenses_insert_own on public.pipeline_finance_expenses;
create policy pipeline_finance_expenses_insert_own
on public.pipeline_finance_expenses
for insert
with check (owner_user_id = auth.uid() and public.pipeline_is_allowed_user());

drop policy if exists pipeline_finance_expenses_update_own on public.pipeline_finance_expenses;
create policy pipeline_finance_expenses_update_own
on public.pipeline_finance_expenses
for update
using (owner_user_id = auth.uid() and public.pipeline_is_allowed_user())
with check (owner_user_id = auth.uid() and public.pipeline_is_allowed_user());

drop policy if exists pipeline_finance_expenses_delete_own on public.pipeline_finance_expenses;
create policy pipeline_finance_expenses_delete_own
on public.pipeline_finance_expenses
for delete
using (owner_user_id = auth.uid() and public.pipeline_is_allowed_user());

drop policy if exists pipeline_finance_reserves_select_own on public.pipeline_finance_reserves;
create policy pipeline_finance_reserves_select_own
on public.pipeline_finance_reserves
for select
using (owner_user_id = auth.uid() and public.pipeline_is_allowed_user());

drop policy if exists pipeline_finance_reserves_insert_own on public.pipeline_finance_reserves;
create policy pipeline_finance_reserves_insert_own
on public.pipeline_finance_reserves
for insert
with check (owner_user_id = auth.uid() and public.pipeline_is_allowed_user());

drop policy if exists pipeline_finance_reserves_update_own on public.pipeline_finance_reserves;
create policy pipeline_finance_reserves_update_own
on public.pipeline_finance_reserves
for update
using (owner_user_id = auth.uid() and public.pipeline_is_allowed_user())
with check (owner_user_id = auth.uid() and public.pipeline_is_allowed_user());

drop policy if exists pipeline_finance_reserves_delete_own on public.pipeline_finance_reserves;
create policy pipeline_finance_reserves_delete_own
on public.pipeline_finance_reserves
for delete
using (owner_user_id = auth.uid() and public.pipeline_is_allowed_user());

drop policy if exists pipeline_finance_history_select_own on public.pipeline_finance_reserve_history;
create policy pipeline_finance_history_select_own
on public.pipeline_finance_reserve_history
for select
using (
  exists (
    select 1
    from public.pipeline_finance_reserves r
    where r.id = reserve_id
      and r.owner_user_id = auth.uid()
      and public.pipeline_is_allowed_user()
  )
);

drop policy if exists pipeline_finance_history_insert_own on public.pipeline_finance_reserve_history;
create policy pipeline_finance_history_insert_own
on public.pipeline_finance_reserve_history
for insert
with check (
  exists (
    select 1
    from public.pipeline_finance_reserves r
    where r.id = reserve_id
      and r.owner_user_id = auth.uid()
      and public.pipeline_is_allowed_user()
  )
);

drop policy if exists pipeline_finance_history_update_own on public.pipeline_finance_reserve_history;
create policy pipeline_finance_history_update_own
on public.pipeline_finance_reserve_history
for update
using (
  exists (
    select 1
    from public.pipeline_finance_reserves r
    where r.id = reserve_id
      and r.owner_user_id = auth.uid()
      and public.pipeline_is_allowed_user()
  )
)
with check (
  exists (
    select 1
    from public.pipeline_finance_reserves r
    where r.id = reserve_id
      and r.owner_user_id = auth.uid()
      and public.pipeline_is_allowed_user()
  )
);

drop policy if exists pipeline_finance_history_delete_own on public.pipeline_finance_reserve_history;
create policy pipeline_finance_history_delete_own
on public.pipeline_finance_reserve_history
for delete
using (
  exists (
    select 1
    from public.pipeline_finance_reserves r
    where r.id = reserve_id
      and r.owner_user_id = auth.uid()
      and public.pipeline_is_allowed_user()
  )
);

drop policy if exists pipeline_finance_hosting_select_own on public.pipeline_finance_hosting;
create policy pipeline_finance_hosting_select_own
on public.pipeline_finance_hosting
for select
using (owner_user_id = auth.uid() and public.pipeline_is_allowed_user());

drop policy if exists pipeline_finance_hosting_insert_own on public.pipeline_finance_hosting;
create policy pipeline_finance_hosting_insert_own
on public.pipeline_finance_hosting
for insert
with check (owner_user_id = auth.uid() and public.pipeline_is_allowed_user());

drop policy if exists pipeline_finance_hosting_update_own on public.pipeline_finance_hosting;
create policy pipeline_finance_hosting_update_own
on public.pipeline_finance_hosting
for update
using (owner_user_id = auth.uid() and public.pipeline_is_allowed_user())
with check (owner_user_id = auth.uid() and public.pipeline_is_allowed_user());

drop policy if exists pipeline_finance_hosting_delete_own on public.pipeline_finance_hosting;
create policy pipeline_finance_hosting_delete_own
on public.pipeline_finance_hosting
for delete
using (owner_user_id = auth.uid() and public.pipeline_is_allowed_user());

drop policy if exists pipeline_finance_settings_select_own on public.pipeline_finance_settings;
create policy pipeline_finance_settings_select_own
on public.pipeline_finance_settings
for select
using (owner_user_id = auth.uid() and public.pipeline_is_allowed_user());

drop policy if exists pipeline_finance_settings_insert_own on public.pipeline_finance_settings;
create policy pipeline_finance_settings_insert_own
on public.pipeline_finance_settings
for insert
with check (owner_user_id = auth.uid() and public.pipeline_is_allowed_user());

drop policy if exists pipeline_finance_settings_update_own on public.pipeline_finance_settings;
create policy pipeline_finance_settings_update_own
on public.pipeline_finance_settings
for update
using (owner_user_id = auth.uid() and public.pipeline_is_allowed_user())
with check (owner_user_id = auth.uid() and public.pipeline_is_allowed_user());

drop policy if exists pipeline_finance_settings_delete_own on public.pipeline_finance_settings;
create policy pipeline_finance_settings_delete_own
on public.pipeline_finance_settings
for delete
using (owner_user_id = auth.uid() and public.pipeline_is_allowed_user());

drop policy if exists pipeline_finance_logs_select_own on public.pipeline_finance_logs;
create policy pipeline_finance_logs_select_own
on public.pipeline_finance_logs
for select
using (owner_user_id = auth.uid() and public.pipeline_is_allowed_user());

drop policy if exists pipeline_finance_logs_insert_own on public.pipeline_finance_logs;
create policy pipeline_finance_logs_insert_own
on public.pipeline_finance_logs
for insert
with check (owner_user_id = auth.uid() and public.pipeline_is_allowed_user());

drop policy if exists pipeline_finance_logs_update_own on public.pipeline_finance_logs;
create policy pipeline_finance_logs_update_own
on public.pipeline_finance_logs
for update
using (owner_user_id = auth.uid() and public.pipeline_is_allowed_user())
with check (owner_user_id = auth.uid() and public.pipeline_is_allowed_user());

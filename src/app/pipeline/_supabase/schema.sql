-- Pipeline module schema for Supabase
-- Apply in SQL editor or migration runner.

create extension if not exists pgcrypto;

create table if not exists public.pipeline_leads (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  owner_user_id uuid not null,
  nombre_negocio text not null,
  contacto text,
  telefono text,
  email text,
  instagram text,
  ciudad text,
  pais text,
  vendedor text,
  fuente_lead text,
  ticket_estimado numeric,
  ticket_final numeric,
  metodo_pago text,
  pago_inicial_recibido boolean not null default false,
  monto_pagado numeric not null default 0,
  fechas_clave date,
  ultimo_contacto date,
  proxima_accion text,
  prioridad text not null default 'Media' check (prioridad in ('Alta', 'Media', 'Baja')),
  probabilidad int not null default 0 check (probabilidad between 0 and 100),
  estado text not null check (
    estado in (
      'Contacto',
      'Demo',
      'Brief + Cotizador Enviado',
      'MVP',
      'Cerrado Ganado',
      'Cerrado Perdido'
    )
  ),
  notes text not null default ''
);

alter table public.pipeline_leads
drop constraint if exists pipeline_leads_estado_check;

update public.pipeline_leads
set estado = case estado
  when 'Lead Nuevo' then 'Contacto'
  when 'Contactado' then 'Contacto'
  when 'Aceptó Demo' then 'Demo'
  when 'Demo Enviada' then 'Demo'
  when 'Encuesta Recibida' then 'Brief + Cotizador Enviado'
  when 'Reunión Agendada' then 'Brief + Cotizador Enviado'
  when 'En Negociación' then 'Brief + Cotizador Enviado'
  else estado
end;

alter table public.pipeline_leads
add constraint pipeline_leads_estado_check
check (
  estado in (
    'Contacto',
    'Demo',
    'Brief + Cotizador Enviado',
    'MVP',
    'Cerrado Ganado',
    'Cerrado Perdido'
  )
);

alter table public.pipeline_leads
drop constraint if exists pipeline_leads_non_negative_money_check;

alter table public.pipeline_leads
add constraint pipeline_leads_non_negative_money_check
check (
  (ticket_estimado is null or ticket_estimado >= 0)
  and (ticket_final is null or ticket_final >= 0)
  and monto_pagado >= 0
);

alter table public.pipeline_leads
drop constraint if exists pipeline_leads_mvp_advance_check;

alter table public.pipeline_leads
add constraint pipeline_leads_mvp_advance_check
check (
  estado <> 'MVP'
  or coalesce(monto_pagado, 0) > 0
);

alter table public.pipeline_leads
drop constraint if exists pipeline_leads_closed_won_ticket_final_check;

alter table public.pipeline_leads
add constraint pipeline_leads_closed_won_ticket_final_check
check (
  estado <> 'Cerrado Ganado'
  or (ticket_final is not null and ticket_final > 0)
);

alter table public.pipeline_leads
drop constraint if exists pipeline_leads_closed_lost_ticket_final_check;

alter table public.pipeline_leads
add constraint pipeline_leads_closed_lost_ticket_final_check
check (
  estado <> 'Cerrado Perdido'
  or (ticket_final is null and coalesce(ticket_estimado, 0) = 0)
);

create table if not exists public.pipeline_projects (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  owner_user_id uuid not null,
  lead_id uuid not null references public.pipeline_leads(id) on delete restrict,
  cliente text not null,
  pais text,
  desarrollador_asignado text,
  fecha_inicio date,
  fecha_entrega_estimada date,
  lovable_url text,
  github_url text,
  estado_produccion text not null default 'Brief' check (
    estado_produccion in (
      'Brief',
      'Diseño',
      'Desarrollo (Front-end)',
      'Desarrollo (Back-end)',
      'Iteración',
      'Esperando aprobación del cliente',
      'Desplegado'
    )
  ),
  pago_final_recibido boolean not null default false,
  unique (lead_id)
);

alter table public.pipeline_projects
add column if not exists lovable_url text;

alter table public.pipeline_projects
add column if not exists github_url text;

update public.pipeline_projects
set estado_produccion = case estado_produccion
  when 'Desarrollo' then 'Desarrollo (Front-end)'
  when 'QA' then 'Iteración'
  when 'Publicado' then 'Desplegado'
  else estado_produccion
end;

update public.pipeline_projects
set estado_produccion = 'Brief'
where coalesce(estado_produccion, '') not in (
  'Brief',
  'Diseño',
  'Desarrollo (Front-end)',
  'Desarrollo (Back-end)',
  'Iteración',
  'Esperando aprobación del cliente',
  'Desplegado'
);

alter table public.pipeline_projects
drop constraint if exists pipeline_projects_estado_produccion_check;

alter table public.pipeline_projects
add constraint pipeline_projects_estado_produccion_check
check (
  estado_produccion in (
    'Brief',
    'Diseño',
    'Desarrollo (Front-end)',
    'Desarrollo (Back-end)',
    'Iteración',
    'Esperando aprobación del cliente',
    'Desplegado'
  )
);

create table if not exists public.pipeline_post_delivery (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  owner_user_id uuid not null,
  lead_id uuid not null references public.pipeline_leads(id) on delete restrict,
  cliente text not null,
  fecha_entrega date,
  fecha_follow_up date,
  resultado text,
  ofrecio_mantenimiento boolean not null default false,
  acepto_mantenimiento boolean not null default false,
  unique (lead_id)
);

create table if not exists public.pipeline_activity (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  owner_user_id uuid not null,
  entity_type text not null check (entity_type in ('lead', 'project', 'post_delivery')),
  entity_id uuid not null,
  action text not null,
  field_name text,
  old_value text,
  new_value text
);

create table if not exists public.pipeline_team_tasks (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  owner_user_id uuid not null,
  title text not null,
  responsible text not null check (
    responsible in (
      'Juan LeÃ³n',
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

create index if not exists idx_pipeline_leads_owner_estado on public.pipeline_leads(owner_user_id, estado);
create index if not exists idx_pipeline_leads_owner_fechas on public.pipeline_leads(owner_user_id, fechas_clave);
create index if not exists idx_pipeline_projects_owner_entrega on public.pipeline_projects(owner_user_id, fecha_entrega_estimada);
create index if not exists idx_pipeline_post_owner_follow on public.pipeline_post_delivery(owner_user_id, fecha_follow_up);
create index if not exists idx_pipeline_activity_owner_entity on public.pipeline_activity(owner_user_id, entity_type, entity_id, created_at desc);
create index if not exists idx_pipeline_team_tasks_owner_dates on public.pipeline_team_tasks(owner_user_id, responsible, start_date, end_date);

create or replace function public.pipeline_set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.pipeline_normalize_lead_values()
returns trigger
language plpgsql
as $$
begin
  new.monto_pagado := greatest(coalesce(new.monto_pagado, 0), 0);
  new.pago_inicial_recibido := new.monto_pagado > 0;

  if new.estado = 'Cerrado Ganado' then
    new.probabilidad := 100;
  elsif new.estado = 'Cerrado Perdido' then
    new.ticket_estimado := 0;
    new.ticket_final := null;
    new.probabilidad := coalesce(new.probabilidad, 0);
  end if;

  return new;
end;
$$;

drop trigger if exists trg_pipeline_leads_normalize on public.pipeline_leads;
create trigger trg_pipeline_leads_normalize
before insert or update on public.pipeline_leads
for each row
execute function public.pipeline_normalize_lead_values();

drop trigger if exists trg_pipeline_leads_updated_at on public.pipeline_leads;
create trigger trg_pipeline_leads_updated_at
before update on public.pipeline_leads
for each row
execute function public.pipeline_set_updated_at();

drop trigger if exists trg_pipeline_projects_updated_at on public.pipeline_projects;
create trigger trg_pipeline_projects_updated_at
before update on public.pipeline_projects
for each row
execute function public.pipeline_set_updated_at();

drop trigger if exists trg_pipeline_post_updated_at on public.pipeline_post_delivery;
create trigger trg_pipeline_post_updated_at
before update on public.pipeline_post_delivery
for each row
execute function public.pipeline_set_updated_at();

drop trigger if exists trg_pipeline_team_tasks_updated_at on public.pipeline_team_tasks;
create trigger trg_pipeline_team_tasks_updated_at
before update on public.pipeline_team_tasks
for each row
execute function public.pipeline_set_updated_at();

create or replace function public.pipeline_log_activity(
  p_owner_user_id uuid,
  p_entity_type text,
  p_entity_id uuid,
  p_action text,
  p_field_name text default null,
  p_old_value text default null,
  p_new_value text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.pipeline_activity (
    owner_user_id,
    entity_type,
    entity_id,
    action,
    field_name,
    old_value,
    new_value
  )
  values (
    p_owner_user_id,
    p_entity_type,
    p_entity_id,
    left(coalesce(p_action, 'evento'), 120),
    case when p_field_name is null then null else left(p_field_name, 120) end,
    case when p_old_value is null then null else left(p_old_value, 500) end,
    case when p_new_value is null then null else left(p_new_value, 500) end
  );
end;
$$;

create or replace function public.pipeline_sync_project_for_won_lead(p_lead public.pipeline_leads)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_lead.estado not in ('MVP', 'Cerrado Ganado') then
    return;
  end if;

  insert into public.pipeline_projects (
    owner_user_id,
    lead_id,
    cliente,
    pais,
    fecha_inicio
  )
  values (
    p_lead.owner_user_id,
    p_lead.id,
    p_lead.nombre_negocio,
    p_lead.pais,
    current_date
  )
  on conflict (lead_id)
  do update set
    cliente = excluded.cliente,
    pais = excluded.pais,
    fecha_inicio = coalesce(public.pipeline_projects.fecha_inicio, excluded.fecha_inicio),
    estado_produccion = case
      when public.pipeline_projects.estado_produccion in (
        'Brief',
        'Diseño',
        'Desarrollo (Front-end)',
        'Desarrollo (Back-end)',
        'Iteración',
        'Esperando aprobación del cliente',
        'Desplegado'
      )
      then public.pipeline_projects.estado_produccion
      else 'Brief'
    end,
    updated_at = now();
end;
$$;

create or replace function public.pipeline_sync_post_delivery_for_project(p_project public.pipeline_projects)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_fecha_entrega date;
  v_follow_up date;
  v_ticket_final numeric;
  v_monto_pagado numeric;
begin
  if p_project.estado_produccion <> 'Desplegado' then
    return;
  end if;

  select
    l.ticket_final,
    coalesce(l.monto_pagado, 0)
  into
    v_ticket_final,
    v_monto_pagado
  from public.pipeline_leads l
  where l.id = p_project.lead_id
    and l.owner_user_id = p_project.owner_user_id
  limit 1;

  if coalesce(v_ticket_final, 0) <= 0 then
    return;
  end if;

  if coalesce(v_monto_pagado, 0) < v_ticket_final then
    return;
  end if;

  v_fecha_entrega := coalesce(p_project.fecha_entrega_estimada, current_date);
  v_follow_up := (v_fecha_entrega + interval '7 days')::date;

  insert into public.pipeline_post_delivery (
    owner_user_id,
    lead_id,
    cliente,
    fecha_entrega,
    fecha_follow_up
  )
  values (
    p_project.owner_user_id,
    p_project.lead_id,
    p_project.cliente,
    v_fecha_entrega,
    v_follow_up
  )
  on conflict (lead_id)
  do update set
    cliente = excluded.cliente,
    fecha_entrega = coalesce(public.pipeline_post_delivery.fecha_entrega, excluded.fecha_entrega),
    fecha_follow_up = coalesce(public.pipeline_post_delivery.fecha_follow_up, excluded.fecha_follow_up),
    updated_at = now();
end;
$$;

create or replace function public.pipeline_after_lead_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    perform public.pipeline_log_activity(new.owner_user_id, 'lead', new.id, 'Lead creado', null, null, null);
  elsif old.estado is distinct from new.estado then
    perform public.pipeline_log_activity(
      new.owner_user_id,
      'lead',
      new.id,
      'Cambio de estado',
      'estado',
      old.estado,
      new.estado
    );
  end if;

  perform public.pipeline_sync_project_for_won_lead(new);
  perform public.pipeline_sync_post_delivery_for_project(p)
  from public.pipeline_projects p
  where p.lead_id = new.id
    and p.owner_user_id = new.owner_user_id;

  return new;
end;
$$;

drop trigger if exists trg_pipeline_after_lead_change on public.pipeline_leads;
create trigger trg_pipeline_after_lead_change
after insert or update of estado, ticket_final, monto_pagado on public.pipeline_leads
for each row
execute function public.pipeline_after_lead_change();

create or replace function public.pipeline_after_project_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    perform public.pipeline_log_activity(new.owner_user_id, 'project', new.id, 'Proyecto creado', null, null, null);
  elsif old.estado_produccion is distinct from new.estado_produccion then
    perform public.pipeline_log_activity(
      new.owner_user_id,
      'project',
      new.id,
      'Cambio de estado de producción',
      'estado_produccion',
      old.estado_produccion,
      new.estado_produccion
    );
  end if;

  perform public.pipeline_sync_post_delivery_for_project(new);

  return new;
end;
$$;

drop trigger if exists trg_pipeline_after_project_change on public.pipeline_projects;
create trigger trg_pipeline_after_project_change
after insert or update of estado_produccion, fecha_entrega_estimada on public.pipeline_projects
for each row
execute function public.pipeline_after_project_change();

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

alter table public.pipeline_leads enable row level security;
alter table public.pipeline_projects enable row level security;
alter table public.pipeline_post_delivery enable row level security;
alter table public.pipeline_activity enable row level security;
alter table public.pipeline_team_tasks enable row level security;

drop policy if exists pipeline_leads_select_own on public.pipeline_leads;
create policy pipeline_leads_select_own
on public.pipeline_leads
for select
using (owner_user_id = auth.uid() and public.pipeline_is_allowed_user());

drop policy if exists pipeline_leads_insert_own on public.pipeline_leads;
create policy pipeline_leads_insert_own
on public.pipeline_leads
for insert
with check (owner_user_id = auth.uid() and public.pipeline_is_allowed_user());

drop policy if exists pipeline_leads_update_own on public.pipeline_leads;
create policy pipeline_leads_update_own
on public.pipeline_leads
for update
using (owner_user_id = auth.uid() and public.pipeline_is_allowed_user())
with check (owner_user_id = auth.uid() and public.pipeline_is_allowed_user());

drop policy if exists pipeline_leads_delete_own on public.pipeline_leads;
create policy pipeline_leads_delete_own
on public.pipeline_leads
for delete
using (owner_user_id = auth.uid() and public.pipeline_is_allowed_user());

drop policy if exists pipeline_projects_select_own on public.pipeline_projects;
create policy pipeline_projects_select_own
on public.pipeline_projects
for select
using (owner_user_id = auth.uid() and public.pipeline_is_allowed_user());

drop policy if exists pipeline_projects_insert_own on public.pipeline_projects;
create policy pipeline_projects_insert_own
on public.pipeline_projects
for insert
with check (owner_user_id = auth.uid() and public.pipeline_is_allowed_user());

drop policy if exists pipeline_projects_update_own on public.pipeline_projects;
create policy pipeline_projects_update_own
on public.pipeline_projects
for update
using (owner_user_id = auth.uid() and public.pipeline_is_allowed_user())
with check (owner_user_id = auth.uid() and public.pipeline_is_allowed_user());

drop policy if exists pipeline_projects_delete_own on public.pipeline_projects;
create policy pipeline_projects_delete_own
on public.pipeline_projects
for delete
using (owner_user_id = auth.uid() and public.pipeline_is_allowed_user());

drop policy if exists pipeline_post_select_own on public.pipeline_post_delivery;
create policy pipeline_post_select_own
on public.pipeline_post_delivery
for select
using (owner_user_id = auth.uid() and public.pipeline_is_allowed_user());

drop policy if exists pipeline_post_insert_own on public.pipeline_post_delivery;
create policy pipeline_post_insert_own
on public.pipeline_post_delivery
for insert
with check (owner_user_id = auth.uid() and public.pipeline_is_allowed_user());

drop policy if exists pipeline_post_update_own on public.pipeline_post_delivery;
create policy pipeline_post_update_own
on public.pipeline_post_delivery
for update
using (owner_user_id = auth.uid() and public.pipeline_is_allowed_user())
with check (owner_user_id = auth.uid() and public.pipeline_is_allowed_user());

drop policy if exists pipeline_post_delete_own on public.pipeline_post_delivery;
create policy pipeline_post_delete_own
on public.pipeline_post_delivery
for delete
using (owner_user_id = auth.uid() and public.pipeline_is_allowed_user());

drop policy if exists pipeline_activity_select_own on public.pipeline_activity;
create policy pipeline_activity_select_own
on public.pipeline_activity
for select
using (owner_user_id = auth.uid() and public.pipeline_is_allowed_user());

drop policy if exists pipeline_activity_insert_own on public.pipeline_activity;
drop policy if exists pipeline_activity_update_own on public.pipeline_activity;
drop policy if exists pipeline_activity_delete_own on public.pipeline_activity;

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

create or replace function public.pipeline_create_lead(input_data jsonb)
returns public.pipeline_leads
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid;
  v_row public.pipeline_leads;
begin
  v_user_id := auth.uid();
  if v_user_id is null then
    raise exception 'unauthorized';
  end if;

  if not public.pipeline_is_allowed_user() then
    raise exception 'forbidden';
  end if;

  insert into public.pipeline_leads (
    owner_user_id,
    nombre_negocio,
    contacto,
    telefono,
    email,
    instagram,
    ciudad,
    pais,
    vendedor,
    fuente_lead,
    ticket_estimado,
    ticket_final,
    metodo_pago,
    pago_inicial_recibido,
    monto_pagado,
    fechas_clave,
    ultimo_contacto,
    proxima_accion,
    prioridad,
    probabilidad,
    estado,
    notes
  )
  values (
    v_user_id,
    left(trim(coalesce(input_data ->> 'nombre_negocio', '')), 140),
    nullif(left(trim(coalesce(input_data ->> 'contacto', '')), 120), ''),
    nullif(left(trim(coalesce(input_data ->> 'telefono', '')), 40), ''),
    nullif(left(trim(coalesce(input_data ->> 'email', '')), 160), ''),
    nullif(left(trim(coalesce(input_data ->> 'instagram', '')), 120), ''),
    nullif(left(trim(coalesce(input_data ->> 'ciudad', '')), 120), ''),
    nullif(left(trim(coalesce(input_data ->> 'pais', '')), 120), ''),
    nullif(left(trim(coalesce(input_data ->> 'vendedor', '')), 120), ''),
    nullif(left(trim(coalesce(input_data ->> 'fuente_lead', '')), 120), ''),
    nullif(input_data ->> 'ticket_estimado', '')::numeric,
    nullif(input_data ->> 'ticket_final', '')::numeric,
    nullif(left(trim(coalesce(input_data ->> 'metodo_pago', '')), 120), ''),
    coalesce((input_data ->> 'pago_inicial_recibido')::boolean, false),
    coalesce(nullif(input_data ->> 'monto_pagado', '')::numeric, 0),
    nullif(input_data ->> 'fechas_clave', '')::date,
    nullif(input_data ->> 'ultimo_contacto', '')::date,
    nullif(left(trim(coalesce(input_data ->> 'proxima_accion', '')), 40), ''),
    coalesce(nullif(input_data ->> 'prioridad', ''), 'Media'),
    coalesce(nullif(input_data ->> 'probabilidad', '')::int, 0),
    coalesce(nullif(input_data ->> 'estado', ''), 'Contacto'),
    left(regexp_replace(coalesce(input_data ->> 'notes', ''), '[<>]', '', 'g'), 2000)
  )
  returning * into v_row;

  return v_row;
end;
$$;

create or replace function public.pipeline_update_lead(p_lead_id uuid, input_data jsonb)
returns public.pipeline_leads
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid;
  v_row public.pipeline_leads;
begin
  v_user_id := auth.uid();
  if v_user_id is null then
    raise exception 'unauthorized';
  end if;

  if not public.pipeline_is_allowed_user() then
    raise exception 'forbidden';
  end if;

  update public.pipeline_leads
  set
    nombre_negocio = case when input_data ? 'nombre_negocio' then left(trim(coalesce(input_data ->> 'nombre_negocio', nombre_negocio)), 140) else nombre_negocio end,
    contacto = case when input_data ? 'contacto' then nullif(left(trim(coalesce(input_data ->> 'contacto', '')), 120), '') else contacto end,
    telefono = case when input_data ? 'telefono' then nullif(left(trim(coalesce(input_data ->> 'telefono', '')), 40), '') else telefono end,
    email = case when input_data ? 'email' then nullif(left(trim(coalesce(input_data ->> 'email', '')), 160), '') else email end,
    instagram = case when input_data ? 'instagram' then nullif(left(trim(coalesce(input_data ->> 'instagram', '')), 120), '') else instagram end,
    ciudad = case when input_data ? 'ciudad' then nullif(left(trim(coalesce(input_data ->> 'ciudad', '')), 120), '') else ciudad end,
    pais = case when input_data ? 'pais' then nullif(left(trim(coalesce(input_data ->> 'pais', '')), 120), '') else pais end,
    vendedor = case when input_data ? 'vendedor' then nullif(left(trim(coalesce(input_data ->> 'vendedor', '')), 120), '') else vendedor end,
    fuente_lead = case when input_data ? 'fuente_lead' then nullif(left(trim(coalesce(input_data ->> 'fuente_lead', '')), 120), '') else fuente_lead end,
    ticket_estimado = case when input_data ? 'ticket_estimado' then nullif(input_data ->> 'ticket_estimado', '')::numeric else ticket_estimado end,
    ticket_final = case when input_data ? 'ticket_final' then nullif(input_data ->> 'ticket_final', '')::numeric else ticket_final end,
    metodo_pago = case when input_data ? 'metodo_pago' then nullif(left(trim(coalesce(input_data ->> 'metodo_pago', '')), 120), '') else metodo_pago end,
    pago_inicial_recibido = case when input_data ? 'pago_inicial_recibido' then coalesce((input_data ->> 'pago_inicial_recibido')::boolean, pago_inicial_recibido) else pago_inicial_recibido end,
    monto_pagado = case when input_data ? 'monto_pagado' then coalesce(nullif(input_data ->> 'monto_pagado', '')::numeric, 0) else monto_pagado end,
    fechas_clave = case when input_data ? 'fechas_clave' then nullif(input_data ->> 'fechas_clave', '')::date else fechas_clave end,
    ultimo_contacto = case when input_data ? 'ultimo_contacto' then nullif(input_data ->> 'ultimo_contacto', '')::date else ultimo_contacto end,
    proxima_accion = case when input_data ? 'proxima_accion' then nullif(left(trim(coalesce(input_data ->> 'proxima_accion', '')), 40), '') else proxima_accion end,
    prioridad = case when input_data ? 'prioridad' then coalesce(nullif(input_data ->> 'prioridad', ''), prioridad) else prioridad end,
    probabilidad = case when input_data ? 'probabilidad' then coalesce(nullif(input_data ->> 'probabilidad', '')::int, probabilidad) else probabilidad end,
    estado = case when input_data ? 'estado' then coalesce(nullif(input_data ->> 'estado', ''), estado) else estado end,
    notes = case when input_data ? 'notes' then left(regexp_replace(coalesce(input_data ->> 'notes', ''), '[<>]', '', 'g'), 2000) else notes end,
    updated_at = now()
  where id = p_lead_id
    and owner_user_id = v_user_id
  returning * into v_row;

  if v_row.id is null then
    raise exception 'not_found';
  end if;

  return v_row;
end;
$$;

create or replace function public.pipeline_bulk_update_leads(
  p_action text,
  p_lead_ids uuid[],
  input_data jsonb default '{}'::jsonb
)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid;
  v_count integer := 0;
begin
  v_user_id := auth.uid();
  if v_user_id is null then
    raise exception 'unauthorized';
  end if;

  if not public.pipeline_is_allowed_user() then
    raise exception 'forbidden';
  end if;

  if coalesce(array_length(p_lead_ids, 1), 0) = 0 then
    return 0;
  end if;

  if p_action = 'change_state' then
    update public.pipeline_leads
    set
      estado = coalesce(nullif(input_data ->> 'estado', ''), estado),
      updated_at = now()
    where owner_user_id = v_user_id
      and id = any(p_lead_ids);

  elsif p_action = 'assign_seller' then
    update public.pipeline_leads
    set
      vendedor = nullif(left(trim(coalesce(input_data ->> 'vendedor', '')), 120), ''),
      updated_at = now()
    where owner_user_id = v_user_id
      and id = any(p_lead_ids);

  elsif p_action = 'set_next_action' then
    update public.pipeline_leads
    set
      proxima_accion = case when input_data ? 'proxima_accion' then nullif(left(trim(coalesce(input_data ->> 'proxima_accion', '')), 40), '') else proxima_accion end,
      fechas_clave = case when input_data ? 'fechas_clave' then nullif(input_data ->> 'fechas_clave', '')::date else fechas_clave end,
      updated_at = now()
    where owner_user_id = v_user_id
      and id = any(p_lead_ids);

  elsif p_action = 'mark_initial_payment' then
    update public.pipeline_leads
    set
      pago_inicial_recibido = coalesce((input_data ->> 'pago_inicial_recibido')::boolean, true),
      updated_at = now()
    where owner_user_id = v_user_id
      and id = any(p_lead_ids);

  else
    raise exception 'invalid_action';
  end if;

  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

create or replace function public.pipeline_update_project(p_project_id uuid, input_data jsonb)
returns public.pipeline_projects
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid;
  v_row public.pipeline_projects;
begin
  v_user_id := auth.uid();
  if v_user_id is null then
    raise exception 'unauthorized';
  end if;

  if not public.pipeline_is_allowed_user() then
    raise exception 'forbidden';
  end if;

  update public.pipeline_projects
  set
    cliente = case when input_data ? 'cliente' then left(trim(coalesce(input_data ->> 'cliente', cliente)), 140) else cliente end,
    pais = case when input_data ? 'pais' then nullif(left(trim(coalesce(input_data ->> 'pais', '')), 120), '') else pais end,
    desarrollador_asignado = case when input_data ? 'desarrollador_asignado' then nullif(left(trim(coalesce(input_data ->> 'desarrollador_asignado', '')), 120), '') else desarrollador_asignado end,
    fecha_inicio = case when input_data ? 'fecha_inicio' then nullif(input_data ->> 'fecha_inicio', '')::date else fecha_inicio end,
    fecha_entrega_estimada = case when input_data ? 'fecha_entrega_estimada' then nullif(input_data ->> 'fecha_entrega_estimada', '')::date else fecha_entrega_estimada end,
    lovable_url = case when input_data ? 'lovable_url' then nullif(left(trim(coalesce(input_data ->> 'lovable_url', '')), 500), '') else lovable_url end,
    github_url = case when input_data ? 'github_url' then nullif(left(trim(coalesce(input_data ->> 'github_url', '')), 500), '') else github_url end,
    estado_produccion = case when input_data ? 'estado_produccion' then coalesce(nullif(input_data ->> 'estado_produccion', ''), estado_produccion) else estado_produccion end,
    pago_final_recibido = case when input_data ? 'pago_final_recibido' then coalesce((input_data ->> 'pago_final_recibido')::boolean, pago_final_recibido) else pago_final_recibido end,
    updated_at = now()
  where id = p_project_id
    and owner_user_id = v_user_id
  returning * into v_row;

  if v_row.id is null then
    raise exception 'not_found';
  end if;

  return v_row;
end;
$$;

create or replace function public.pipeline_update_post_delivery(p_post_delivery_id uuid, input_data jsonb)
returns public.pipeline_post_delivery
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid;
  v_row public.pipeline_post_delivery;
begin
  v_user_id := auth.uid();
  if v_user_id is null then
    raise exception 'unauthorized';
  end if;

  if not public.pipeline_is_allowed_user() then
    raise exception 'forbidden';
  end if;

  update public.pipeline_post_delivery
  set
    cliente = case when input_data ? 'cliente' then left(trim(coalesce(input_data ->> 'cliente', cliente)), 140) else cliente end,
    fecha_entrega = case when input_data ? 'fecha_entrega' then nullif(input_data ->> 'fecha_entrega', '')::date else fecha_entrega end,
    fecha_follow_up = case when input_data ? 'fecha_follow_up' then nullif(input_data ->> 'fecha_follow_up', '')::date else fecha_follow_up end,
    resultado = case when input_data ? 'resultado' then left(regexp_replace(coalesce(input_data ->> 'resultado', ''), '[<>]', '', 'g'), 2000) else resultado end,
    ofrecio_mantenimiento = case when input_data ? 'ofrecio_mantenimiento' then coalesce((input_data ->> 'ofrecio_mantenimiento')::boolean, ofrecio_mantenimiento) else ofrecio_mantenimiento end,
    acepto_mantenimiento = case when input_data ? 'acepto_mantenimiento' then coalesce((input_data ->> 'acepto_mantenimiento')::boolean, acepto_mantenimiento) else acepto_mantenimiento end,
    updated_at = now()
  where id = p_post_delivery_id
    and owner_user_id = v_user_id
  returning * into v_row;

  if v_row.id is null then
    raise exception 'not_found';
  end if;

  return v_row;
end;
$$;

grant execute on function public.pipeline_create_lead(jsonb) to authenticated;
grant execute on function public.pipeline_update_lead(uuid, jsonb) to authenticated;
grant execute on function public.pipeline_bulk_update_leads(text, uuid[], jsonb) to authenticated;
grant execute on function public.pipeline_update_project(uuid, jsonb) to authenticated;
grant execute on function public.pipeline_update_post_delivery(uuid, jsonb) to authenticated;
grant execute on function public.pipeline_log_activity(uuid, text, uuid, text, text, text, text) to authenticated;
grant execute on function public.pipeline_sync_project_for_won_lead(public.pipeline_leads) to authenticated;
grant execute on function public.pipeline_sync_post_delivery_for_project(public.pipeline_projects) to authenticated;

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

create index if not exists idx_pipeline_finance_logs_owner_created
on public.pipeline_finance_logs(owner_user_id, created_at desc);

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

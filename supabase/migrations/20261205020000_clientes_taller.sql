-- Libreta de clientes de cada modista. Son personas que la modista anota
-- (no necesariamente tienen cuenta en Hemly), por eso no van en `clientes`.
-- `ref` es el id que usa la app ("client_..."), así medidas, pagos y pedidos
-- que ya apuntaban a ese id siguen enlazados.

create table if not exists public.clientes_taller (
  id uuid primary key default gen_random_uuid(),
  modista_id uuid not null default private.current_modista_id()
    references public.modistas(id) on delete cascade,
  ref text not null,
  nombre text not null,
  email text,
  telefono text,
  direccion text,
  barrio text,
  ciudad text,
  notas text,
  cliente_id uuid references public.clientes(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (modista_id, ref)
);

create index if not exists clientes_taller_modista_id_idx on public.clientes_taller (modista_id);

alter table public.clientes_taller enable row level security;
revoke all on public.clientes_taller from anon;
grant select, insert, update, delete on public.clientes_taller to authenticated;

create policy require_active_session on public.clientes_taller as restrictive for all to authenticated
  using ((select private.session_is_active()))
  with check ((select private.session_is_active()));

create policy clientes_taller_select on public.clientes_taller for select to authenticated
  using (modista_id = (select private.current_modista_id()));

create policy clientes_taller_insert on public.clientes_taller for insert to authenticated
  with check (
    modista_id = (select private.current_modista_id())
    and (cliente_id is null or private.modista_has_cliente(cliente_id))
  );

create policy clientes_taller_update on public.clientes_taller for update to authenticated
  using (modista_id = (select private.current_modista_id()))
  with check (
    modista_id = (select private.current_modista_id())
    and (cliente_id is null or private.modista_has_cliente(cliente_id))
  );

create policy clientes_taller_delete on public.clientes_taller for delete to authenticated
  using (modista_id = (select private.current_modista_id()));

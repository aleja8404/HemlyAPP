-- Medidas tomadas por la modista: todas las medidas, notas, tipo de prenda y
-- la clienta (registrada en Hemly -> cliente_id; de su libreta local -> cliente_ref).

create or replace function private.current_modista_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select m.id from public.modistas m where m.user_id = (select auth.uid());
$$;
revoke all on function private.current_modista_id() from public, anon;
grant execute on function private.current_modista_id() to authenticated;

alter table public.medidas
  alter column cliente_id drop not null,
  add column if not exists modista_id uuid references public.modistas(id) on delete cascade
    default private.current_modista_id(),
  add column if not exists tipo_prenda text,
  add column if not exists valores jsonb not null default '{}'::jsonb,
  add column if not exists notas text,
  add column if not exists cliente_ref text,
  add column if not exists cliente_nombre text,
  add column if not exists created_at timestamptz not null default now();

alter table public.medidas
  add constraint medidas_tiene_cliente check (cliente_id is not null or cliente_ref is not null);

create index if not exists medidas_modista_id_idx on public.medidas (modista_id);
create index if not exists medidas_cliente_id_idx on public.medidas (cliente_id);

drop policy if exists medida_insert on public.medidas;
create policy medida_insert on public.medidas for insert to authenticated
  with check (
    modista_id is null
    and cliente_id in (select c.id from public.clientes c where c.user_id = (select auth.uid()))
  );

drop policy if exists medida_update on public.medidas;
create policy medida_update on public.medidas for update to authenticated
  using (cliente_id in (select c.id from public.clientes c where c.user_id = (select auth.uid())))
  with check (
    modista_id is null
    and cliente_id in (select c.id from public.clientes c where c.user_id = (select auth.uid()))
  );

create policy medida_modista_select on public.medidas for select to authenticated
  using (modista_id = (select private.current_modista_id()));

create policy medida_modista_insert on public.medidas for insert to authenticated
  with check (
    modista_id = (select private.current_modista_id())
    and (cliente_id is null or private.modista_has_cliente(cliente_id))
  );

create policy medida_modista_update on public.medidas for update to authenticated
  using (modista_id = (select private.current_modista_id()))
  with check (
    modista_id = (select private.current_modista_id())
    and (cliente_id is null or private.modista_has_cliente(cliente_id))
  );

create policy medida_modista_delete on public.medidas for delete to authenticated
  using (modista_id = (select private.current_modista_id()));

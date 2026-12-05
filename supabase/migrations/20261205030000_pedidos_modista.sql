-- Pedidos/pagos registrados por la modista. La app guardaba abono, fechas,
-- prenda y progreso en columnas que no existían, y solo la clienta podía crear
-- pedidos, así que nada de la modista llegaba a Supabase.

alter table public.pedidos
  alter column modista_id set default private.current_modista_id(),
  add column if not exists cliente_ref text,
  add column if not exists cliente_nombre text,
  add column if not exists cliente_email text,
  add column if not exists cliente_telefono text,
  add column if not exists modista_nombre text,
  add column if not exists prenda text,
  add column if not exists progreso integer,
  add column if not exists monto_abono numeric,
  add column if not exists fecha_pedido timestamptz,
  add column if not exists fecha_abono timestamptz,
  add column if not exists fecha_pago_completo timestamptz,
  add column if not exists actualizaciones jsonb,
  add column if not exists updated_at timestamptz not null default now();

create index if not exists pedidos_modista_id_idx on public.pedidos (modista_id);
create index if not exists pedidos_cliente_id_idx on public.pedidos (cliente_id);

-- La modista solo enlaza un pedido a una clienta con cuenta con la que ya
-- trabaja (si no, podría leer los datos de cualquier clienta).
create policy pedido_modista_insert on public.pedidos for insert to authenticated
  with check (
    modista_id = (select private.current_modista_id())
    and (cliente_id is null or private.modista_has_cliente(cliente_id))
  );

-- La política de update anterior no tenía WITH CHECK separado: se divide por rol.
drop policy if exists pedido_update on public.pedidos;

create policy pedido_cliente_update on public.pedidos for update to authenticated
  using (cliente_id in (select c.id from public.clientes c where c.user_id = (select auth.uid())))
  with check (cliente_id in (select c.id from public.clientes c where c.user_id = (select auth.uid())));

create policy pedido_modista_update on public.pedidos for update to authenticated
  using (modista_id = (select private.current_modista_id()))
  with check (
    modista_id = (select private.current_modista_id())
    and (cliente_id is null or private.modista_has_cliente(cliente_id))
  );

create policy pedido_modista_delete on public.pedidos for delete to authenticated
  using (modista_id = (select private.current_modista_id()));

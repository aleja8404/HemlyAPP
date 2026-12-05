-- Un correo / una cuenta de Auth solo puede ser modista O cliente, nunca ambos.
create schema if not exists private;

create or replace function private.enforce_single_role()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  taken boolean;
begin
  if tg_table_name = 'modistas' then
    select exists (
      select 1 from public.clientes c
      where (new.user_id is not null and c.user_id = new.user_id)
         or (new.email is not null and lower(c.email) = lower(new.email))
    ) into taken;
  else
    select exists (
      select 1 from public.modistas m
      where (new.user_id is not null and m.user_id = new.user_id)
         or (new.email is not null and lower(m.email) = lower(new.email))
    ) into taken;
  end if;

  if taken then
    raise exception 'HEMLY_ROLE_TAKEN: este correo ya está registrado con otro rol'
      using errcode = '23505';
  end if;
  return new;
end;
$$;

revoke all on function private.enforce_single_role() from public, anon, authenticated;

drop trigger if exists enforce_single_role on public.modistas;
create trigger enforce_single_role
  before insert or update of user_id, email on public.modistas
  for each row execute function private.enforce_single_role();

drop trigger if exists enforce_single_role on public.clientes;
create trigger enforce_single_role
  before insert or update of user_id, email on public.clientes
  for each row execute function private.enforce_single_role();

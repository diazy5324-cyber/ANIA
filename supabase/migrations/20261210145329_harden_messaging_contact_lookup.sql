create schema if not exists private;
alter function public.ania_messaging_contacts(uuid) set schema private;
revoke all on function private.ania_messaging_contacts(uuid) from public, anon;
grant usage on schema private to authenticated;
grant execute on function private.ania_messaging_contacts(uuid) to authenticated;

create or replace function public.ania_messaging_contacts(p_institution_id uuid)
returns table(user_id uuid, full_name text, roles text)
language sql
stable
security invoker
set search_path = ''
as $$
  select * from private.ania_messaging_contacts(p_institution_id);
$$;
revoke all on function public.ania_messaging_contacts(uuid) from public, anon;
grant execute on function public.ania_messaging_contacts(uuid) to authenticated;

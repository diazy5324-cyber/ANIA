create table if not exists public.ania_private_messages (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null references public.ania_institutions(id) on delete cascade,
  sender_user_id uuid not null references auth.users(id) on delete cascade,
  recipient_user_id uuid not null references auth.users(id) on delete cascade,
  message_body text not null check (char_length(btrim(message_body)) between 1 and 5000),
  created_at timestamptz not null default now(),
  constraint ania_private_messages_no_self_message check (sender_user_id <> recipient_user_id)
);
create index if not exists ania_private_messages_inbox_idx
  on public.ania_private_messages(institution_id, recipient_user_id, created_at desc);
create index if not exists ania_private_messages_sent_idx
  on public.ania_private_messages(institution_id, sender_user_id, created_at desc);
alter table public.ania_private_messages enable row level security;
create policy ania_private_messages_select_participant
on public.ania_private_messages for select to authenticated
using (
  (sender_user_id = (select auth.uid()) or recipient_user_id = (select auth.uid()))
  and exists (
    select 1 from public.ania_memberships m
    where m.institution_id = ania_private_messages.institution_id
      and m.user_id = (select auth.uid())
      and m.membership_status = 'active'
  )
  and exists (
    select 1 from public.ania_memberships m
    where m.institution_id = ania_private_messages.institution_id
      and m.user_id = case
        when sender_user_id = (select auth.uid()) then recipient_user_id
        else sender_user_id
      end
      and m.membership_status = 'active'
  )
);
create policy ania_private_messages_insert_sender
on public.ania_private_messages for insert to authenticated
with check (
  sender_user_id = (select auth.uid())
  and recipient_user_id <> (select auth.uid())
  and exists (
    select 1 from public.ania_memberships m
    where m.institution_id = ania_private_messages.institution_id
      and m.user_id = (select auth.uid())
      and m.membership_status = 'active'
  )
  and exists (
    select 1 from public.ania_memberships m
    where m.institution_id = ania_private_messages.institution_id
      and m.user_id = ania_private_messages.recipient_user_id
      and m.membership_status = 'active'
  )
);
grant select, insert on public.ania_private_messages to authenticated;

create or replace function public.ania_messaging_contacts(p_institution_id uuid)
returns table(user_id uuid, full_name text, roles text)
language sql
stable
security definer
set search_path = ''
as $$
  select m.user_id,
         coalesce(nullif(btrim(p.full_name), ''), 'Integrante sin nombre') as full_name,
         coalesce(string_agg(distinct r.role_key, ', '), 'member') as roles
  from public.ania_memberships mine
  join public.ania_memberships m
    on m.institution_id = mine.institution_id
   and m.membership_status = 'active'
   and m.user_id <> (select auth.uid())
  left join public.ania_profiles p on p.user_id = m.user_id
  left join public.ania_role_assignments r on r.membership_id = m.id and r.active = true
  where mine.institution_id = p_institution_id
    and mine.user_id = (select auth.uid())
    and mine.membership_status = 'active'
  group by m.user_id, p.full_name
  order by coalesce(nullif(btrim(p.full_name), ''), 'Integrante sin nombre');
$$;
revoke all on function public.ania_messaging_contacts(uuid) from public, anon;
grant execute on function public.ania_messaging_contacts(uuid) to authenticated;

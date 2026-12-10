create or replace function public.ania_accept_invitation(
  p_token_hash text,
  p_user_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_invitation public.ania_invitations%rowtype;
  v_user_email text;
  v_email_confirmed_at timestamptz;
  v_institution_status text;
  v_membership_id uuid;
  v_now timestamptz := now();
begin
  if p_token_hash is null or p_token_hash !~ '^[0-9a-f]{64}$' or p_user_id is null then
    raise exception using errcode = '22023', message = 'Datos de aceptación inválidos.';
  end if;
  select * into v_invitation
    from public.ania_invitations
   where token_hash = p_token_hash
   for update;
  if not found then
    raise exception using errcode = 'P0002', message = 'La invitación no existe o ya no está disponible.';
  end if;
  if v_invitation.accepted_at is not null or v_invitation.revoked_at is not null or v_invitation.expires_at <= v_now then
    raise exception using errcode = '55000', message = 'La invitación expiró, fue revocada o ya fue utilizada.';
  end if;
  if v_invitation.role_key not in ('institution_admin','academic_coordinator','administrative_staff','teacher','student','guardian') then
    raise exception using errcode = '42501', message = 'El rol de esta invitación no está autorizado.';
  end if;
  select lower(u.email), u.email_confirmed_at
    into v_user_email, v_email_confirmed_at
    from auth.users u where u.id = p_user_id;
  if not found or v_email_confirmed_at is null then
    raise exception using errcode = '42501', message = 'Debes confirmar el correo antes de aceptar la invitación.';
  end if;
  if v_user_email is distinct from lower(v_invitation.email) then
    raise exception using errcode = '42501', message = 'Esta invitación fue enviada a otra dirección de correo.';
  end if;
  select i.status into v_institution_status
    from public.ania_institutions i
   where i.id = v_invitation.institution_id
   for share;
  if not found or v_institution_status <> 'active' then
    raise exception using errcode = '55000', message = 'La institución todavía no está activa o no está disponible.';
  end if;
  insert into public.ania_profiles (user_id, account_status, updated_at)
  values (p_user_id, 'active', v_now)
  on conflict (user_id) do update set account_status='active', updated_at=excluded.updated_at;
  insert into public.ania_memberships (institution_id,user_id,membership_status,joined_at)
  values (v_invitation.institution_id,p_user_id,'active',v_now)
  on conflict (institution_id,user_id) do update
    set membership_status='active',
        joined_at=coalesce(public.ania_memberships.joined_at,excluded.joined_at)
  returning id into v_membership_id;
  insert into public.ania_role_assignments (membership_id,role_key,assigned_by,active)
  values (v_membership_id,v_invitation.role_key,v_invitation.invited_by,true)
  on conflict (membership_id,role_key) do update
    set active=true, assigned_by=excluded.assigned_by;
  update public.ania_invitations set accepted_at=v_now
   where id=v_invitation.id and accepted_at is null and revoked_at is null and expires_at>v_now;
  if not found then
    raise exception using errcode = '55000', message = 'La invitación ya fue utilizada, revocada o expiró.';
  end if;
  insert into public.ania_audit_log (institution_id,actor_user_id,action,resource_type,resource_id,metadata)
  values (v_invitation.institution_id,p_user_id,'invitation.accepted','invitation',v_invitation.id::text,
          jsonb_build_object('role_key',v_invitation.role_key));
  return jsonb_build_object('ok',true,'message','Invitación aceptada. Tu acceso institucional está habilitado.');
end;
$$;
revoke all on function public.ania_accept_invitation(text,uuid) from public,anon,authenticated;
grant execute on function public.ania_accept_invitation(text,uuid) to service_role;

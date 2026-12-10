# ANIA — aprovisionamiento seguro del primer administrador

Este procedimiento se ejecuta **una sola vez** desde el SQL Editor del proyecto Supabase ANIA, con una cuenta propietaria del proyecto. Nunca se ejecuta desde el navegador ni desde una Edge Function pública.

## Requisitos previos

1. El propietario registra su propia cuenta desde el acceso de ANIA.
2. Confirma el correo recibido y luego inicia sesión al menos una vez.
3. El propietario identifica el correo exacto que usó para registrarse.
4. Verifica en Supabase Auth que la cuenta aparece con correo confirmado.
5. Ejecuta el bloque SQL de abajo reemplazando únicamente el correo de ejemplo.

La cuenta se registra primero como usuario ordinario. El formulario público no asigna roles, membresías ni permisos.

## SQL de bootstrap

```sql
begin;

do $bootstrap$
declare
  v_email text := lower('REEMPLAZAR_POR_EL_CORREO_VERIFICADO_DEL_PROPIETARIO');
  v_user_id uuid;
begin
  if v_email = '' or v_email like 'reemplazar_%' then
    raise exception 'Debe indicar el correo verificado del propietario.';
  end if;

  if exists (
    select 1 from public.ania_platform_admins where active = true
  ) then
    raise exception 'El administrador inicial ya fue aprovisionado. No se permite un segundo bootstrap.';
  end if;

  select id into v_user_id
    from auth.users
   where lower(email) = v_email
     and email_confirmed_at is not null;

  if v_user_id is null then
    raise exception 'No existe una cuenta con ese correo confirmado. Registre y confirme la cuenta primero.';
  end if;

  insert into public.ania_platform_admins(user_id, active)
  values (v_user_id, true)
  on conflict (user_id) do update set active = true;

  insert into public.ania_profiles(user_id, account_status, updated_at)
  values (v_user_id, 'active', now())
  on conflict (user_id) do update
     set account_status = 'active', updated_at = now();

  insert into public.ania_audit_log(actor_user_id, action, resource_type, resource_id, metadata)
  values (
    v_user_id,
    'platform_admin.bootstrap',
    'platform_admin',
    v_user_id::text,
    jsonb_build_object('method', 'owner_sql_editor', 'email', v_email)
  );
end
$bootstrap$;

commit;
```

## Verificación posterior

```sql
select u.email, u.email_confirmed_at, a.active, p.account_status
from public.ania_platform_admins a
join auth.users u on u.id = a.user_id
left join public.ania_profiles p on p.user_id = u.id
where a.active = true;
```

Debe aparecer únicamente el correo confirmado que el propietario autorizó. Después, cierre sesión y vuelva a ingresar en ANIA para refrescar los permisos.

## Controles

- No usar ni compartir la clave service_role.
- No insertar usuarios en auth.users manualmente.
- No habilitar privilegios mediante user_metadata.
- No repetir el bootstrap si ya existe un administrador activo.
- El administrador de plataforma crea instituciones y las activa; los administradores institucionales invitan a sus equipos.
- La invitación institucional dura siete días y solo activa la membresía cuando el destinatario autenticado confirma que el correo coincide.

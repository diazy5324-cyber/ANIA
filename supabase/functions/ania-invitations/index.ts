import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.57.0";

const cors = {
  "Access-Control-Allow-Origin": "https://ania-git-ania-foundation-yerson-morenomosquera-ania.vercel.app",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: cors });
const allowedRoles = new Set([
  "institution_admin", "academic_coordinator", "administrative_staff",
  "teacher", "student", "guardian",
]);
const hex = (bytes: Uint8Array) =>
  Array.from(bytes, (value) => value.toString(16).padStart(2, "0")).join("");
async function digest(value: string) {
  return hex(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value))));
}
function newToken() {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return hex(bytes);
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Método no permitido." }, 405);

  const url = Deno.env.get("SUPABASE_URL");
  const anon = Deno.env.get("SUPABASE_ANON_KEY");
  const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !anon || !service) return json({ error: "Configuración segura incompleta en el servidor." }, 500);

  const authHeader = req.headers.get("Authorization") || "";
  const jwt = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
  if (!jwt) return json({ error: "Se requiere una sesión autenticada." }, 401);

  const caller = createClient(url, anon, {
    auth: { persistSession: false },
    global: { headers: { Authorization: authHeader } },
  });
  const { data: userData, error: userError } = await caller.auth.getUser(jwt);
  const actor = userData.user;
  if (userError || !actor?.email || !actor.email_confirmed_at) {
    return json({ error: "La sesión o el correo no están verificados." }, 401);
  }

  const admin = createClient(url, service, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Solicitud JSON inválida." }, 400);
  }

  if (body.action === "bootstrap") {
    // One-time owner bootstrap: bound to the sole account present at provisioning.
    // Server-side allowlist + verified email + no existing active platform administrator.
    const bootstrapUserId = "cdee1f44-f7f8-4b43-afcb-ff20e268fd33";
    if (actor.id !== bootstrapUserId) {
      return json({ error: "Esta cuenta no está autorizada para la configuración inicial." }, 403);
    }
    if (!actor.email_confirmed_at) {
      return json({ error: "Confirma primero el correo de tu cuenta y vuelve a iniciar sesión." }, 403);
    }
    const { data: existing, error: existingError } = await admin.from("ania_platform_admins")
      .select("user_id").eq("active", true).limit(1);
    if (existingError) return json({ error: "No se pudo comprobar el estado de administración." }, 500);
    if ((existing || []).length) {
      const { data: own } = await admin.from("ania_platform_admins")
        .select("user_id").eq("user_id", actor.id).eq("active", true).maybeSingle();
      if (own) return json({ ok: true, message: "Esta cuenta ya tiene administración de plataforma activa." });
      return json({ error: "La administración inicial ya fue configurada." }, 409);
    }
    const { error: insertError } = await admin.from("ania_platform_admins")
      .insert({ user_id: actor.id, active: true });
    if (insertError) {
      const { data: own } = await admin.from("ania_platform_admins")
        .select("user_id").eq("user_id", actor.id).eq("active", true).maybeSingle();
      if (!own) return json({ error: "No se pudo registrar la administración inicial." }, 500);
    }
    await admin.from("ania_audit_log").insert({
      actor_user_id: actor.id,
      action: "platform.bootstrap.completed",
      resource_type: "platform_admin",
      resource_id: actor.id,
      metadata: { method: "verified_owner_allowlist" },
    });
    return json({ ok: true, message: "Administración inicial activada. Ya puedes configurar instituciones y usuarios." });
  }


  if (body.action === "invite") {
    const institutionId = String(body.institution_id || "");
    const email = String(body.email || "").trim().toLowerCase();
    const role = String(body.role_key || "");
    if (!/^[0-9a-f-]{36}$/i.test(institutionId) ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
        !allowedRoles.has(role)) {
      return json({ error: "Institución, correo o rol inválido." }, 400);
    }

    const { data: platform, error: platformError } = await admin.from("ania_platform_admins")
      .select("user_id").eq("user_id", actor.id).eq("active", true).maybeSingle();
    if (platformError) return json({ error: "No se pudo validar la administración de plataforma." }, 500);
    const { data: membership, error: membershipError } = await admin.from("ania_memberships")
      .select("id").eq("institution_id", institutionId)
      .eq("user_id", actor.id).eq("membership_status", "active").maybeSingle();
    if (membershipError) return json({ error: "No se pudo validar tu membresía institucional." }, 500);
    let canInvite = false;
    let canAssignRoles = false;
    if (membership) {
      const { data: assignments, error: assignmentsError } = await admin.from("ania_role_assignments")
        .select("role_key").eq("membership_id", membership.id).eq("active", true);
      if (assignmentsError) return json({ error: "No se pudieron validar tus roles institucionales." }, 500);
      const roleKeys = (assignments || []).map((row) => row.role_key);
      if (roleKeys.length) {
        const { data: grants, error: grantsError } = await admin.from("ania_role_permissions")
          .select("permission_key").in("role_key", roleKeys).eq("granted", true)
          .in("permission_key", ["users.invite", "users.roles.manage"]);
        if (grantsError) return json({ error: "No se pudo consultar la matriz de permisos." }, 500);
        const { data: overrides, error: overridesError } = await admin.from("ania_membership_permission_overrides")
          .select("permission_key,effect")
          .eq("membership_id", membership.id)
          .eq("scope_type", "institution").is("scope_id", null)
          .or(`expires_at.is.null,expires_at.gt.${new Date().toISOString()}`)
          .in("permission_key", ["users.invite", "users.roles.manage"]);
        if (overridesError) return json({ error: "No se pudieron consultar las delegaciones de permisos." }, 500);
        const granted = new Set((grants || []).map((row) => row.permission_key));
        for (const override of overrides || []) {
          if (override.effect === "allow") granted.add(override.permission_key);
          if (override.effect === "deny") granted.delete(override.permission_key);
        }
        canInvite = granted.has("users.invite");
        canAssignRoles = granted.has("users.roles.manage");
      }
    }
    if (!platform && (!canInvite || !canAssignRoles)) {
      return json({ error: "No tienes permisos suficientes para invitar usuarios y asignar roles en esta institución." }, 403);
    }

    const { data: institution, error: institutionError } = await admin.from("ania_institutions")
      .select("id,status").eq("id", institutionId).maybeSingle();
    if (institutionError) return json({ error: "No se pudo validar la institución." }, 500);
    if (!institution || institution.status !== "active") {
      return json({ error: "La institución debe estar activa antes de enviar invitaciones." }, 409);
    }

    const rawToken = newToken();
    const expiresAt = new Date(Date.now() + 7 * 86400000).toISOString();
    const allowedAppOrigins = new Set([
      "https://ania-git-ania-foundation-yerson-morenomosquera-ania.vercel.app",
      "https://ania-d5mno4qdz-yerson-morenomosquera-ania.vercel.app"
    ]);
    const requestOrigin = req.headers.get("origin");
    const origin = requestOrigin && allowedAppOrigins.has(requestOrigin)
      ? requestOrigin
      : "https://ania-git-ania-foundation-yerson-morenomosquera-ania.vercel.app";
    const redirect = new URL("/", origin);
    redirect.searchParams.set("invitation", rawToken);

    // Persist the hashed token first. The email cannot be delivered before its
    // corresponding server-side invitation record exists.
    const { data: invitation, error: rowError } = await admin.from("ania_invitations")
      .insert({
        institution_id: institutionId,
        email,
        role_key: role,
        token_hash: await digest(rawToken),
        invited_by: actor.id,
        expires_at: expiresAt,
      })
      .select("id").single();
    if (rowError || !invitation) {
      return json({ error: "No se pudo registrar la invitación. No se envió ningún correo." }, 500);
    }

    const { data: invited, error: inviteError } = await admin.auth.admin.inviteUserByEmail(email, {
      redirectTo: redirect.toString(),
      data: { ania_invitation: true },
    });
    if (inviteError || !invited.user) {
      await admin.from("ania_invitations")
        .update({ revoked_at: new Date().toISOString() })
        .eq("id", invitation.id)
        .is("accepted_at", null);
      return json({ error: "No se pudo enviar la invitación. Comprueba si el correo ya tiene una cuenta." }, 409);
    }

    const { error: auditError } = await admin.from("ania_audit_log").insert({
      institution_id: institutionId,
      actor_user_id: actor.id,
      action: "invitation.created",
      resource_type: "invitation",
      resource_id: invitation.id,
      metadata: { email, role_key: role, expires_at: expiresAt, invited_user_id: invited.user.id },
    });
    if (auditError) {
      // The invitation is already deliverable; revoke it rather than leaving
      // an untracked invitation that could grant access.
      await admin.from("ania_invitations")
        .update({ revoked_at: new Date().toISOString() })
        .eq("id", invitation.id)
        .is("accepted_at", null);
      return json({ error: "No se pudo completar el registro de auditoría. La invitación fue revocada." }, 500);
    }
    return json({
      ok: true,
      message: "Invitación enviada. El acceso se habilita después de aceptar el enlace y validar el correo.",
    }, 201);
  }


  if (body.action === "revoke_invitation") {
    const invitationId = String(body.invitation_id || "");
    if (!/^[0-9a-f-]{36}$/i.test(invitationId)) {
      return json({ error: "Identificador de invitación inválido." }, 400);
    }

    const { data: platform, error: platformError } = await admin.from("ania_platform_admins")
      .select("user_id").eq("user_id", actor.id).eq("active", true).maybeSingle();
    if (platformError) return json({ error: "No se pudo validar la administración de plataforma." }, 500);

    const { data: invitation, error: invitationError } = await admin.from("ania_invitations")
      .select("id,institution_id,email,role_key,accepted_at,revoked_at")
      .eq("id", invitationId).maybeSingle();
    if (invitationError) return json({ error: "No se pudo consultar la invitación." }, 500);
    if (!invitation) return json({ error: "La invitación no existe." }, 404);
    if (invitation.accepted_at) return json({ error: "La invitación ya fue aceptada; no puede revocarse como pendiente." }, 409);
    if (invitation.revoked_at) return json({ ok: true, message: "La invitación ya estaba revocada." });

    if (!platform) {
      const { data: membership, error: membershipError } = await admin.from("ania_memberships")
        .select("id").eq("institution_id", invitation.institution_id)
        .eq("user_id", actor.id).eq("membership_status", "active").maybeSingle();
      if (membershipError) return json({ error: "No se pudo validar tu membresía institucional." }, 500);
      if (!membership) return json({ error: "No tienes permisos para revocar esta invitación." }, 403);
      const { data: role, error: roleError } = await admin.from("ania_role_assignments")
        .select("id").eq("membership_id", membership.id)
        .eq("role_key", "institution_admin").eq("active", true).maybeSingle();
      if (roleError) return json({ error: "No se pudo validar tu rol institucional." }, 500);
      if (!role) return json({ error: "Solo el administrador institucional puede revocar invitaciones." }, 403);
    }

    const revokedAt = new Date().toISOString();
    const { data: revoked, error: revokeError } = await admin.from("ania_invitations")
      .update({ revoked_at: revokedAt })
      .eq("id", invitationId).is("accepted_at", null).is("revoked_at", null)
      .select("id").maybeSingle();
    if (revokeError) return json({ error: "No se pudo revocar la invitación." }, 500);
    if (!revoked) return json({ error: "La invitación cambió de estado y ya no puede revocarse." }, 409);

    const { error: auditError } = await admin.from("ania_audit_log").insert({
      institution_id: invitation.institution_id,
      actor_user_id: actor.id,
      action: "invitation.revoked",
      resource_type: "invitation",
      resource_id: invitation.id,
      metadata: { email: invitation.email, role_key: invitation.role_key },
    });
    if (auditError) return json({ error: "La invitación fue revocada, pero no se pudo registrar la auditoría." }, 500);
    return json({ ok: true, message: "Invitación revocada. El enlace ya no permitirá activar el acceso." });
  }

  if (["delegate_permission", "clear_permission_override"].includes(String(body.action || ""))) {
    const institutionId = String(body.institution_id || "");
    const membershipId = String(body.membership_id || "");
    const permissionKey = String(body.permission_key || "");
    const effect = String(body.effect || "");
    if (!/^[0-9a-f-]{36}$/i.test(institutionId) ||
        !/^[0-9a-f-]{36}$/i.test(membershipId) ||
        !/^[a-z][a-z0-9._-]{1,119}$/.test(permissionKey) ||
        (body.action === "delegate_permission" && !["allow", "deny"].includes(effect))) {
      return json({ error: "Datos de delegación inválidos." }, 400);
    }

    const { data: platform } = await admin.from("ania_platform_admins")
      .select("user_id").eq("user_id", actor.id).eq("active", true).maybeSingle();
    const isPlatform = Boolean(platform);
    const { data: actorMembership, error: actorMembershipError } = await admin.from("ania_memberships")
      .select("id").eq("institution_id", institutionId).eq("user_id", actor.id)
      .eq("membership_status", "active").maybeSingle();
    if (actorMembershipError) return json({ error: "No se pudo validar tu membresía." }, 500);

    if (!isPlatform) {
      if (!actorMembership) return json({ error: "No perteneces a esta institución." }, 403);
      const { data: actorRole } = await admin.from("ania_role_assignments")
        .select("id").eq("membership_id", actorMembership.id)
        .eq("role_key", "institution_admin").eq("active", true).maybeSingle();
      const { data: delegationGrant } = await admin.from("ania_role_permissions")
        .select("permission_key").eq("role_key", "institution_admin")
        .eq("permission_key", "permissions.delegate").eq("granted", true).maybeSingle();
      if (!actorRole || !delegationGrant) {
        return json({ error: "Solo rectoría o el administrador global pueden delegar permisos." }, 403);
      }
    }

    const { data: target, error: targetError } = await admin.from("ania_memberships")
      .select("id,user_id,membership_status").eq("id", membershipId)
      .eq("institution_id", institutionId).maybeSingle();
    if (targetError || !target || target.membership_status !== "active") {
      return json({ error: "La cuenta destino no tiene una membresía activa en esta institución." }, 404);
    }
    if (target.user_id === actor.id && !isPlatform) {
      return json({ error: "No puedes modificar tus propios permisos." }, 403);
    }

    const { data: targetRoles, error: targetRolesError } = await admin.from("ania_role_assignments")
      .select("role_key").eq("membership_id", membershipId).eq("active", true);
    if (targetRolesError) return json({ error: "No se pudieron validar los roles de la cuenta destino." }, 500);
    const roleKeys = (targetRoles || []).map((row) => row.role_key);
    const eligibleRoles = new Set(["academic_coordinator", "administrative_staff", "teacher"]);
    if (roleKeys.includes("institution_admin") || !roleKeys.some((role) => eligibleRoles.has(role))) {
      return json({ error: "La delegación individual está limitada a coordinadores, secretaría y docentes." }, 403);
    }

    const { data: permission, error: permissionError } = await admin.from("ania_permission_catalog")
      .select("permission_key,module_key,scope_requirement,sensitive")
      .eq("permission_key", permissionKey).maybeSingle();
    if (permissionError || !permission || permission.scope_requirement !== "institution" ||
        permissionKey.startsWith("platform.") ||
        ["permissions.delegate", "users.invite", "users.roles.manage", "institution.manage", "guardian.links.manage"].includes(permissionKey)) {
      return json({ error: "Este permiso está protegido o no admite delegación institucional." }, 403);
    }

    const { data: baseline, error: baselineError } = await admin.from("ania_role_permissions")
      .select("permission_key").in("role_key", roleKeys)
      .eq("permission_key", permissionKey).eq("granted", true).maybeSingle();
    if (baselineError) return json({ error: "No se pudo validar la matriz del rol." }, 500);
    if (!baseline) {
      return json({ error: "No puedes conceder permisos que no pertenecen al rol base de esta cuenta." }, 403);
    }

    if (body.action === "clear_permission_override") {
      const { error: deleteError } = await admin.from("ania_membership_permission_overrides")
        .delete().eq("membership_id", membershipId).eq("permission_key", permissionKey)
        .eq("scope_type", "institution").is("scope_id", null);
      if (deleteError) return json({ error: "No se pudo retirar la delegación." }, 500);
    } else {
      const { error: upsertError } = await admin.from("ania_membership_permission_overrides")
        .upsert({
          membership_id: membershipId,
          permission_key: permissionKey,
          effect,
          scope_type: "institution",
          scope_id: null,
          granted_by: actor.id,
          expires_at: null,
        }, { onConflict: "membership_id,permission_key,scope_type,scope_id" });
      if (upsertError) return json({ error: "No se pudo guardar la delegación." }, 500);
    }

    await admin.from("ania_audit_log").insert({
      institution_id: institutionId,
      actor_user_id: actor.id,
      action: body.action === "clear_permission_override" ? "permission.override.cleared" : "permission.override.changed",
      resource_type: "membership_permission",
      resource_id: membershipId,
      metadata: {
        permission_key: permissionKey,
        effect: body.action === "clear_permission_override" ? "inherit" : effect,
        scope_type: "institution",
        target_roles: roleKeys,
      },
    });
    return json({
      ok: true,
      message: body.action === "clear_permission_override"
        ? "Se retiró la delegación. La cuenta vuelve a heredar los permisos de su rol."
        : effect === "deny"
          ? "Permiso restringido para esta cuenta."
          : "Permiso restituido según los permisos de su rol base.",
    });
  }

  if (body.action === "accept") {
    const raw = String(body.token || "");
    if (!/^[0-9a-f]{64}$/i.test(raw)) {
      return json({ error: "Código de invitación inválido." }, 400);
    }

    // All database writes happen in one PostgreSQL transaction. The RPC locks
    // the invitation, validates email/institution/expiry, creates membership,
    // assigns the role and writes the audit event atomically.
    const { data: accepted, error: acceptError } = await admin.rpc("ania_accept_invitation", {
      p_token_hash: await digest(raw),
      p_user_id: actor.id,
    });
    if (acceptError || !accepted?.ok) {
      const message = acceptError?.message || "No fue posible aceptar la invitación.";
      const status = /no existe/i.test(message) ? 404
        : /otra dirección|confirmar el correo|no está autorizado/i.test(message) ? 403
        : /expiró|revocada|utilizada|institución todavía no está activa/i.test(message) ? 409
        : 500;
      return json({ error: message }, status);
    }
    return json(accepted);
  }

  return json({ error: "Acción no reconocida." }, 400);
});

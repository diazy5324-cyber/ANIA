import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { AccessToken } from "npm:livekit-server-sdk@2.20.1";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: cors });

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply({ error: "Método no permitido." }, 405);

  try {
    const authHeader = req.headers.get("Authorization") || "";
    const jwt = authHeader.replace(/^Bearer\s+/i, "");
    if (!jwt || jwt === authHeader) return reply({ error: "Sesión no válida." }, 401);

    const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
    const supabaseKey = Deno.env.get("SUPABASE_ANON_KEY") || "";
    const livekitUrl = Deno.env.get("LIVEKIT_URL") || "";
    const livekitKey = Deno.env.get("LIVEKIT_API_KEY") || "";
    const livekitSecret = Deno.env.get("LIVEKIT_API_SECRET") || "";
    if (!supabaseUrl || !supabaseKey) return reply({ error: "La autenticación institucional no está configurada." }, 503);
    if (!livekitUrl || !livekitKey || !livekitSecret) {
      return reply({ error: "Falta configurar el servidor LiveKit. La sala está preparada, pero el servicio de videoconferencia aún no está conectado." }, 503);
    }

    const db = createClient(supabaseUrl, supabaseKey, {
      global: { headers: { Authorization: `Bearer ${jwt}` } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: auth, error: authError } = await db.auth.getUser(jwt);
    if (authError || !auth?.user) return reply({ error: "No se pudo validar tu sesión." }, 401);
    const userId = auth.user.id;

    const body = await req.json().catch(() => ({}));
    const sessionId = String(body.session_id || "");
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(sessionId)) {
      return reply({ error: "Identificador de clase no válido." }, 400);
    }

    const { data: session, error: sessionError } = await db
      .from("ania_virtual_sessions")
      .select("id,institution_id,assignment_id,academic_group_id,academic_year_id,subject_id,session_status")
      .eq("id", sessionId)
      .maybeSingle();
    if (sessionError || !session) return reply({ error: "No tienes acceso a esta clase o no existe." }, 404);
    if (!["scheduled", "live"].includes(session.session_status)) {
      return reply({ error: "Esta clase no está disponible para conexión." }, 409);
    }

    const { data: subject } = await db.from("ania_subjects")
      .select("name").eq("id", session.subject_id).maybeSingle();
    if (!subject || !/ingl[eé]s|english/i.test(subject.name || "")) {
      return reply({ error: "Esta sala está reservada para clases de inglés." }, 403);
    }

    const { data: membership, error: membershipError } = await db.from("ania_memberships")
      .select("id").eq("institution_id", session.institution_id)
      .eq("user_id", userId).eq("membership_status", "active").maybeSingle();
    if (membershipError || !membership) return reply({ error: "No tienes una vinculación activa con esta institución." }, 403);

    const { data: roleRows } = await db.from("ania_role_assignments")
      .select("role_key").eq("membership_id", membership.id).eq("active", true);
    const roles = (roleRows || []).map((r: { role_key: string }) => r.role_key);
    const isManager = roles.some((r: string) => ["platform_admin", "institution_admin", "academic_coordinator"].includes(r));
    const isTeacher = roles.includes("teacher");
    const isStudent = roles.includes("student");

    let allowed = isManager;
    let teacher = false;
    if (!allowed && isTeacher) {
      const { data: assignment } = await db.from("ania_teacher_assignments").select("id")
        .eq("id", session.assignment_id).eq("institution_id", session.institution_id)
        .eq("teacher_membership_id", membership.id).eq("assignment_status", "active").maybeSingle();
      allowed = !!assignment;
      teacher = !!assignment;
    }
    if (!allowed && isStudent) {
      const { data: link } = await db.from("ania_student_membership_links").select("student_id")
        .eq("institution_id", session.institution_id).eq("student_membership_id", membership.id)
        .eq("link_status", "active").maybeSingle();
      if (link?.student_id) {
        const { data: enrollment } = await db.from("ania_enrollments").select("id")
          .eq("institution_id", session.institution_id).eq("student_id", link.student_id)
          .eq("academic_group_id", session.academic_group_id).eq("academic_year_id", (session as any).academic_year_id)
          .eq("enrollment_status", "active").maybeSingle();
        allowed = !!enrollment;
      }
    }
    if (!allowed) return reply({ error: "Tu cuenta no está autorizada para esta clase." }, 403);

    const roomName = `ania-${session.id}`;
    const token = new AccessToken(livekitKey, livekitSecret, {
      identity: userId,
      name: teacher || isManager ? "Docente" : "Estudiante",
      ttl: "2h",
    });
    token.addGrant({
      roomJoin: true,
      room: roomName,
      canPublish: true,
      canSubscribe: true,
      canPublishData: true,
      ...(teacher || isManager ? { roomAdmin: true } : {}),
    });
    token.roomConfig = {
      name: roomName,
      maxParticipants: 51,
      emptyTimeout: 600,
      departureTimeout: 30,
    };
    const participantToken = await token.toJwt();
    return reply({
      server_url: livekitUrl,
      participant_token: participantToken,
      room_name: roomName,
      role: teacher || isManager ? "teacher" : "student",
      capacity: 50,
    });
  } catch (error) {
    console.error("ania-livekit-token", error instanceof Error ? error.message : "unknown");
    return reply({ error: "No fue posible preparar la conexión. Intenta nuevamente." }, 500);
  }
});

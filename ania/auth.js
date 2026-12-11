/* ANIA · autenticación base.
 * No asigna roles ni institución desde el navegador. Eso requiere validación servidor/RLS.
 * El registro crea una cuenta sin permisos; los roles solo llegan por bootstrap del propietario o invitación verificada.
 */
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.0";
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./config.js";

const root = document.querySelector(".content");
if (!root) throw new Error("No se encontró el contenedor principal de ANIA.");

const panel = document.createElement("section");
panel.className = "panel";
panel.id = "ania-access";
panel.style.cssText = "padding:20px 22px;margin:22px 0;border-radius:15px";
panel.innerHTML = `
  <div class="sectionhead" style="margin:0 0 12px"><h3>ANIA · Plataforma educativa integral</h3><span id="ania-auth-state">Conexión pendiente</span></div>
  <p id="ania-auth-help" style="margin:0 0 16px;color:#68798a;font-size:13px">Accede a tu entorno o crea una cuenta para solicitar ingreso a tu institución.</p>
  <div class="ania-access-columns">
  <section class="ania-access-card" aria-labelledby="ania-login-title"><h3 id="ania-login-title">Iniciar sesión</h3>
  <form id="ania-login-form" style="display:grid;grid-template-columns:minmax(0,1fr);gap:10px;align-items:end">
    <label style="display:grid;gap:5px;font-size:12px;color:#53697b">Correo institucional
      <input id="ania-email" type="email" autocomplete="username" required placeholder="nombre@institucion.edu.co" style="padding:11px;border:1px solid #dce5ec;border-radius:9px;font:inherit">
    </label>
    <label style="display:grid;gap:5px;font-size:12px;color:#53697b">Contraseña
      <input id="ania-password" type="password" autocomplete="current-password" required placeholder="Tu contraseña" style="padding:11px;border:1px solid #dce5ec;border-radius:9px;font:inherit">
    </label>
    <label style="display:grid;gap:5px;font-size:12px;color:#53697b">Entrar como
      <select id="ania-login-role" required style="padding:11px;border:1px solid #dce5ec;border-radius:9px;font:inherit"><option value="">Selecciona tu rol</option><option value="platform_admin">Administrador general</option><option value="rector">Rector</option><option value="academic_coordinator">Coordinador académico</option><option value="administrative_staff">Secretaría</option><option value="teacher">Docente</option><option value="student">Estudiante</option></select>
    </label>
    <button id="ania-login" type="submit" style="padding:11px 16px;border:0;border-radius:9px;background:#153a5b;color:white;font-weight:700;cursor:pointer">Iniciar sesión</button>\n    <button id="ania-signup" type="button" style="padding:11px 16px;border:1px solid #cbd9e4;border-radius:9px;background:#fff;color:#245b88;font-weight:700;cursor:pointer">Crear cuenta</button>
    <button id="ania-resend-confirmation" type="button" hidden style="padding:11px 12px;border:1px solid #dce5ec;border-radius:9px;background:white;color:#245b88;cursor:pointer">Reenviar confirmación</button>
    <button id="ania-reset" type="button" style="padding:11px 12px;border:1px solid #dce5ec;border-radius:9px;background:white;color:#245b88;cursor:pointer">Recuperar contraseña</button>
    <button id="ania-bootstrap-admin" type="button" hidden style="padding:11px 12px;border:1px solid #b7d6c4;border-radius:9px;background:#f2faf5;color:#17643b;cursor:pointer">Activar administración inicial</button>
    <button id="ania-logout" type="button" hidden style="padding:11px 12px;border:1px solid #dce5ec;border-radius:9px;background:white;color:#245b88;cursor:pointer">Cerrar sesión</button>
  </form></section>
  <p id="ania-auth-message" role="status" aria-live="polite" style="grid-column:1/-1;margin:13px 0 0;font-size:12px;color:#53697b"></p>
  </div>
`;
root.insertAdjacentElement("afterbegin", panel);

const state = panel.querySelector("#ania-auth-state");
const help = panel.querySelector("#ania-auth-help");
const message = panel.querySelector("#ania-auth-message");
const form = panel.querySelector("#ania-login-form");
const email = panel.querySelector("#ania-email");
const password = panel.querySelector("#ania-password");
const loginRole = panel.querySelector("#ania-login-role");
const login = panel.querySelector("#ania-login");
const signup = panel.querySelector("#ania-signup");
const resend = panel.querySelector("#ania-resend-confirmation");
const reset = panel.querySelector("#ania-reset");
const logout = panel.querySelector("#ania-logout");
const bootstrapAdmin = panel.querySelector("#ania-bootstrap-admin");
const BOOTSTRAP_ACCOUNT_ID = "a5fc6ac5-60a6-4434-a0e4-adf804f900a8";
const registration = document.createElement("div");
registration.id="ania-role-registration";
registration.className="ania-access-card ania-registration-card";
registration.style.cssText="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px;padding:20px;border:1px solid #d8e7ee;border-radius:13px;background:#f5fafc";
registration.innerHTML=`
<div style="grid-column:1/-1"><h3 style="margin:0 0 6px;color:#173a59;font-size:19px">Crear cuenta</h3><p style="margin:4px 0 8px;color:#68798a;font-size:12px">Selecciona tu rol y ubica tu institución. El código oficial se consulta automáticamente; no necesitas conocerlo. El administrador general revisará tu solicitud antes de habilitar el perfil.</p></div>
<label style="display:grid;gap:5px;font-size:12px;color:#53697b">Correo electrónico<input id="ania-register-email" type="email" autocomplete="email" required placeholder="tu correo electrónico" style="padding:11px;border:1px solid #dce5ec;border-radius:9px;font:inherit"></label>\n<label style="display:grid;gap:5px;font-size:12px;color:#53697b">Contraseña<input id="ania-register-password" type="password" autocomplete="new-password" minlength="8" required placeholder="Mínimo 8 caracteres" style="padding:11px;border:1px solid #dce5ec;border-radius:9px;font:inherit"></label>\n<label style="display:grid;gap:5px;font-size:12px;color:#53697b">Quiero registrarme como<select id="ania-register-role" style="padding:11px;border:1px solid #dce5ec;border-radius:9px;font:inherit"><option value="">Selecciona tu rol</option><option value="rector">Rector / rectora</option><option value="academic_coordinator">Coordinador académico</option><option value="teacher">Docente</option><option value="administrative_staff">Secretaría</option><option value="student">Estudiante</option></select></label>
<label style="display:grid;gap:5px;font-size:12px;color:#53697b">Nombre completo<input id="ania-register-name" maxlength="160" autocomplete="name" placeholder="Nombres y apellidos" required style="padding:11px;border:1px solid #dce5ec;border-radius:9px;font:inherit"></label>
<label style="display:grid;gap:5px;font-size:12px;color:#53697b">Teléfono<input id="ania-register-phone" maxlength="40" autocomplete="tel" placeholder="Teléfono de contacto" style="padding:11px;border:1px solid #dce5ec;border-radius:9px;font:inherit"></label>
<label style="display:grid;gap:5px;font-size:12px;color:#53697b">Departamento<select id="ania-register-department" style="padding:11px;border:1px solid #dce5ec;border-radius:9px;font:inherit"><option value="">Cargando departamentos…</option></select></label>
<label style="display:grid;gap:5px;font-size:12px;color:#53697b">Municipio<select id="ania-register-municipality" disabled style="padding:11px;border:1px solid #dce5ec;border-radius:9px;font:inherit"><option value="">Selecciona primero un departamento</option></select></label>
<label style="display:grid;gap:5px;font-size:12px;color:#53697b">Buscar colegio<input id="ania-register-school-search" type="search" maxlength="100" placeholder="Escribe el nombre del colegio" disabled style="padding:11px;border:1px solid #dce5ec;border-radius:9px;font:inherit"></label>
<label style="display:grid;gap:5px;font-size:12px;color:#53697b">Colegio / institución educativa<select id="ania-register-school" disabled style="padding:11px;border:1px solid #dce5ec;border-radius:9px;font:inherit"><option value="">Selecciona primero un municipio</option></select></label>
<p id="ania-register-role-help" style="grid-column:1/-1;margin:0;color:#68798a;font-size:12px">Todos los perfiles institucionales deben seleccionar su departamento, municipio y colegio.</p>\n<button id="ania-signup" type="button" style="grid-column:1/-1;padding:12px 16px;border:0;border-radius:9px;background:#176b78;color:white;font-weight:700;cursor:pointer">Crear cuenta</button>`;
const accessColumns=panel.querySelector(".ania-access-columns");
const loginCard=accessColumns.querySelector(".ania-access-card");
const authMessage=accessColumns.querySelector("#ania-auth-message");
accessColumns.insertBefore(registration,loginCard);
accessColumns.appendChild(authMessage);
const registerEmail=registration.querySelector("#ania-register-email"),registerPassword=registration.querySelector("#ania-register-password"),registerRole=registration.querySelector("#ania-register-role"),registerName=registration.querySelector("#ania-register-name"),registerPhone=registration.querySelector("#ania-register-phone"),registerDepartment=registration.querySelector("#ania-register-department"),registerMunicipality=registration.querySelector("#ania-register-municipality"),registerSchoolSearch=registration.querySelector("#ania-register-school-search"),registerSchool=registration.querySelector("#ania-register-school"),registerHelp=registration.querySelector("#ania-register-role-help");
const registrationApi="https://www.datos.gov.co/resource/cfw5-qzt5.json",registrationYear="2025";
let registrationDepartments=[],registrationMunicipalities=[],registrationSchools=[];
async function registrationCatalog(params){const url=new URL(registrationApi);Object.entries(params).forEach(([key,value])=>url.searchParams.set(key,value));const response=await fetch(url.toString(),{headers:{Accept:"application/json"}});if(!response.ok)throw new Error("No fue posible consultar el catálogo de colegios ("+response.status+").");const rows=await response.json();if(!Array.isArray(rows))throw new Error("El catálogo de instituciones devolvió datos inválidos.");return rows;}
async function loadRegistrationDepartments(){registerDepartment.disabled=true;registerDepartment.innerHTML='<option value="">Cargando departamentos…</option>';const rows=await registrationCatalog({"$select":"cod_dane_departamento,departamento","$where":"a_o="+registrationYear,"$group":"cod_dane_departamento,departamento","$order":"departamento","$limit":"100"});registrationDepartments=rows.filter(row=>row.cod_dane_departamento&&row.departamento);registerDepartment.innerHTML='<option value="">Selecciona un departamento</option>'+registrationDepartments.map(row=>'<option value="'+String(row.cod_dane_departamento)+'">'+row.departamento+'</option>').join("");registerDepartment.disabled=false;}
function resetRegistrationMunicipality(){registerMunicipality.disabled=true;registerMunicipality.innerHTML='<option value="">Selecciona primero un departamento</option>';registerSchoolSearch.disabled=true;registerSchoolSearch.value="";registerSchool.disabled=true;registerSchool.innerHTML='<option value="">Selecciona primero un municipio</option>';registrationMunicipalities=[];registrationSchools=[];}
async function loadRegistrationMunicipalities(code){resetRegistrationMunicipality();registerMunicipality.innerHTML='<option value="">Cargando municipios…</option>';const rows=await registrationCatalog({"$select":"cod_dane_municipio,municipio","$where":"a_o="+registrationYear+" AND cod_dane_departamento="+Number(code),"$group":"cod_dane_municipio,municipio","$order":"municipio","$limit":"2000"});registrationMunicipalities=rows.filter(row=>row.cod_dane_municipio&&row.municipio);registerMunicipality.innerHTML='<option value="">Selecciona un municipio</option>'+registrationMunicipalities.map(row=>'<option value="'+String(row.cod_dane_municipio)+'">'+row.municipio+'</option>').join("");registerMunicipality.disabled=false;}
function renderRegistrationSchools(){const term=registerSchoolSearch.value.trim().toLocaleLowerCase("es"),filtered=registrationSchools.filter(row=>!term||String(row.nombre_establecimiento).toLocaleLowerCase("es").includes(term));registerSchool.innerHTML='<option value="">Selecciona tu colegio ('+filtered.length+')</option>'+filtered.map(row=>'<option value="'+String(row.codigo_dane)+'">'+row.nombre_establecimiento+'</option>').join("");registerSchool.disabled=filtered.length===0;if(!filtered.length)registerSchool.innerHTML='<option value="">No hay coincidencias para esa búsqueda</option>';}
async function loadRegistrationSchools(depCode,munCode){registerSchool.disabled=true;registerSchoolSearch.disabled=true;registerSchool.innerHTML='<option value="">Cargando colegios…</option>';registrationSchools=[];const rows=await registrationCatalog({"$select":"codigo_dane,nombre_establecimiento","$where":"a_o="+registrationYear+" AND cod_dane_departamento="+Number(depCode)+" AND cod_dane_municipio="+Number(munCode),"$group":"codigo_dane,nombre_establecimiento","$order":"nombre_establecimiento","$limit":"5000"});registrationSchools=rows.filter(row=>row.codigo_dane&&row.nombre_establecimiento);registerSchoolSearch.disabled=false;renderRegistrationSchools();}
registerDepartment.addEventListener("change",async()=>{try{await loadRegistrationMunicipalities(registerDepartment.value);}catch(error){say(error.message,true);resetRegistrationMunicipality();}});
registerMunicipality.addEventListener("change",async()=>{try{await loadRegistrationSchools(registerDepartment.value,registerMunicipality.value);}catch(error){say(error.message,true);registerSchool.disabled=true;registerSchoolSearch.disabled=true;}});
registerSchoolSearch.addEventListener("input",renderRegistrationSchools);
registerRole.addEventListener("change",()=>{const labels={rector:"Tu solicitud de rectoría incluye el registro de la institución y será revisada por la administración general.",academic_coordinator:"La coordinación quedará pendiente de aprobación y validación por la administración general.",teacher:"Tu vinculación docente será revisada antes de habilitar el acceso académico.",administrative_staff:"Tu perfil de secretaría requiere aprobación institucional.",student:"Tu matrícula y perfil de estudiante deberán ser verificados."};registerHelp.textContent=labels[registerRole.value]||"Todos los perfiles institucionales deben seleccionar su departamento, municipio y colegio.";});
loadRegistrationDepartments().catch(error=>{registerDepartment.innerHTML='<option value="">No se pudo cargar el catálogo</option>';registerHelp.textContent=error.message+" Recarga la página para volver a intentarlo.";say(error.message,true);});

function say(text, bad = false) {
  message.textContent = text;
  message.style.color = bad ? "#a33b35" : "#53697b";
}
function authMessage(error, action = "generic") {
  const code = String(error?.code || error?.name || "").toLowerCase();
  const raw = String(error?.message || "").toLowerCase();
  if (code.includes("email_not_confirmed") || raw.includes("email not confirmed")) return "Tu cuenta existe, pero el correo aún no está confirmado. Pulsa «Reenviar confirmación», revisa Recibidos y Spam y abre el enlace desde el mismo dispositivo.";
  if (code.includes("invalid_credentials") || raw.includes("invalid login credentials")) return "Correo o contraseña incorrectos. Si acabas de registrarte, confirma primero tu correo.";
  if (raw.includes("redirect") && (raw.includes("allow") || raw.includes("not allowed"))) return "Supabase rechazó el enlace de retorno. La URL de ANIA debe agregarse a la lista de Redirect URLs del proyecto.";
  if (code.includes("user_already_exists") || raw.includes("already registered")) return "Este correo ya tiene una cuenta. Inicia sesión o solicita recuperar la contraseña.";
  if (code.includes("weak_password") || raw.includes("password should be")) return "La contraseña no cumple los requisitos de seguridad. Usa al menos 8 caracteres.";
  if (code.includes("over_email_send_rate_limit") || raw.includes("rate limit") || raw.includes("email rate limit")) return "El servicio de correo alcanzó su límite de envío. Para habilitar registros, confirmaciones e invitaciones, el proyecto necesita un proveedor SMTP propio configurado en Supabase Auth. No desactives la confirmación del correo.";
  if (raw.includes("invalid email")) return "Escribe una dirección de correo válida.";
  return (action === "signup" ? "No se pudo crear la cuenta: " : action === "login" ? "No se pudo iniciar sesión: " : "") + (error?.message || "error de conexión con el servicio de autenticación.");
}
const AUTH_REDIRECT_URL = "https://ania-git-ania-foundation-yerson-morenomosquera-ania.vercel.app/";
let authGeneration = 0;
function setSession(session) {
  const signedIn = Boolean(session?.user);
  registration.hidden = signedIn;
  state.textContent = signedIn ? "Sesión autenticada" : "Sin sesión";
  help.textContent = signedIn
    ? "Cuenta autenticada. Los módulos se habilitan según tu autorización institucional; sin conexión se utilizan datos locales cifrados y los cambios se revalidan al sincronizar."
    : "Inicia sesión con tu cuenta institucional. Los permisos se validan en el servidor.";
  login.hidden = false;
  login.textContent = signedIn ? "Entrar a mi entorno" : "Iniciar sesión";
  signup.hidden = signedIn;
  reset.hidden = signedIn;
  resend.hidden = signedIn;
  logout.hidden = !signedIn;
  bootstrapAdmin.hidden = !signedIn || session.user.id !== BOOTSTRAP_ACCOUNT_ID;
  // La sesión persiste entre módulos: ocultar credenciales mientras esté autenticada.
  email.closest("label").hidden = signedIn;
  password.closest("label").hidden = signedIn;
  email.disabled = signedIn;
  password.disabled = signedIn;
  loginRole.disabled = false;
  const userTitle = document.querySelector(".user strong");
  const userSub = document.querySelector(".user small");
  if (userTitle) userTitle.textContent = signedIn ? (session.user.email || "Usuario autenticado") : "Comunidad ANIA";
  if (userSub) userSub.textContent = signedIn ? "Identidad confirmada · permisos institucionales bloqueados" : "Sin sesión conectada";
}
const configured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
if (!configured) {
  state.textContent = "Configuración pendiente";
  say("Para activar el acceso, configura SUPABASE_URL y SUPABASE_ANON_KEY en ania/config.js. No uses la clave service_role.", true);
  form.addEventListener("submit", e => { e.preventDefault(); say("La conexión de Supabase aún no está configurada.", true); });
  reset.addEventListener("click", () => say("Configura primero la conexión de Supabase.", true));
  logout.hidden = true;
} else {
  const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
  });
  window.ANIA_SUPABASE = supabase;
  const { data: initial, error: sessionError } = await supabase.auth.getSession();
  if (sessionError) say("No fue posible consultar la sesión. Intenta nuevamente.", true);
  async function refreshAuthorization(user, generation = ++authGeneration) {
    if (generation !== authGeneration) return;
    if (!user) {
      window.ANIA_CORE?.context.clear();
      window.ANIA_AUTH_CONTEXT = { user: null, roles: [], globalRoles: [], memberships: [], ready: true, error: null };
      window.dispatchEvent(new CustomEvent("ania:authorization", { detail: window.ANIA_AUTH_CONTEXT }));
      return;
    }
    window.ANIA_SUPABASE = supabase;
    const { data: platformAdmin, error: platformAdminError } = await supabase
      .from("ania_platform_admins")
      .select("user_id")
      .eq("user_id", user.id)
      .eq("active", true)
      .maybeSingle();
    const { data, error } = await supabase
      .from("ania_memberships")
      .select("id,institution_id,membership_status,ania_institutions(id,display_name,legal_name),ania_role_assignments(role_key,active)")
      .eq("user_id", user.id)
      .eq("membership_status", "active");
    if (generation !== authGeneration) return;
    const networkFailure = e => Boolean(e && (e.name === "TypeError" || e.status >= 500 || /failed to fetch|network|load failed|connection/i.test(String(e.message || ""))));
    if ((!navigator.onLine || networkFailure(error) || networkFailure(platformAdminError)) && (error || platformAdminError)) {
      const cached = await window.ANIA_OFFLINE?.authGet(user.id);
      if (generation !== authGeneration) return;
      if (cached) {
        window.ANIA_CORE?.context.initialize({ user, memberships: cached.memberships || [], institutions: cached.institutions || [], isPlatformAdmin: Boolean(cached.isPlatformAdmin) });
        if (cached.activeInstitutionId) { try { window.ANIA_CORE?.context.select(cached.activeInstitutionId); } catch (_) {} }
        const active = window.ANIA_CORE?.context.getSnapshot();
        window.ANIA_AUTH_CONTEXT = { user, roles: active?.activeRoles || [], globalRoles: cached.globalRoles || [], memberships: cached.memberships || [], ready: true, error: null, offline: true };
      } else {
        window.ANIA_CORE?.context.clear();
        window.ANIA_AUTH_CONTEXT = { user, roles: [], globalRoles: [], memberships: [], ready: true, error: "No existe una autorización local vigente. Conéctate a internet para validar tu acceso.", offline: true };
      }
    } else if (error) {
      window.ANIA_CORE?.context.clear();
      window.ANIA_AUTH_CONTEXT = { user, roles: [], globalRoles: [], memberships: [], ready: true, error: "No fue posible validar tus permisos institucionales." };
    } else {
      const memberships = data || [];
      const institutions = platformAdmin
        ? ((await supabase.from("ania_institutions").select("id,display_name,legal_name").order("display_name")).data || [])
        : memberships.map(m => m.ania_institutions).filter(Boolean);
      if (generation !== authGeneration) return;
      const globalRoles = [...new Set([
        ...memberships.flatMap(m => (m.ania_role_assignments || []).filter(r => r.active).map(r => r.role_key)),
        ...(platformAdmin ? ["platform_admin"] : [])
      ])];
      window.ANIA_CORE?.context.initialize({ user, memberships, institutions, isPlatformAdmin: Boolean(platformAdmin) });
      const active = window.ANIA_CORE?.context.getSnapshot();
      window.ANIA_AUTH_CONTEXT = { user, roles: active?.activeRoles || [], globalRoles, memberships, ready: true, error: null, offline: false };
      if (generation !== authGeneration) return;
      try { await window.ANIA_OFFLINE?.authPut(user.id, { memberships, institutions, isPlatformAdmin: Boolean(platformAdmin), globalRoles, activeInstitutionId: active?.activeInstitutionId || null }); } catch (cacheError) { console.warn("ANIA: no se pudo guardar el contexto offline", cacheError); }
      if (navigator.onLine && generation === authGeneration) { try { await window.ANIA_OFFLINE?.flushLessonPlans(supabase, user.id); if (generation !== authGeneration) return; await window.ANIA_OFFLINE?.flushAttendance(supabase, user.id); if (generation !== authGeneration) return; await window.ANIA_OFFLINE?.flushActivitySubmissions(supabase, user.id); } catch (syncError) { console.warn("ANIA: sincronización pendiente", syncError); } }
    }
    window.dispatchEvent(new CustomEvent("ania:authorization", { detail: window.ANIA_AUTH_CONTEXT }));
  }

  function enterSelectedRole(){
    const selected=loginRole.value;
    const context=window.ANIA_AUTH_CONTEXT||{};
    if(!selected){say("Selecciona el rol con el que deseas ingresar.",true);loginRole.focus();return false;}
    if(!context.user||!context.ready||context.error){say(context.error||"Estamos validando tu cuenta. Espera un momento e inténtalo de nuevo.",true);return false;}
    const roles=new Set([...(context.roles||[]),...(context.globalRoles||[])]);
    const allowed=selected==="platform_admin"
      ? roles.has("platform_admin")
      : selected==="rector" ? (roles.has("rector")||roles.has("institution_admin")) : roles.has(selected);
    if(!allowed){say("Tu cuenta no tiene autorizado el rol «"+loginRole.options[loginRole.selectedIndex].text+"». Selecciona uno de tus roles habilitados o solicita autorización al administrador general.",true);return false;}
    window.dispatchEvent(new CustomEvent("ania:role-selected",{detail:{role:selected}}));
    document.documentElement.classList.remove("ania-login-gate");
    say("Acceso autorizado. Bienvenido a tu entorno de ANIA.");
    return true;
  }

  async function waitForAuthorization(){
    const sessionResult=await supabase.auth.getSession();
    const userId=sessionResult.data?.session?.user?.id;
    if(!userId)return;
    const ready=()=>{const c=window.ANIA_AUTH_CONTEXT;return c?.user?.id===userId&&c.ready===true;};
    if(ready())return;
    await new Promise(resolve=>{
      const finish=()=>{window.removeEventListener("ania:authorization",check);clearTimeout(timer);resolve();};
      const check=()=>{if(ready())finish();};
      const timer=setTimeout(finish,12000);
      window.addEventListener("ania:authorization",check);
      check();
    });
  }
  let invitationInFlight = false;
  let processedInvitation = "";
  async function acceptPendingInvitation(session) {
    const token = new URLSearchParams(window.location.search).get("invitation");
    const user = session?.user;
    if (!token || !user || !navigator.onLine || invitationInFlight) return;
    const attemptKey = user.id + ":" + token;
    if (processedInvitation === attemptKey) return;
    invitationInFlight = true;
    say("Validando invitación institucional…");
    try {
      const { data, error } = await supabase.functions.invoke("ania-invitations", {
        body: { action: "accept", token }
      });
      if (error || !data?.ok) throw error || new Error(data?.error || "No fue posible aceptar la invitación.");
      processedInvitation = attemptKey;
      const cleanUrl = new URL(window.location.href);
      cleanUrl.searchParams.delete("invitation");
      window.history.replaceState({}, document.title, cleanUrl.pathname + cleanUrl.search + cleanUrl.hash);
      say(data.message || "Invitación aceptada. Tu perfil institucional ya está actualizado.");
      await refreshAuthorization(user);
    } catch (_error) {
      // Conserva el token para permitir reintentar tras ingresar con el correo correcto
      // o recuperar la conexión. El servidor valida correo, expiración y uso único.
      say("No fue posible aceptar la invitación. Comprueba que ingresaste con el correo invitado y que el enlace siga vigente; puedes volver a intentarlo sin perder el enlace.", true);
    } finally {
      invitationInFlight = false;
    }
  }
  setSession(initial?.session || null);
  const initialGeneration = ++authGeneration;
  await refreshAuthorization(initial?.session?.user || null, initialGeneration);
  await acceptPendingInvitation(initial?.session || null);
  supabase.auth.onAuthStateChange((_event, session) => {
    setSession(session);
    const generation = ++authGeneration;
    queueMicrotask(async () => {
      await refreshAuthorization(session?.user || null, generation);
      if (generation === authGeneration) await acceptPendingInvitation(session || null);
    });
  });
  window.addEventListener("online", () => {
    const user = window.ANIA_AUTH_CONTEXT?.user;
    if (user) refreshAuthorization(user);
  });

  let roleRequestSubmittedFor = "";
  window.addEventListener("ania:authorization", async event => {
    const context=event.detail||{};if(!context.user)return;
    const metadata=context.user.user_metadata||{},requestedRole=metadata.requested_role;
    const validRoles=["rector","academic_coordinator","teacher","administrative_staff","student"];
    if(validRoles.includes(requestedRole)&&roleRequestSubmittedFor!==context.user.id){
      roleRequestSubmittedFor=context.user.id;
      const common={user_id:context.user.id,applicant_name:String(metadata.full_name||context.user.email||"").slice(0,160),applicant_phone:String(metadata.phone||"").slice(0,40)||null,applicant_email:context.user.email,institution_name:String(metadata.requested_institution_name||"").slice(0,200),institution_code:String(metadata.requested_institution_code||"").slice(0,20),department_code:String(metadata.requested_department_code||"").slice(0,20),department_name:String(metadata.requested_department_name||"").slice(0,120),municipality_code:String(metadata.requested_municipality_code||"").slice(0,20),municipality_name:String(metadata.requested_municipality_name||"").slice(0,120),status:"pending"};
      const table=requestedRole==="rector"?"ania_institution_requests":"ania_role_requests",payload=requestedRole==="rector"?common:{...common,requested_role:requestedRole};
      const {data:existingRequest,error:lookupError}=await supabase.from(table).select("id").eq("user_id",context.user.id).eq("status","pending").maybeSingle();
      if(lookupError){roleRequestSubmittedFor="";say("Tu cuenta está creada, pero no se pudo verificar tu solicitud. "+lookupError.message,true);}
      else if(!existingRequest){const {error:requestError}=await supabase.from(table).insert(payload);if(requestError){roleRequestSubmittedFor="";say("Tu cuenta está creada, pero no se pudo enviar la solicitud institucional. "+requestError.message,true);}else say(requestedRole==="rector"?"Solicitud de registro institucional enviada. La administración general revisará el colegio y tu perfil de rector.":"Solicitud enviada. La administración general revisará el colegio y autorizará tu perfil antes de habilitar los módulos.");}
      else say("Ya tienes una solicitud institucional pendiente de revisión.");
    }
  if (context.error) {
      say(context.error, true);
      return;
    }
    if (context.ready && !context.roles?.length && !context.globalRoles?.includes("platform_admin")) {
      say("Tu cuenta está autenticada, pero aún no tiene una vinculación ni un rol institucional activo. Un administrador de ANIA debe invitarte y asignarte el perfil correspondiente. Por seguridad, crear una cuenta no concede permisos automáticamente.", true);
    }
  });
  const currentAuthorization = window.ANIA_AUTH_CONTEXT;
  if (currentAuthorization?.user) window.dispatchEvent(new CustomEvent("ania:authorization", { detail: currentAuthorization }));
  if (currentAuthorization?.user && currentAuthorization.ready && !currentAuthorization.error && !currentAuthorization.roles?.length && !currentAuthorization.globalRoles?.includes("platform_admin")) {
    say("Tu cuenta está autenticada, pero aún no tiene una vinculación ni un rol institucional activo. Un administrador de ANIA debe invitarte y asignarte el perfil correspondiente. Por seguridad, crear una cuenta no concede permisos automáticamente.", true);
  }

  bootstrapAdmin.addEventListener("click", async () => {
    bootstrapAdmin.disabled = true;
    say("Verificando la cuenta para activar la administración inicial…");
    try {
      const { data, error } = await supabase.functions.invoke("ania-invitations", { body: { action: "bootstrap" } });
      if (error || !data?.ok) throw error || new Error(data?.error || "No se pudo activar la administración inicial.");
      await refreshAuthorization((await supabase.auth.getUser()).data.user);
      say(data.message || "Administración inicial activada. Ya puedes configurar ANIA.");
    } catch (error) {
      say(error?.message || "No se pudo activar la administración inicial. Confirma primero tu correo e inténtalo de nuevo.", true);
    } finally { bootstrapAdmin.disabled = false; }
  });
  form.addEventListener("submit", async e => {
    e.preventDefault();
    login.disabled = true;
    try {
      const current=await supabase.auth.getSession();
      if(current.data?.session?.user){
        enterSelectedRole();
        return;
      }
      if(!loginRole.value){say("Selecciona el rol con el que deseas ingresar.",true);loginRole.focus();return;}
      say("Validando credenciales y permisos…");
      const { error } = await supabase.auth.signInWithPassword({email:email.value.trim(),password:password.value});
      if(error)throw error;
      password.value="";
      await waitForAuthorization();
      if(!enterSelectedRole())say("La cuenta inició sesión, pero el rol seleccionado aún no aparece autorizado. Verifica la vinculación o intenta nuevamente.",true);
    } catch(error) {
      say(authMessage(error,"login"),true);
      if(String(error?.code||"").includes("email_not_confirmed")||String(error?.message||"").toLowerCase().includes("email not confirmed"))resend.hidden=false;
    } finally {login.disabled=false;}
  });
  signup.addEventListener("click", async () => {
    const address = registerEmail.value.trim();
    const secret = registerPassword.value;
    const role = registerRole.value;
    const fullName = registerName.value.trim();
    const phone = registerPhone.value.trim();
    const department=registrationDepartments.find(row=>String(row.cod_dane_departamento)===registerDepartment.value);
    const municipality=registrationMunicipalities.find(row=>String(row.cod_dane_municipio)===registerMunicipality.value);
    const school=registrationSchools.find(row=>String(row.codigo_dane)===registerSchool.value);
    const institutionName=school?.nombre_establecimiento||"";
    const institutionCode=school?.codigo_dane?String(school.codigo_dane):"";
    if (!address || !secret) { say("Escribe tu correo y una contraseña para crear la cuenta.", true); (!address ? registerEmail : registerPassword).focus(); return; }
    if (secret.length < 8) { say("La contraseña debe tener al menos 8 caracteres.", true); registerPassword.focus(); return; }
    if (!role) { say("Selecciona el rol con el que deseas registrarte.", true); registerRole.focus(); return; }
    if (!fullName) { say("Escribe tu nombre completo.", true); registerName.focus(); return; }
    if(!department||!municipality||!school){say("Selecciona el departamento, el municipio y el colegio del catálogo.",true);(!department?registerDepartment:!municipality?registerMunicipality:registerSchool).focus();return;}
    signup.disabled = true;
    say("Creando cuenta y enviando verificación de correo…");
    try {
      const { data, error } = await supabase.auth.signUp({
        email: address,
        password: secret,
        options: {
          emailRedirectTo: AUTH_REDIRECT_URL,
          data: { requested_role:role,full_name:fullName,phone,requested_institution_name:institutionName,requested_institution_code:institutionCode,requested_department_code:String(department.cod_dane_departamento),requested_department_name:department.departamento,requested_municipality_code:String(municipality.cod_dane_municipio),requested_municipality_name:municipality.municipio }
        }
      });
      if (error) throw error;
      password.value = "";
      if (data.session) {
        resend.hidden = true;
        say("Cuenta creada y correo confirmado. La autorización institucional sigue pendiente; ningún rol se asigna automáticamente.");
      } else {
        resend.hidden = false;
        say("La cuenta fue registrada o ya existe pendiente de confirmación. Revisa Recibidos y Spam. El enlace debe abrir ANIA; después podrás iniciar sesión. La cuenta no recibe roles automáticamente.");
      }
    } catch (error) {
      say(authMessage(error, "signup"), true);
    } finally { signup.disabled = false; }
  });
  resend.addEventListener("click", async () => {
    const address = email.value.trim();
    if (!address) { say("Escribe el correo usado al registrarte.", true); email.focus(); return; }
    resend.disabled = true;
    say("Solicitando un nuevo correo de confirmación…");
    try {
      const { error } = await supabase.auth.resend({ type: "signup", email: address, options: { emailRedirectTo: AUTH_REDIRECT_URL } });
      if (error) throw error;
      say("Solicitud procesada. Revisa Recibidos y Spam. Si no llega en unos minutos, espera antes de volver a solicitarlo.");
    } catch (error) { say(authMessage(error, "signup"), true); }
    finally { resend.disabled = false; }
  });
  reset.addEventListener("click", async () => {
    const address = email.value.trim();
    if (!address) { say("Escribe tu correo institucional para enviarte el enlace de recuperación.", true); email.focus(); return; }
    reset.disabled = true;
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(address, {
        redirectTo: AUTH_REDIRECT_URL
      });
      if (error) throw error;
      say("Si el correo corresponde a una cuenta habilitada, recibirás instrucciones para recuperar el acceso.");
    } catch (_error) {
      say("No fue posible solicitar la recuperación. Intenta más tarde.", true);
    } finally { reset.disabled = false; }
  });
  logout.addEventListener("click", async () => {
    logout.disabled = true;
    const { error } = await supabase.auth.signOut();
    if (error) say("No fue posible cerrar la sesión. Intenta nuevamente.", true);
    else { document.documentElement.classList.add("ania-login-gate"); loginRole.value=""; say("Sesión cerrada."); }
    logout.disabled = false;
  });
}

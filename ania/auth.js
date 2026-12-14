/* ANIA · autenticación base.
 * No asigna roles ni institución desde el navegador. Eso requiere validación servidor/RLS.
 * El registro crea una cuenta sin permisos; los roles solo llegan por bootstrap del propietario o invitación verificada.
 */
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.0";
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./config.js";

const panel = document.querySelector("#ania-access");
if (!panel) throw new Error("No se encontró la pantalla estática de acceso ANIA.");
const state = panel.querySelector("#ania-auth-state");
const help = panel.querySelector("#ania-auth-help");
const message = panel.querySelector("#ania-auth-message");
const form = panel.querySelector("#ania-login-form");
const email = panel.querySelector("#ania-email");
const password = panel.querySelector("#ania-password");
const loginRole = panel.querySelector("#ania-login-role");
const login = panel.querySelector("#ania-login");
const resend = panel.querySelector("#ania-resend-confirmation");
const reset = panel.querySelector("#ania-reset");
const logout = panel.querySelector("#ania-logout");
const topbarLogout = document.querySelector("#ania-topbar-logout");
const bootstrapAdmin = panel.querySelector("#ania-bootstrap-admin");
const BOOTSTRAP_ACCOUNT_ID = "a5fc6ac5-60a6-4434-a0e4-adf804f900a8";
const registration = panel.querySelector("#ania-role-registration");
const signup = registration.querySelector("#ania-register-submit");
signup.textContent = "Crear cuenta y enviar confirmación";
const registerCodePanel=registration.querySelector("#ania-register-code-panel");
registerCodePanel.hidden=true;
registerCodePanel.style.display="none";
const registerEmailCode=registration.querySelector("#ania-register-email-code");
const registerVerifyCode=registration.querySelector("#ania-register-verify-code");
registerVerifyCode.hidden=true;
const registerResendCode=registration.querySelector("#ania-register-resend-code");
registerResendCode.hidden=true;
let pendingSignupEmail="";
registerCodePanel.hidden=true;
const registerContinue = registration.querySelector("#ania-register-continue");
const registerBack = registration.querySelector("#ania-register-back");
const registerAccountCard = registration.querySelector("#ania-register-account-card");
const registerInstitutionCard = registration.querySelector("#ania-register-institution-card");
const loginCard = panel.querySelector("#ania-login-card");
let userExplicitlyLoggedOut = false;
let accessMode = "register";
const showRegister = panel.querySelector("#ania-show-register");
const showLogin = panel.querySelector("#ania-show-login");
async function setAccessMode(mode){
  if(mode==="login" && window.ANIA_AUTH_CONTEXT?.user){
    const {error}=await supabase.auth.signOut();
    if(error){say("No se pudo cambiar de cuenta: "+error.message,true);return;}
  }
  accessMode=mode;
  setSession(null);
  say(mode==="login"?"Selecciona tu rol e ingresa con el correo y la contraseña de tu cuenta.":"Completa el registro para crear tu cuenta en ANIA.");
}
showLogin?.addEventListener("click",()=>setAccessMode("login"));
showRegister?.addEventListener("click",()=>setAccessMode("register"));
registerContinue.addEventListener("click",()=>{const address=registerEmail.value.trim(),secret=registerPassword.value,role=registerRole.value,name=registerName.value.trim();if(!address||!secret||!role||!name){say("Completa correo, contraseña, rol y nombre para continuar.",true);(!address?registerEmail:!secret?registerPassword:!role?registerRole:registerName).focus();return;}if(secret.length<8){say("La contraseña debe tener al menos 8 caracteres.",true);registerPassword.focus();return;}registerAccountCard.hidden=true;registerInstitutionCard.hidden=false;registerInstitutionCard.scrollIntoView({behavior:"smooth",block:"start"});say("Completa los datos de tu institución y continúa con el registro.");});
registerBack.addEventListener("click",()=>{registerInstitutionCard.hidden=true;registerAccountCard.hidden=false;registerAccountCard.scrollIntoView({behavior:"smooth",block:"start"});});
const accessColumns = panel.querySelector(".ania-access-columns");
const registerEmail=registration.querySelector("#ania-register-email"),registerPassword=registration.querySelector("#ania-register-password"),registerRole=registration.querySelector("#ania-register-role"),registerName=registration.querySelector("#ania-register-name"),registerPhone=registration.querySelector("#ania-register-phone"),registerDepartment=registration.querySelector("#ania-register-department"),registerMunicipality=registration.querySelector("#ania-register-municipality"),registerSchoolSearch=registration.querySelector("#ania-register-school-search"),registerSchool=registration.querySelector("#ania-register-school"),registerHelp=registration.querySelector("#ania-register-role-help");
const registrationApi="https://www.datos.gov.co/resource/cfw5-qzt5.json",registrationYear="2025";
const teacherFields=registration.querySelector("#ania-teacher-fields"),teacherGrades=registration.querySelector("#ania-register-grades"),teacherGradeSelect=registration.querySelector("#ania-register-grade-select"),teacherGradeAdd=registration.querySelector("#ania-register-grade-add"),teacherArea=registration.querySelector("#ania-register-area"),teacherClassroomsManual=registration.querySelector("#ania-register-classrooms-manual"),teacherSubjects=registration.querySelector("#ania-register-subjects"),teacherStructureHelp=registration.querySelector("#ania-teacher-structure-help");
let teacherStructure=null,teacherSelectedGrades=[];
const checkedItems=container=>[...container.querySelectorAll('input[type="checkbox"]:checked')].map(input=>({id:input.value,name:input.dataset.name,area:input.dataset.area||null}));
function renderTeacherSubjects(){const area=teacherArea.value;const subjects=(teacherStructure?.subjects||[]).filter(x=>String(x.area_name||x.area||x.areas?.nombre||"").trim()===area&&!(area==="Ciencias Naturales y Educación Ambiental"&&String(x.name||"").trim()==="Ciencias Naturales y Educación Ambiental"));teacherSubjects.innerHTML=subjects.map(x=>'<label style="display:flex;align-items:center;gap:5px;font-size:11px;color:#53697b;padding:5px 7px;border:1px solid #e1e8ef;border-radius:7px"><input type="checkbox" value="'+x.id+'" data-name="'+String(x.name).replace(/&/g,"&amp;").replace(/"/g,"&quot;")+'" data-area="'+area.replace(/&/g,"&amp;").replace(/"/g,"&quot;")+'"> '+x.name+'</label>').join("")||'<span class="ania-form-hint">No hay asignaturas activas para esta área.</span>';}function renderTeacherGrades(){teacherGrades.innerHTML=teacherSelectedGrades.map(g=>'<span style="display:inline-flex;align-items:center;gap:5px;padding:4px 7px;border-radius:7px;background:#e8f4f5;color:#126b73;font-size:11px">' + g.name + '<button type="button" data-remove-grade="' + g.id + '" aria-label="Quitar grado" style="font-weight:800">×</button><input type="checkbox" checked hidden value="' + g.id + '" data-name="' + String(g.name).replace(/&/g,"&amp;").replace(/"/g,"&quot;") + '"></span>').join("");}teacherGradeAdd.addEventListener("click",()=>{const id=teacherGradeSelect.value;const grade=(teacherStructure?.grades||[]).find(g=>String(g.id)===String(id));if(grade&&!teacherSelectedGrades.some(x=>String(x.id)===String(id))){teacherSelectedGrades.push({id:grade.id,name:grade.name});renderTeacherGrades();}teacherGradeSelect.value="";});teacherGrades.addEventListener("click",e=>{const b=e.target.closest("[data-remove-grade]");if(!b)return;teacherSelectedGrades=teacherSelectedGrades.filter(g=>String(g.id)!==b.dataset.removeGrade);renderTeacherGrades();});
teacherArea.addEventListener("change",renderTeacherSubjects);

let registrationDepartments=[],registrationMunicipalities=[],registrationSchools=[];
async function registrationCatalog(params){const url=new URL(registrationApi);Object.entries(params).forEach(([key,value])=>url.searchParams.set(key,value));const response=await fetch(url.toString(),{headers:{Accept:"application/json"}});if(!response.ok)throw new Error("No fue posible consultar el catálogo de colegios ("+response.status+").");const rows=await response.json();if(!Array.isArray(rows))throw new Error("El catálogo de instituciones devolvió datos inválidos.");return rows;}
async function loadRegistrationDepartments(){registerDepartment.disabled=true;registerDepartment.innerHTML='<option value="">Cargando departamentos…</option>';const rows=await registrationCatalog({"$select":"cod_dane_departamento,departamento","$where":"a_o="+registrationYear,"$group":"cod_dane_departamento,departamento","$order":"departamento","$limit":"100"});registrationDepartments=rows.filter(row=>row.cod_dane_departamento&&row.departamento);registerDepartment.innerHTML='<option value="">Selecciona un departamento</option>'+registrationDepartments.map(row=>'<option value="'+String(row.cod_dane_departamento)+'">'+row.departamento+'</option>').join("");registerDepartment.disabled=false;}
function resetRegistrationMunicipality(){registerMunicipality.disabled=true;registerMunicipality.innerHTML='<option value="">Selecciona primero un departamento</option>';registerSchoolSearch.disabled=true;registerSchoolSearch.value="";registerSchool.disabled=true;registerSchool.innerHTML='<option value="">Selecciona primero un municipio</option>';registrationMunicipalities=[];registrationSchools=[];}
async function loadRegistrationMunicipalities(code){resetRegistrationMunicipality();registerMunicipality.innerHTML='<option value="">Cargando municipios…</option>';const rows=await registrationCatalog({"$select":"cod_dane_municipio,municipio","$where":"a_o="+registrationYear+" AND cod_dane_departamento="+Number(code),"$group":"cod_dane_municipio,municipio","$order":"municipio","$limit":"2000"});registrationMunicipalities=rows.filter(row=>row.cod_dane_municipio&&row.municipio);registerMunicipality.innerHTML='<option value="">Selecciona un municipio</option>'+registrationMunicipalities.map(row=>'<option value="'+String(row.cod_dane_municipio)+'">'+row.municipio+'</option>').join("");registerMunicipality.disabled=false;}
function renderRegistrationSchools(){const term=registerSchoolSearch.value.trim().toLocaleLowerCase("es"),filtered=registrationSchools.filter(row=>!term||String(row.nombre_establecimiento).toLocaleLowerCase("es").includes(term));registerSchool.innerHTML='<option value="">Selecciona tu colegio ('+filtered.length+')</option>'+filtered.map(row=>'<option value="'+String(row.codigo_dane)+'">'+row.nombre_establecimiento+'</option>').join("");registerSchool.disabled=filtered.length===0;if(!filtered.length)registerSchool.innerHTML='<option value="">No hay coincidencias para esa búsqueda</option>';}
async function loadRegistrationSchools(depCode,munCode){registerSchool.disabled=true;registerSchoolSearch.disabled=true;registerSchool.innerHTML='<option value="">Cargando colegios…</option>';registrationSchools=[];const rows=await registrationCatalog({"$select":"codigo_dane,nombre_establecimiento","$where":"a_o="+registrationYear+" AND cod_dane_departamento="+Number(depCode)+" AND cod_dane_municipio="+Number(munCode),"$group":"codigo_dane,nombre_establecimiento","$order":"nombre_establecimiento","$limit":"5000"});const official=rows.filter(row=>row.codigo_dane&&row.nombre_establecimiento);let internal=[];if(window.ANIA_SUPABASE){const result=await window.ANIA_SUPABASE.rpc("ania_registration_institutions");if(result.error)throw result.error;internal=(result.data||[]).filter(item=>item.id&&item.display_name).map(item=>({codigo_dane:String(item.institution_code||item.id),nombre_establecimiento:item.display_name,_aniaInstitution:true}));}const internalNames=new Set(internal.map(item=>String(item.nombre_establecimiento).trim().toLocaleLowerCase("es")));registrationSchools=[...internal,...official.filter(row=>!internalNames.has(String(row.nombre_establecimiento).trim().toLocaleLowerCase("es")))];registerSchoolSearch.disabled=false;renderRegistrationSchools();}
registerDepartment.addEventListener("change",async()=>{try{await loadRegistrationMunicipalities(registerDepartment.value);}catch(error){say(error.message,true);resetRegistrationMunicipality();}});
registerMunicipality.addEventListener("change",async()=>{try{await loadRegistrationSchools(registerDepartment.value,registerMunicipality.value);}catch(error){say(error.message,true);registerSchool.disabled=true;registerSchoolSearch.disabled=true;}});
registerSchoolSearch.addEventListener("input",renderRegistrationSchools);
registerRole.addEventListener("change",()=>{teacherFields.hidden=registerRole.value!=="teacher";const labels={rector:"Tu solicitud de rectoría incluye el registro de la institución y será revisada por la administración general.",academic_coordinator:"La coordinación quedará pendiente de aprobación y validación por la administración general.",teacher:"Tu vinculación docente será revisada antes de habilitar el acceso académico.",administrative_staff:"Tu perfil de secretaría requiere aprobación institucional.",student:"Tu matrícula y perfil de estudiante deberán ser verificados."};registerHelp.textContent=labels[registerRole.value]||"Todos los perfiles institucionales deben seleccionar su departamento, municipio y colegio.";});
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
  // Si se cierra sesión, la pantalla de acceso vuelve a estar disponible.
  if (!signedIn) {
    // Mantener el acceso como única pantalla cuando no hay una sesión activa.
    document.documentElement.classList.add("ania-login-gate");
    panel.hidden = false;
    panel.style.removeProperty("display");
  }
  // Mostrar ambos accesos cuando no hay sesión: Crear cuenta arriba e Iniciar sesión debajo.
  // El selector de rol y el formulario de ingreso no deben quedar ocultos tras una visita inicial.
  // La pantalla pública conserva las dos rutas incluso si Supabase restaura una sesión previa.
  // Sin sesión se muestra el registro o el inicio de sesión según la vista elegida.
  // Con sesión autenticada se oculta el registro y se muestra únicamente el acceso al entorno.
  registration.hidden = signedIn ? true : accessMode !== "register";
  loginCard.hidden = signedIn ? false : accessMode !== "login";
  if(!signedIn && accessMode === "register"){registerAccountCard.hidden=false;registerInstitutionCard.hidden=true;}
  state.textContent = signedIn ? "Sesión autenticada · puedes cambiar de cuenta" : "Sin sesión";
  help.textContent = signedIn
    ? "Hay una sesión anterior activa. Si deseas ingresar con otra cuenta, pulsa «¿Ya tengo cuenta? Ingresar»."
    : accessMode === "login"
      ? "Selecciona tu rol e ingresa con el correo y la contraseña con que te registraste."
      : "Crea tu cuenta o selecciona «¿Ya tengo cuenta? Ingresar» si ya estás registrado.";
  login.hidden = false;
  login.textContent = signedIn ? "Entrar a mi entorno" : "Iniciar sesión";
  signup.hidden = signedIn;
  reset.hidden = signedIn;
  resend.hidden = signedIn;
  logout.hidden = !signedIn;
  if (topbarLogout) topbarLogout.hidden = !signedIn;
  bootstrapAdmin.hidden = !signedIn || session.user.id !== BOOTSTRAP_ACCOUNT_ID;
  email.closest("label").hidden = false;
  password.closest("label").hidden = false;
  email.disabled = false;
  password.disabled = false;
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
  async function loadTeacherRegistrationStructure(){
    teacherStructure=null;teacherSelectedGrades=[];teacherGrades.innerHTML="";teacherGradeSelect.innerHTML='<option value="">Cargando grados…</option>';teacherGradeSelect.disabled=true;teacherGradeAdd.disabled=true;teacherArea.innerHTML='<option value="">Cargando áreas…</option>';teacherSubjects.innerHTML="";teacherClassroomsManual.value="";
    teacherStructureHelp.textContent="Cargando los grados y asignaturas del colegio…";
    const school=registrationSchools.find(row=>String(row.codigo_dane)===registerSchool.value);
    if(!school){teacherStructureHelp.textContent="Selecciona primero un colegio.";return;}
    const {data,error}=await supabase.rpc("ania_registration_structure",{p_institution_name:school.nombre_establecimiento,p_institution_code:String(school.codigo_dane)});
    if(error)throw error;
    if(!data?.institution_id)throw new Error("El colegio seleccionado todavía no está registrado y activo en ANIA. Primero debe registrarse en ANIA.");
    teacherStructure=data;
    teacherGradeSelect.innerHTML='<option value="">Selecciona un grado</option>'+(data.grades||[]).map(g=>'<option value="'+g.id+'">'+g.name+'</option>').join("");teacherGradeSelect.disabled=!(data.grades||[]).length;teacherGradeAdd.disabled=!(data.grades||[]).length;
    const areaName=x=>String(x?.area_name||x?.area||x?.areas?.nombre||"").trim();const menAreaOrder=["Ciencias Naturales y Educación Ambiental","Ciencias Sociales, Historia, Geografía, Constitución Política y Democracia","Educación Artística","Educación Ética y en Valores Humanos","Educación Física, Recreación y Deportes","Educación Religiosa","Humanidades, Lengua Castellana e Idiomas Extranjeros","Matemáticas","Tecnología e Informática"];const availableAreas=new Set((data.subjects||[]).map(areaName).filter(Boolean));const areas=menAreaOrder.filter(area=>availableAreas.has(area));
    teacherArea.innerHTML='<option value="">Selecciona el área</option>'+areas.map(x=>'<option value="'+x.replace(/&/g,"&amp;").replace(/"/g,"&quot;")+'">'+x+'</option>').join("");
    teacherArea.disabled=!areas.length;teacherStructureHelp.textContent="Selecciona tus grados, el área y una o varias asignaturas. Las opciones siguen la estructura académica registrada para tu colegio. Escribe tu salón.";
  }
  registerSchool.addEventListener("change",async()=>{
    if(registerRole.value!=="teacher")return;
    try{await loadTeacherRegistrationStructure();}catch(error){teacherStructure=null;teacherStructureHelp.textContent=error.message||"No se pudo cargar la estructura académica.";say(teacherStructureHelp.textContent,true);}
  });
  registerRole.addEventListener("change",async()=>{if(registerRole.value==="teacher"&&registerSchool.value){try{await loadTeacherRegistrationStructure();}catch(error){teacherStructure=null;teacherStructureHelp.textContent=error.message||"No se pudo cargar la estructura académica.";say(teacherStructureHelp.textContent,true);}}});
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
    } else if (platformAdminError) {
      window.ANIA_CORE?.context.clear();
      window.ANIA_AUTH_CONTEXT = { user, roles: [], globalRoles: [], memberships: [], ready: true, error: "No fue posible comprobar tu autorización de Administrador general: " + (platformAdminError.message || "error de consulta") };
    } else if (error && !platformAdmin) {
      window.ANIA_CORE?.context.clear();
      window.ANIA_AUTH_CONTEXT = { user, roles: [], globalRoles: [], memberships: [], ready: true, error: "No fue posible validar tus permisos institucionales: " + (error.message || "error de consulta") };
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
    // El acceso es una pantalla independiente: nunca debe quedar encima o debajo del entorno.
    panel.hidden = true;
    panel.style.display = "none";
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
  // Si Supabase restaura una sesión de Administrador general, completar también
  // la entrada al entorno; una sesión autenticada por sí sola no retira la pantalla de acceso.
  const restoredContext = window.ANIA_AUTH_CONTEXT || {};
  if (initial?.session?.user && restoredContext.user?.id === initial.session.user.id &&
      restoredContext.ready === true && !restoredContext.error &&
      [...(restoredContext.roles || []), ...(restoredContext.globalRoles || [])].includes("platform_admin")) {
    loginRole.value = "platform_admin";
    enterSelectedRole();
  }
  supabase.auth.onAuthStateChange((_event, session) => {
    setSession(session);
    const generation = ++authGeneration;
    queueMicrotask(async () => {
      await refreshAuthorization(session?.user || null, generation);
      if (generation === authGeneration) {
        await acceptPendingInvitation(session || null);
        // Supabase también emite INITIAL_SESSION después de getSession().
        // Esa segunda notificación puede invalidar la primera validación; por eso
        // la entrada al entorno se completa aquí, después de la validación vigente.
        const ctx = window.ANIA_AUTH_CONTEXT || {};
        const authorizedRoles = new Set([...(ctx.roles || []), ...(ctx.globalRoles || [])]);
        if (session?.user && ctx.user?.id === session.user.id && ctx.ready === true && !ctx.error) {
          const preferredRole = session.user.id === BOOTSTRAP_ACCOUNT_ID && authorizedRoles.has("platform_admin")
            ? "platform_admin"
            : loginRole.value;
          if (preferredRole && authorizedRoles.has(preferredRole)) {
            loginRole.value = preferredRole;
            enterSelectedRole();
          }
        }
      }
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
    if(requestedRole==="rector"&&roleRequestSubmittedFor!==context.user.id){
      roleRequestSubmittedFor=context.user.id;
      const request={user_id:context.user.id,applicant_name:String(metadata.full_name||context.user.email||"").slice(0,160),applicant_phone:String(metadata.phone||"").slice(0,40)||null,applicant_email:context.user.email,institution_name:String(metadata.requested_institution_name||"").slice(0,200),institution_code:String(metadata.requested_institution_code||"").slice(0,20),department_code:String(metadata.requested_department_code||"").slice(0,20),department_name:String(metadata.requested_department_name||"").slice(0,120),municipality_code:String(metadata.requested_municipality_code||"").slice(0,20),municipality_name:String(metadata.requested_municipality_name||"").slice(0,120),status:"pending"};
      const {data:existingRequest,error:lookupError}=await supabase.from("ania_institution_requests").select("id").eq("user_id",context.user.id).eq("status","pending").maybeSingle();
      if(lookupError){roleRequestSubmittedFor="";say("Tu cuenta está creada, pero no se pudo verificar tu solicitud institucional. "+lookupError.message,true);}
      else if(!existingRequest){const {error:requestError}=await supabase.from("ania_institution_requests").insert(request);if(requestError){roleRequestSubmittedFor="";say("Tu cuenta está creada, pero no se pudo enviar la solicitud institucional. "+requestError.message,true);}else say("Solicitud de rectoría enviada para revisión de administración general.");}
      else say("Ya tienes una solicitud de rectoría pendiente.");
    }else if(["teacher","academic_coordinator","administrative_staff","student"].includes(requestedRole)&&roleRequestSubmittedFor!==context.user.id){
      const request={
        user_id:context.user.id,
        requested_role:requestedRole,
        applicant_name:String(metadata.full_name||context.user.email||"").slice(0,160),
        applicant_phone:String(metadata.phone||"").slice(0,40)||null,
        applicant_email:context.user.email,
        institution_name:String(metadata.requested_institution_name||"").slice(0,200),
        institution_code:String(metadata.requested_institution_code||"").slice(0,20)||null,
        status:"pending",
        institution_id:null,
        teacher_details:requestedRole==="teacher"&&metadata.teacher_details&&typeof metadata.teacher_details==="object"?metadata.teacher_details:null
      };
      if(!request.institution_name){
        say("Tu cuenta está creada, pero falta asociar la institución en la solicitud. Contacta a la institución para completar la vinculación.",true);
      }else{
        const {data:existingRequest,error:lookupError}=await supabase.from("ania_role_requests").select("id").eq("user_id",context.user.id).eq("requested_role",requestedRole).eq("status","pending").maybeSingle();
        if(lookupError){
          say("Tu cuenta está creada, pero no se pudo verificar la solicitud institucional. "+lookupError.message,true);
        }else if(existingRequest){
          roleRequestSubmittedFor=context.user.id;
          say("Ya tienes una solicitud institucional pendiente de aprobación.");
        }else{
          const {error:requestError}=await supabase.from("ania_role_requests").insert(request);
          if(requestError){
            say("Tu cuenta está creada, pero no se pudo guardar la solicitud institucional. "+requestError.message,true);
          }else{
            roleRequestSubmittedFor=context.user.id;
            say("Tu solicitud institucional quedó registrada y está pendiente de aprobación. No se activan permisos automáticamente.");
          }
        }
      }
    }
    if (context.error) {
      say(context.error, true);
      return;
    }
    if (context.ready && !context.roles?.length && !context.globalRoles?.includes("platform_admin")) {
      say("Tu cuenta está autenticada, pero aún no tiene una vinculación ni un rol institucional activo. Tu solicitud debe ser aprobada antes de acceder a los módulos.", true);
    }
  });;
  const currentAuthorization = window.ANIA_AUTH_CONTEXT;
  if (currentAuthorization?.user) window.dispatchEvent(new CustomEvent("ania:authorization", { detail: currentAuthorization }));
  if (currentAuthorization?.user && currentAuthorization.ready && !currentAuthorization.error && !currentAuthorization.roles?.length && !currentAuthorization.globalRoles?.includes("platform_admin")) {
    say("Tu cuenta está autenticada, pero aún no tiene una vinculación ni un rol institucional activo. Tu solicitud institucional está pendiente de aprobación por la administración general o por rectoría, según el rol y los permisos de tu institución. No necesitas una invitación para solicitar la vinculación docente.", true);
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
    let teacherDetails=null;
    if(role==="teacher"){
      if(!teacherStructure||teacherStructure.institution_id==null){say("Selecciona un colegio activo en ANIA para cargar su estructura académica.",true);registerSchool.focus();return;}
      const grades=checkedItems(teacherGrades),subjects=checkedItems(teacherSubjects),classrooms=teacherClassroomsManual.value.split(",").map(x=>x.trim()).filter(Boolean);
      const missingTeacherField=!grades.length?teacherGradeSelect:!teacherArea.value?teacherArea:!subjects.length?teacherSubjects:!classrooms.length?teacherClassroomsManual:null;
      if(missingTeacherField){
        const missingMessage=!grades.length?"Agrega al menos un grado en el que dictas clase.":!teacherArea.value?"Selecciona el área académica.":!subjects.length?"Marca al menos una asignatura del área seleccionada.":"Escribe el salón o los salones donde dictas clase.";
        say(missingMessage,true);
        missingTeacherField.scrollIntoView({behavior:"smooth",block:"center"});
        if(missingTeacherField===teacherSubjects){teacherSubjects.querySelector('input[type="checkbox"]')?.focus();}
        else missingTeacherField.focus();
        return;
      }
      teacherDetails={grade_ids:grades.map(x=>x.id),grades:grades.map(x=>x.name),group_ids:[],groups:[],classroom_ids:[],classrooms,subject_ids:subjects.map(x=>x.id),subjects:subjects.map(x=>({id:x.id,name:x.name,area:x.area}))};
    }
    signup.disabled = true;
    say("Creando tu cuenta y preparando el correo de confirmación…");
    try {
      const { data, error } = await supabase.auth.signUp({
        email: address,
        password: secret,
        options: {
          emailRedirectTo: AUTH_REDIRECT_URL,
          data: { requested_role:role,full_name:fullName,phone,requested_institution_name:institutionName,requested_institution_code:institutionCode,requested_department_code:String(department.cod_dane_departamento),requested_department_name:department.departamento,requested_municipality_code:String(municipality.cod_dane_municipio),requested_municipality_name:municipality.municipio,requested_institution_id:teacherStructure?.institution_id||null,teacher_details:teacherDetails }
        }
      });
      if (error) throw error;
      registerPassword.value = "";
      const existingUnconfirmedAccount = !data.session && data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0;
      if (existingUnconfirmedAccount) {
        const { error: resendError } = await supabase.auth.resend({ type: "signup", email: address, options: { emailRedirectTo: AUTH_REDIRECT_URL } });
        if (resendError) throw resendError;
        pendingSignupEmail = address;
        registerCodePanel.hidden = true;
        resend.hidden = true;
        say("Esta cuenta ya estaba registrada y aún no aparece confirmada. Solicitamos un nuevo correo de confirmación para " + address + ". Revisa Recibidos, Spam y Correo no deseado; abre el enlace más reciente.");
        return;
      }
      if (data.session) {
        registerCodePanel.hidden = true;
        resend.hidden = true;
        say("Tu cuenta ya está confirmada. La solicitud de vinculación queda sujeta a revisión y autorización institucional.");
      } else {
        pendingSignupEmail = address;
        registerCodePanel.hidden = true;
        resend.hidden = true;
        say("Tu cuenta fue creada. Te enviamos un correo de confirmación a " + address + ". Abre ese correo y pulsa «Confirmar correo electrónico» para activar tu cuenta. Revisa también Spam o Correo no deseado. Después podrás iniciar sesión en ANIA; la autorización institucional se realizará por separado.");
      }
    } catch (error) {
      say(authMessage(error, "signup"), true);
    } finally { signup.disabled = false; }
  });
  registerVerifyCode.addEventListener("click",async()=>{
    const token=registerEmailCode.value.trim();
    const address=pendingSignupEmail||registerEmail.value.trim();
    if(!address){say("No encuentro el correo del registro. Vuelve a iniciar el proceso.",true);return;}
    if(!/^\d{6}$/.test(token)){say("Escribe el código de 6 dígitos que recibiste en tu correo.",true);registerEmailCode.focus();return;}
    registerVerifyCode.disabled=true;
    say("Verificando tu código de registro…");
    try{
      const {data,error}=await supabase.auth.verifyOtp({email:address,token,type:"signup"});
      if(error)throw error;
      if(!data.session)throw new Error("El código fue aceptado, pero no se pudo iniciar la sesión. Intenta iniciar sesión.");
      registerCodePanel.hidden=true;
      registerPassword.value="";
      say("¡Correo verificado correctamente! Tu solicitud quedó registrada. Ahora será revisada por la institución antes de habilitar tu acceso.");
    }catch(error){say(authMessage(error,"signup"),true);}
    finally{registerVerifyCode.disabled=false;}
  });
  registerResendCode.addEventListener("click",async()=>{
    const address=pendingSignupEmail||registerEmail.value.trim();
    if(!address){say("Escribe el correo utilizado en el registro.",true);return;}
    registerResendCode.disabled=true;say("Solicitando un nuevo código…");
    try{
      const {error}=await supabase.auth.resend({type:"signup",email:address});
      if(error)throw error;
      say("Solicitamos nuevamente el correo de confirmación para " + address + ". Abre el enlace que recibirás para confirmar tu cuenta y revisa también Spam o Correo no deseado.");
    }catch(error){say(authMessage(error,"signup"),true);}
    finally{registerResendCode.disabled=false;}
  });
  resend.addEventListener("click", async () => {
    const address = registerEmail.value.trim() || email.value.trim();
    if (!address) { say("Escribe el correo usado al registrarte.", true); registerEmail.focus(); return; }
    resend.disabled = true;
    say("Solicitando un nuevo correo de confirmación…");
    try {
      const { error } = await supabase.auth.resend({ type: "signup", email: address, options: { emailRedirectTo: AUTH_REDIRECT_URL } });
      if (error) throw error;
      say("Correo de confirmación solicitado para " + address + ". Abre el enlace que recibirás para confirmar tu cuenta. Revisa también Spam o Correo no deseado.");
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
  async function closeAniaSession() {
    userExplicitlyLoggedOut = true;
    logout.disabled = true;
    if (topbarLogout) topbarLogout.disabled = true;
    try {
      const { error } = await supabase.auth.signOut();
      if (error) say("No fue posible cerrar la sesión. Intenta nuevamente.", true);
      else {
        document.documentElement.classList.add("ania-login-gate");
        loginRole.value = "";
        accessMode = "login";
        setSession(null);
        say("Sesión cerrada correctamente.");
      }
    } catch (error) {
      say("No fue posible cerrar la sesión. "+(error?.message||"Intenta nuevamente."), true);
    } finally {
      logout.disabled = false;
      if (topbarLogout) topbarLogout.disabled = false;
    }
  }
  logout.addEventListener("click", closeAniaSession);
  topbarLogout?.addEventListener("click", closeAniaSession);
}
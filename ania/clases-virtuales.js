/* ANIA · sesiones y clases virtuales con autorización institucional RLS. */
(() => {
 "use strict";
 const host=document.getElementById("ania-workspace");if(!host)return;
 const state={institutionId:null,sessions:[],assignments:[],groups:[],subjects:[],busy:false};
 const db=()=>window.ANIA_SUPABASE,auth=()=>window.ANIA_AUTH_CONTEXT,snap=()=>window.ANIA_CORE?.context.getSnapshot();
 const roles=()=>auth()?.roles||[],manager=()=>roles().some(r=>["platform_admin","institution_admin","academic_coordinator"].includes(r));
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const statusLabel={scheduled:"Programada",live:"En curso",completed:"Finalizada",cancelled:"Cancelada"};
 const note=(s,bad=false)=>{const n=host.querySelector("#ania-virtual-message");if(n)n.innerHTML='<p role="status" style="font-size:12px;color:'+(bad?"#a33b35":"#24745b")+'">'+esc(s)+'</p>';};
 async function load(){
  const c=auth(),x=snap();if(!db()||!c?.user||!x?.activeInstitutionId)throw new Error("Inicia sesión y selecciona una institución.");
  state.institutionId=x.activeInstitutionId;
  const [sessions,groups,subjects]=await Promise.all([
   db().from("ania_virtual_sessions").select("id,institution_id,assignment_id,academic_group_id,academic_year_id,subject_id,title,description,starts_at,ends_at,meeting_url,session_status,created_by").eq("institution_id",state.institutionId).order("starts_at",{ascending:false}).limit(100),
   db().from("ania_academic_groups").select("id,name,academic_year_id").eq("institution_id",state.institutionId),
   db().from("ania_subjects").select("id,name").eq("institution_id",state.institutionId)
  ]);
  for(const q of [sessions,groups,subjects])if(q.error)throw q.error;
  state.sessions=sessions.data||[];state.groups=groups.data||[];state.subjects=subjects.data||[];
  const a=await db().from("ania_teacher_assignments").select("id,academic_group_id,subject_id,teacher_membership_id,assignment_status").eq("institution_id",state.institutionId).eq("assignment_status","active");
  if(a.error)throw a.error;state.assignments=a.data||[];
 }
 const group=id=>state.groups.find(x=>x.id===id)?.name||"Grupo";
 const subject=id=>state.subjects.find(x=>x.id===id)?.name||"Asignatura";
 function render(){
  const options=state.assignments.map(a=>'<option value="'+esc(a.id)+'">'+esc(group(a.academic_group_id)+" · "+subject(a.subject_id))+'</option>').join("");
  const cards=state.sessions.map(s=>{
   const start=new Date(s.starts_at),end=new Date(s.ends_at),validDate=d=>Number.isNaN(d.getTime())?"Fecha no disponible":d.toLocaleString("es-CO",{dateStyle:"medium",timeStyle:"short"});
   const canManage=manager()||state.assignments.some(a=>a.id===s.assignment_id);
   return '<article style="border:1px solid #e4eaf0;border-radius:12px;padding:15px;display:grid;gap:9px"><div style="display:flex;justify-content:space-between;gap:10px;align-items:start;flex-wrap:wrap"><div><strong>'+esc(s.title)+'</strong><div style="font-size:12px;color:#68798a">'+esc(group(s.academic_group_id))+' · '+esc(subject(s.subject_id))+'</div></div><span class="status">'+esc(statusLabel[s.session_status]||s.session_status)+'</span></div><div style="font-size:12px;color:#53697b">'+esc(validDate(start))+' – '+esc(validDate(end))+'</div>'+(s.description?'<p style="font-size:13px;margin:0">'+esc(s.description)+'</p>':'')+'<div style="display:flex;gap:8px;flex-wrap:wrap">'+(/ingl[eé]s|english/i.test(subject(s.subject_id))?'<button type="button" data-open-english="'+esc(s.id)+'" style="border:0;border-radius:8px;padding:8px 12px;background:#153a5b;color:white;font-size:12px;font-weight:700">Abrir aula de inglés ANIA</button>':'<a href="'+esc(s.meeting_url)+'" target="_blank" rel="noopener noreferrer" style="display:inline-block;background:#153a5b;color:white;text-decoration:none;border-radius:8px;padding:8px 12px;font-size:12px;font-weight:700">Abrir sala virtual ↗</a>')+(canManage&&s.session_status!=="cancelled"&&s.session_status!=="completed"?'<button type="button" data-complete="'+esc(s.id)+'" style="border:1px solid #dce5ec;background:white;border-radius:8px;padding:7px 10px;font-size:12px">Finalizar</button><button type="button" data-cancel="'+esc(s.id)+'" style="border:1px solid #ead5d3;background:white;border-radius:8px;padding:7px 10px;font-size:12px">Cancelar</button>':'')+'</div></article>'
  }).join("");
  host.innerHTML='<div class="sectionhead" style="margin-top:25px"><h3>Clases virtuales y reuniones</h3><span>Sesiones vinculadas a grupos y asignaturas</span></div><section class="panel" style="padding:20px"><div id="ania-virtual-message"></div>'+(state.assignments.length?'<h3 style="margin:2px 0 12px">Programar una sesión</h3><form id="ania-virtual-form" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:11px"><label class="ania-field">Asignación académica<select name="assignment_id" required><option value="">Selecciona grupo y asignatura</option>'+options+'</select></label><label class="ania-field">Nombre de la sesión<input name="title" required minlength="3" maxlength="180" placeholder="Ej. Clase de ciencias"></label><label class="ania-field">Inicio<input name="starts_at" type="datetime-local" required></label><label class="ania-field">Finalización<input name="ends_at" type="datetime-local" required></label><label class="ania-field" style="grid-column:1/-1">Enlace seguro de la sala (HTTPS)<input name="meeting_url" type="url" maxlength="2048" placeholder="Solo para reuniones externas; Inglés usa el aula ANIA"></label><label class="ania-field" style="grid-column:1/-1">Descripción (opcional)<textarea name="description" maxlength="8000" rows="3"></textarea></label><button type="submit" style="grid-column:1/-1;border:0;border-radius:8px;background:#153a5b;color:white;padding:11px;font-weight:700">Programar sesión</button></form>':'<p class="notice">No hay asignaciones docentes activas disponibles para programar sesiones.</p>')+'<div class="sectionhead" style="margin:25px 0 12px"><h3>Agenda virtual</h3><span>'+state.sessions.length+' sesiones visibles</span></div><div style="display:grid;gap:10px">'+(cards||'<p style="font-size:13px;color:#68798a">No hay sesiones virtuales registradas.</p>')+'</div></section><p class="notice">Los enlaces de reunión son información privada. Solo se muestran a usuarios autorizados por la institución y por la asignación académica. ANIA agenda y controla el acceso al enlace; la videollamada se realiza en el proveedor externo.</p>';
  host.querySelector("#ania-virtual-form")?.addEventListener("submit",create);
  host.querySelectorAll("[data-open-english]").forEach(b=>b.addEventListener("click",()=>{window.ANIA_ENGLISH_SESSION_ID=b.dataset.openEnglish;document.querySelector('.navitem[data-view="aula-ingles"]')?.click();}));
  host.querySelectorAll("[data-complete]").forEach(b=>b.addEventListener("click",()=>changeStatus(b.dataset.complete,"completed")));
  host.querySelectorAll("[data-cancel]").forEach(b=>b.addEventListener("click",()=>changeStatus(b.dataset.cancel,"cancelled")));
 }
 async function create(e){
  e.preventDefault();if(state.busy)return;state.busy=true;const form=e.currentTarget,button=form.querySelector("button[type=submit]");button.disabled=true;
  try{
   const fd=new FormData(form),a=state.assignments.find(x=>x.id===String(fd.get("assignment_id")));if(!a)throw new Error("La asignación seleccionada no está disponible.");
   const start=new Date(String(fd.get("starts_at"))),end=new Date(String(fd.get("ends_at")));
   if(!Number.isFinite(start.getTime())||!Number.isFinite(end.getTime())||start>=end)throw new Error("Verifica las fechas y horas de la sesión.");
   const raw=String(fd.get("meeting_url")||"").trim(),isEnglish=/ingl[eé]s|english/i.test(subject(a.subject_id));let meetingUrl;if(isEnglish){meetingUrl=window.location.origin+window.location.pathname;}else{if(!raw)throw new Error("Escribe el enlace HTTPS de la sala externa.");const url=new URL(raw);if(url.protocol!=="https:")throw new Error("El enlace de la sala debe utilizar HTTPS.");meetingUrl=url.toString();}
   const g=state.groups.find(x=>x.id===a.academic_group_id);if(!g)throw new Error("No se pudo validar el grupo de la asignación.");
   const {error}=await db().from("ania_virtual_sessions").insert({institution_id:state.institutionId,assignment_id:a.id,academic_group_id:a.academic_group_id,academic_year_id:g.academic_year_id,subject_id:a.subject_id,title:String(fd.get("title")).trim(),description:String(fd.get("description")||"").trim(),starts_at:start.toISOString(),ends_at:end.toISOString(),meeting_url:meetingUrl,session_status:"scheduled"});
   if(error)throw error;await load();render();note("Sesión programada correctamente.");
  }catch(err){note(err.message||"No se pudo programar la sesión.",true);}finally{state.busy=false;button.disabled=false;}
 }
 async function changeStatus(id,status){
  if(state.busy)return;state.busy=true;
  try{const {error}=await db().from("ania_virtual_sessions").update({session_status:status}).eq("id",id).eq("institution_id",state.institutionId);if(error)throw error;await load();render();note(status==="completed"?"Sesión finalizada.":"Sesión cancelada.");}
  catch(err){note(err.message||"No se pudo actualizar la sesión.",true);}finally{state.busy=false;}
 }
 async function draw(){
  const c=auth(),x=snap();if(!c?.ready){host.innerHTML='<div class="notice">Validando sesión…</div>';return;}
  if(!c.user){host.innerHTML='<div class="notice">Inicia sesión para consultar las clases virtuales.</div>';return;}
  if(c.error){host.innerHTML='<div class="notice">No se pudieron validar tus permisos.</div>';return;}
  if(!roles().some(r=>["platform_admin","institution_admin","academic_coordinator","teacher"].includes(r))){host.innerHTML='<div class="notice">Tu rol no tiene acceso a la administración de sesiones virtuales.</div>';return;}
  if(!x?.activeInstitutionId){host.innerHTML='<div class="notice">Selecciona una institución activa.</div>';return;}
  try{await load();render();}catch(e){host.innerHTML='<div class="notice">'+esc(e.message||"No se pudieron cargar las sesiones.")+'</div>';}
 }
 window.addEventListener("ania:view",e=>{if(e.detail?.view==="clases-virtuales")draw();});
 window.addEventListener("ania:authorization",()=>{if(document.querySelector('.navitem.active[data-view="clases-virtuales"]'))draw();});
 window.addEventListener("ania:core:institution-context",()=>{if(document.querySelector('.navitem.active[data-view="clases-virtuales"]'))draw();});
 if(document.querySelector('.navitem.active[data-view="clases-virtuales"]'))draw();
})();
/* ANIA · acompañamiento a la práctica docente.
 * Panel de lectura para coordinación y administración institucional.
 * No califica docentes ni sustituye observación pedagógica presencial.
 */
(() => {
 "use strict";
 const host=document.getElementById("ania-workspace");if(!host)return;
 const state={institutionId:null,assignments:[],groups:[],subjects:[],plans:[],areaPlans:[],teachers:{},group:"all",subject:"all",search:"",busy:false};
 const db=()=>window.ANIA_SUPABASE,auth=()=>window.ANIA_AUTH_CONTEXT,snap=()=>window.ANIA_CORE?.context.getSnapshot();
 const roles=()=>auth()?.roles||[],canRead=()=>roles().some(r=>["platform_admin","institution_admin","academic_coordinator"].includes(r));
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const notice=(s,bad=false)=>{const n=host.querySelector("#ania-coaching-message");if(n)n.innerHTML='<p role="status" style="font-size:12px;color:'+(bad?"#a33b35":"#24745b")+'">'+esc(s)+'</p>';};
 async function load(){
  const c=auth(),x=snap();if(!db()||!c?.user||!x?.activeInstitutionId)throw new Error("Inicia sesión y selecciona una institución.");
  state.institutionId=x.activeInstitutionId;
  const [a,g,s,p,ap,m]=await Promise.all([
   db().from("ania_teacher_assignments").select("id,teacher_membership_id,academic_group_id,subject_id,assignment_status,effective_from,effective_to").eq("institution_id",state.institutionId).eq("assignment_status","active"),
   db().from("ania_academic_groups").select("id,name,academic_year_id").eq("institution_id",state.institutionId),
   db().from("ania_subjects").select("id,name").eq("institution_id",state.institutionId),
   db().from("ania_lesson_plans").select("id,assignment_id,teacher_membership_id,academic_group_id,subject_id,title,scheduled_on,lesson_status,created_at,updated_at").eq("institution_id",state.institutionId).order("scheduled_on",{ascending:false}),
   db().from("ania_area_plans").select("id,teacher_membership_id,academic_group_id,subject_id,workflow_status,submitted_at,reviewed_at").eq("institution_id",state.institutionId),
   db().from("ania_memberships").select("id,user_id").eq("institution_id",state.institutionId).eq("membership_status","active")
  ]);
  for(const q of [a,g,s,p,ap,m])if(q.error)throw q.error;
  state.assignments=a.data||[];state.groups=g.data||[];state.subjects=s.data||[];state.plans=p.data||[];state.areaPlans=ap.data||[];
  const userIds=(m.data||[]).map(x=>x.user_id).filter(Boolean);
  state.teachers={};
  if(userIds.length){const pr=await db().from("ania_profiles").select("user_id,full_name").in("user_id",userIds);if(!pr.error)for(const x of pr.data||[])state.teachers[x.user_id]=x.full_name||"Docente";}
  state.memberships=Object.fromEntries((m.data||[]).map(x=>[x.id,x.user_id]));
 }
 const label=a=>{const g=state.groups.find(x=>x.id===a.academic_group_id),s=state.subjects.find(x=>x.id===a.subject_id),uid=state.memberships?.[a.teacher_membership_id];return {teacher:state.teachers[uid]||"Docente asignado",group:g?.name||"Grupo",subject:s?.name||"Asignatura"};};
 function render(){
  const today=new Date().toISOString().slice(0,10);
  const rows=state.assignments.map(a=>{const info=label(a),plans=state.plans.filter(p=>p.assignment_id===a.id),done=plans.filter(p=>p.lesson_status==="completed").length,late=plans.filter(p=>p.scheduled_on&&p.scheduled_on<today&&p.lesson_status!=="completed").length,area=state.areaPlans.filter(p=>p.teacher_membership_id===a.teacher_membership_id&&p.academic_group_id===a.academic_group_id&&p.subject_id===a.subject_id);return {...a,...info,plans,done,late,area};})
   .filter(x=>(state.group==="all"||x.academic_group_id===state.group)&&(state.subject==="all"||x.subject_id===state.subject)&&(!state.search||[x.teacher,x.group,x.subject].join(" ").toLowerCase().includes(state.search.toLowerCase())));
  const total=rows.reduce((n,x)=>n+x.plans.length,0),completed=rows.reduce((n,x)=>n+x.done,0),late=rows.reduce((n,x)=>n+x.late,0),areaPending=rows.reduce((n,x)=>n+x.area.filter(p=>["submitted","in_review"].includes(p.workflow_status)).length,0);
  host.innerHTML='<div class="sectionhead" style="margin-top:25px"><h3>Acompañamiento a la práctica docente</h3><span>Lectura pedagógica institucional</span></div><section class="panel" style="padding:18px"><div id="ania-coaching-message" aria-live="polite"></div><p style="font-size:12px;color:#53697b;margin:0 0 14px">Consulta de planeaciones y planes de área para orientar conversaciones de acompañamiento. No es una calificación del docente ni un ranking de desempeño.</p><div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(135px,1fr));gap:10px"><div class="stat"><strong>'+rows.length+'</strong><span>Asignaciones activas</span></div><div class="stat"><strong>'+total+'</strong><span>Planeaciones registradas</span></div><div class="stat"><strong>'+completed+'</strong><span>Clases completadas</span></div><div class="stat"><strong>'+late+'</strong><span>Planeaciones con fecha vencida</span></div><div class="stat"><strong>'+areaPending+'</strong><span>Planes de área en revisión</span></div></div><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:9px;margin:16px 0"><label class="ania-field">Buscar docente, grupo o asignatura<input id="ania-coaching-search" type="search" value="'+esc(state.search)+'" placeholder="Buscar"></label><label class="ania-field">Grupo<select id="ania-coaching-group"><option value="all">Todos los grupos</option>'+state.groups.map(g=>'<option value="'+esc(g.id)+'" '+(state.group===g.id?"selected":"")+'>'+esc(g.name)+'</option>').join("")+'</select></label><label class="ania-field">Asignatura<select id="ania-coaching-subject"><option value="all">Todas las asignaturas</option>'+state.subjects.map(s=>'<option value="'+esc(s.id)+'" '+(state.subject===s.id?"selected":"")+'>'+esc(s.name)+'</option>').join("")+'</select></label></div><div style="display:grid;gap:9px">'+(rows.length?rows.map(x=>'<article style="border:1px solid #e1e8ef;border-radius:10px;padding:13px"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><strong>'+esc(x.teacher)+'</strong><span class="status">'+esc(x.group)+' · '+esc(x.subject)+'</span></div><div style="display:flex;gap:16px;flex-wrap:wrap;font-size:12px;color:#53697b;margin-top:9px"><span>Planeaciones: <b>'+x.plans.length+'</b></span><span>Completadas: <b>'+x.done+'</b></span><span>Con fecha vencida: <b>'+x.late+'</b></span><span>Planes de área: <b>'+x.area.length+'</b></span></div>'+(x.plans.length?'<details style="margin-top:10px"><summary style="cursor:pointer;font-size:12px">Ver planeaciones recientes</summary><div style="display:grid;gap:6px;margin-top:8px">'+x.plans.slice(0,8).map(p=>'<div style="border-top:1px solid #edf1f4;padding-top:7px;font-size:12px"><b>'+esc(p.title)+'</b><span style="color:#68798a"> · '+esc(p.scheduled_on||"Sin fecha")+' · '+esc(({completed:"Completada",planned:"Planeada",in_progress:"En desarrollo",cancelled:"Cancelada"})[p.lesson_status]||p.lesson_status||"Estado pendiente")+'</span></div>').join("")+'</div></details>':'<p style="font-size:12px;color:#68798a">Aún no hay planeaciones registradas para esta asignación.</p>')+(x.area.length?'<div style="font-size:12px;margin-top:9px">Planes de área: '+x.area.map(p=>esc(({draft:"Borrador",submitted:"Enviado",in_review:"En revisión",approved:"Aprobado",returned:"Devuelto"})[p.workflow_status]||p.workflow_status)).join(" · ")+'</div>':'')+'</article>').join(""):'<p style="font-size:13px;color:#68798a">No hay asignaciones activas para los filtros seleccionados.</p>')+'</div><div style="display:flex;justify-content:flex-end;margin-top:12px"><button id="ania-coaching-refresh" type="button" style="border:1px solid #dce5ec;background:#fff;border-radius:7px;padding:8px 12px">Actualizar información</button></div></section><p class="notice">La información está limitada por la institución activa y las políticas RLS de cada tabla. Los resultados dependen de los registros académicos disponibles.</p>';
  host.querySelector("#ania-coaching-search")?.addEventListener("change",e=>{state.search=e.target.value;render();});
  host.querySelector("#ania-coaching-group")?.addEventListener("change",e=>{state.group=e.target.value;render();});
  host.querySelector("#ania-coaching-subject")?.addEventListener("change",e=>{state.subject=e.target.value;render();});
  host.querySelector("#ania-coaching-refresh")?.addEventListener("click",async()=>{try{await load();render();notice("Información actualizada.");}catch(e){notice(e.message,true);}});
 }
 async function draw(){
  const c=auth(),x=snap();if(!c?.ready){host.innerHTML='<div class="notice">Validando sesión…</div>';return;}
  if(!c.user){host.innerHTML='<div class="notice">Inicia sesión para acceder al acompañamiento docente.</div>';return;}
  if(c.error){host.innerHTML='<div class="notice">No se pudieron validar tus permisos.</div>';return;}
  if(!canRead()){host.innerHTML='<div class="notice">Este módulo está disponible para administración institucional y coordinación académica.</div>';return;}
  if(!x?.activeInstitutionId){host.innerHTML='<div class="notice">Selecciona una institución.</div>';return;}
  try{await load();render();}catch(e){host.innerHTML='<div class="notice">'+esc(e.message||"No se pudo cargar el acompañamiento docente.")+'</div>';}
 }
 window.addEventListener("ania:view",e=>{if(e.detail?.view==="acompanamiento-docente")draw();});
 window.addEventListener("ania:authorization",()=>{if(document.querySelector('.navitem.active[data-view="acompanamiento-docente"]'))draw();});
 window.addEventListener("ania:core:institution-context",()=>{if(document.querySelector('.navitem.active[data-view="acompanamiento-docente"]'))draw();});
 if(document.querySelector('.navitem.active[data-view="acompanamiento-docente"]'))draw();
})();
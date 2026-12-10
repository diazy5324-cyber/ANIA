/* ANIA · horarios institucionales con control de cruces en PostgreSQL. */
(() => {
 "use strict";
 const host=document.getElementById("ania-workspace");if(!host)return;
 const state={institutionId:null,schedules:[],assignments:[],groups:[],subjects:[],busy:false,filter:"all"};
 const db=()=>window.ANIA_SUPABASE,auth=()=>window.ANIA_AUTH_CONTEXT,snap=()=>window.ANIA_CORE?.context.getSnapshot();
 const roles=()=>auth()?.roles||[],manager=()=>roles().some(r=>["platform_admin","institution_admin","academic_coordinator"].includes(r));
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const weekdays=["","Lunes","Martes","Miércoles","Jueves","Viernes","Sábado","Domingo"];
 const note=(s,bad=false)=>{const n=host.querySelector("#ania-schedule-message");if(n)n.innerHTML='<p role="status" style="font-size:12px;color:'+(bad?"#a33b35":"#24745b")+'">'+esc(s)+'</p>';};
 async function load(){
  const c=auth(),x=snap();if(!db()||!c?.user||!x?.activeInstitutionId)throw new Error("Inicia sesión y selecciona una institución.");
  state.institutionId=x.activeInstitutionId;
  const [s,g,sub]=await Promise.all([
   db().from("ania_class_schedules").select("id,institution_id,assignment_id,academic_group_id,academic_year_id,subject_id,weekday,starts_at,ends_at,room,valid_from,valid_until,schedule_status,created_at").eq("institution_id",state.institutionId).order("weekday").order("starts_at"),
   db().from("ania_academic_groups").select("id,name,academic_year_id").eq("institution_id",state.institutionId),
   db().from("ania_subjects").select("id,name").eq("institution_id",state.institutionId)
  ]);
  for(const q of [s,g,sub])if(q.error)throw q.error;
  state.schedules=s.data||[];state.groups=g.data||[];state.subjects=sub.data||[];
  if(manager()){
   const a=await db().from("ania_teacher_assignments").select("id,teacher_membership_id,academic_group_id,subject_id,assignment_status").eq("institution_id",state.institutionId).eq("assignment_status","active");
   if(a.error)throw a.error;state.assignments=a.data||[];
  }else state.assignments=[];
 }
 const group=id=>state.groups.find(x=>x.id===id),subject=id=>state.subjects.find(x=>x.id===id);
 const assignmentLabel=a=>(subject(a.subject_id)?.name||"Asignatura")+" · "+(group(a.academic_group_id)?.name||"Grupo");
 function render(){
  const todayText=new Date().toISOString().slice(0,10);const rows=state.schedules.filter(s=>(manager()||(s.schedule_status==="active"&&s.valid_from<=todayText&&(!s.valid_until||s.valid_until>=todayText)))&&(state.filter==="all"||String(s.weekday)===state.filter));
  const cards=rows.map(s=>'<article style="display:grid;grid-template-columns:75px minmax(0,1fr) auto;gap:12px;align-items:center;border:1px solid #e4eaf0;border-radius:9px;padding:12px"><div><strong style="font-size:13px">'+esc(weekdays[s.weekday])+'</strong><div style="font-size:11px;color:#53697b">'+esc(String(s.starts_at).slice(0,5))+'–'+esc(String(s.ends_at).slice(0,5))+'</div></div><div><strong style="font-size:13px">'+esc(subject(s.subject_id)?.name||"Asignatura")+'</strong><div style="font-size:11px;color:#68798a">'+esc(group(s.academic_group_id)?.name||"Grupo")+(s.room?" · Aula "+esc(s.room):"")+'</div><div style="font-size:10px;color:#8997a3">Vigencia: '+esc(s.valid_from)+(s.valid_until?" a "+esc(s.valid_until):" · indefinida")+'</div></div><div style="display:grid;gap:6px;justify-items:end"><span class="status">'+(s.schedule_status==="active"?"Activo":"Inactivo")+'</span>'+(manager()&&s.schedule_status==="active"?'<button type="button" data-inactivate="'+esc(s.id)+'" style="border:1px solid #dce5ec;background:#fff;border-radius:7px;padding:6px 8px;font-size:10px">Desactivar</button>':'')+'</div></article>').join("");
  const assignmentOptions=state.assignments.map(a=>'<option value="'+esc(a.id)+'">'+esc(assignmentLabel(a))+'</option>').join("");
  host.innerHTML='<div class="sectionhead" style="margin-top:25px"><h3>Horarios institucionales</h3><span>Clases por grupo, asignatura y docente</span></div><section class="panel" style="padding:20px"><div id="ania-schedule-message"></div>'+
   (manager()?'<h3 style="margin:3px 0 12px">Programar horario</h3>'+(state.assignments.length?'<form id="ania-schedule-form" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px"><label class="ania-field">Asignación docente<select name="assignment_id" required><option value="">Selecciona grupo y asignatura</option>'+assignmentOptions+'</select></label><label class="ania-field">Día<select name="weekday" required>'+weekdays.slice(1).map((d,i)=>'<option value="'+(i+1)+'">'+d+'</option>').join("")+'</select></label><label class="ania-field">Hora inicial<input name="starts_at" type="time" required></label><label class="ania-field">Hora final<input name="ends_at" type="time" required></label><label class="ania-field">Aula / espacio<input name="room" maxlength="100" placeholder="Ej. Aula 203"></label><label class="ania-field">Vigente desde<input name="valid_from" type="date" required value="'+new Date().toISOString().slice(0,10)+'"></label><label class="ania-field">Vigente hasta (opcional)<input name="valid_until" type="date"></label><button type="submit" style="grid-column:1/-1;border:0;border-radius:8px;background:#153a5b;color:#fff;padding:11px;font-weight:700">Guardar horario</button></form>':'<p class="notice">Primero crea asignaciones docentes activas para programar horarios.</p>'):'')+
   '<div class="sectionhead" style="margin:22px 0 10px"><h3>Horario semanal</h3><span>'+rows.length+' franjas visibles</span></div><label class="ania-field" style="max-width:230px">Filtrar por día<select id="ania-schedule-filter"><option value="all">Toda la semana</option>'+weekdays.slice(1).map((d,i)=>'<option value="'+(i+1)+'" '+(state.filter===String(i+1)?"selected":"")+'>'+d+'</option>').join("")+'</select></label><div style="display:grid;gap:8px;margin-top:12px">'+(cards||'<p style="font-size:13px;color:#68798a">No hay horarios registrados para mostrar.</p>')+'</div></section><p class="notice">El servidor impide cruces de horario para el mismo grupo o docente. La vigencia y los permisos se validan al guardar; los cambios no se aceptan solo por el estado visual del formulario.</p>';
  host.querySelector("#ania-schedule-filter")?.addEventListener("change",e=>{state.filter=e.target.value;render();});
  host.querySelector("#ania-schedule-form")?.addEventListener("submit",create);
  host.querySelectorAll("[data-inactivate]").forEach(b=>b.addEventListener("click",()=>inactivate(b.dataset.inactivate)));
 }
 async function create(e){
  e.preventDefault();if(state.busy)return;state.busy=true;const form=e.currentTarget,b=form.querySelector("button");b.disabled=true;b.textContent="Guardando…";
  try{
   const fd=new FormData(form),a=state.assignments.find(x=>x.id===String(fd.get("assignment_id"))),g=a&&group(a.academic_group_id);
   if(!a||!g)throw new Error("La asignación seleccionada no está disponible.");
   const start=String(fd.get("starts_at")),end=String(fd.get("ends_at")),from=String(fd.get("valid_from")),until=String(fd.get("valid_until")||"");
   if(start>=end)throw new Error("La hora final debe ser posterior a la inicial.");
   if(until&&until<from)throw new Error("La fecha final no puede ser anterior a la inicial.");
   const {error}=await db().from("ania_class_schedules").insert({institution_id:state.institutionId,assignment_id:a.id,academic_group_id:a.academic_group_id,academic_year_id:g.academic_year_id,subject_id:a.subject_id,weekday:Number(fd.get("weekday")),starts_at:start,ends_at:end,room:String(fd.get("room")||"").trim()||null,valid_from:from,valid_until:until||null,schedule_status:"active"});
   if(error)throw error;await load();render();note("Horario guardado correctamente.");
  }catch(err){note(err.message||"No se pudo guardar el horario.",true);}finally{state.busy=false;}
 }
 async function inactivate(id){
  if(!navigator.onLine){note("Conéctate para modificar horarios.",true);return;}
  const {error}=await db().from("ania_class_schedules").update({schedule_status:"inactive"}).eq("id",id);
  if(error){note(error.message,true);return;}await load();render();note("Horario desactivado.");
 }
 async function draw(){
  const c=auth(),x=snap();if(!c?.ready){host.innerHTML='<div class="notice">Validando sesión…</div>';return;}
  if(!c.user){host.innerHTML='<div class="notice">Inicia sesión para consultar horarios.</div>';return;}
  if(c.error){host.innerHTML='<div class="notice">No se pudieron validar tus permisos.</div>';return;}
  if(!roles().some(r=>["platform_admin","institution_admin","academic_coordinator","teacher","student","guardian"].includes(r))){host.innerHTML='<div class="notice">Tu rol no tiene acceso a horarios.</div>';return;}
  if(!x?.activeInstitutionId){host.innerHTML='<div class="notice">Selecciona una institución.</div>';return;}
  try{await load();render();}catch(e){host.innerHTML='<div class="notice">'+esc(e.message||"No se pudieron cargar los horarios.")+'</div>';}
 }
 window.addEventListener("ania:view",e=>{if(e.detail?.view==="horarios")draw();});
 window.addEventListener("ania:authorization",()=>{if(document.querySelector('.navitem.active[data-view="horarios"]'))draw();});
 window.addEventListener("ania:core:institution-context",()=>{if(document.querySelector('.navitem.active[data-view="horarios"]'))draw();});
 if(document.querySelector('.navitem.active[data-view="horarios"]'))draw();
})();
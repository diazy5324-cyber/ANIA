/* ANIA · horarios institucionales con control de cruces en PostgreSQL. */
(() => {
 "use strict";
 const host=document.getElementById("ania-workspace");if(!host)return;
 const state={institutionId:null,schedules:[],assignments:[],groups:[],subjects:[],busy:false,filter:"all",proposal:[],proposalIssues:[]};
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
   const a=await db().from("ania_teacher_assignments").select("id,teacher_membership_id,academic_group_id,subject_id,weekly_hours,assignment_status").eq("institution_id",state.institutionId).eq("assignment_status","active");
   if(a.error)throw a.error;state.assignments=a.data||[];
  }else state.assignments=[];
 }
 const group=id=>state.groups.find(x=>x.id===id),subject=id=>state.subjects.find(x=>x.id===id);
 function minutes(value){const p=String(value||"").split(":").map(Number);return (p[0]||0)*60+(p[1]||0);}
 function clock(value){return String(Math.floor(value/60)).padStart(2,"0")+":"+String(value%60).padStart(2,"0")+":00";}
 function overlaps(a,b){return a.start<b.end&&b.start<a.end;}
 function generateProposal(form){
  state.proposal=[];state.proposalIssues=[];
  const fd=new FormData(form),days=fd.getAll("days").map(Number).filter(n=>n>=1&&n<=7),today=new Date().toISOString().slice(0,10),from=String(fd.get("valid_from")||today),until=String(fd.get("valid_until")||"")||null;
  if(until&&until<from)throw new Error("La vigencia final no puede ser anterior a la inicial.");
  const start=minutes(fd.get("start")),end=minutes(fd.get("end")),duration=Number(fd.get("duration")),pause=Number(fd.get("pause")||0);
  if(!days.length)throw new Error("Selecciona al menos un día de clase.");
  if(!Number.isFinite(start)||!Number.isFinite(end)||end<=start)throw new Error("La hora final debe ser posterior a la inicial.");
  if(!Number.isInteger(duration)||duration<20||duration>120)throw new Error("La duración de clase debe estar entre 20 y 120 minutos.");
  if(!Number.isInteger(pause)||pause<0||pause>60)throw new Error("El descanso debe estar entre 0 y 60 minutos.");
  const slots=[];let index=0;
  for(const day of days.sort((a,b)=>a-b)){for(let t=start;t+duration<=end;t+=duration+pause)slots.push({id:++index,day,start:t,end:t+duration});}
  if(!slots.length)throw new Error("El rango horario no alcanza para crear una franja de clase.");
  const active=state.schedules.filter(s=>s.schedule_status==="active"&&(!until||s.valid_from<=until)&&(!s.valid_until||s.valid_until>=from));
  const assignmentById=new Map(state.assignments.map(a=>[a.id,a]));
  const groupById=new Map(state.groups.map(g=>[g.id,g]));
  const subjectById=new Map(state.subjects.map(s=>[s.id,s]));
  const fixed=active.map(s=>{const a=assignmentById.get(s.assignment_id);return {day:Number(s.weekday),start:minutes(s.starts_at),end:minutes(s.ends_at),teacher:a?.teacher_membership_id||null,group:s.academic_group_id};});
  const tasks=[];
  for(const a of state.assignments){
   const group=groupById.get(a.academic_group_id),subject=subjectById.get(a.subject_id);
   if(!group||!subject)continue;
   const used=active.filter(s=>s.assignment_id===a.id).length,raw=Number(a.weekly_hours)||0,remaining=raw-used;
   if(remaining<0){state.proposalIssues.push("La asignación "+assignmentLabel(a)+" ya tiene más horas programadas que las horas semanales configuradas.");continue;}
   if(Math.abs(remaining-Math.round(remaining))>.001){state.proposalIssues.push("La asignación "+assignmentLabel(a)+" tiene horas fraccionarias; el generador requiere horas completas.");continue;}
   if(remaining>0)tasks.push({a,group,subject,hours:Math.round(remaining)});
  }
  if(!tasks.length)throw new Error("No hay horas pendientes por programar en las asignaciones activas.");
  if(tasks.reduce((n,t)=>n+t.hours,0)>slots.length*state.groups.length)throw new Error("La carga semanal supera la capacidad total de los grupos y franjas disponibles.");
  const run=seed=>{
   const busy=fixed.map(x=>({...x})),placed=[],dayCounts=new Map(),rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
   const order=tasks.map(t=>({t,k:slots.length/Math.max(1,t.hours)})).sort((x,y)=>x.k-y.k||y.t.hours-x.t.hours);
   for(const {t} of order){
    const usedDays=new Set();
    for(let n=0;n<t.hours;n++){
     const options=[];
     for(const slot of slots){
      const conflict=busy.some(b=>b.day===slot.day&&overlaps(b,slot)&&((b.teacher&&b.teacher===t.a.teacher_membership_id)||b.group===t.a.academic_group_id));
      if(conflict)continue;
      const groupDay=dayCounts.get("g|"+t.a.academic_group_id+"|"+slot.day)||0,teacherDay=dayCounts.get("t|"+t.a.teacher_membership_id+"|"+slot.day)||0;
      const adjacent=busy.some(b=>b.day===slot.day&&b.group===t.a.academic_group_id&&(b.end===slot.start||b.start===slot.end));
      options.push({slot,score:(usedDays.has(slot.day)?40:0)+groupDay*8+teacherDay*5+(adjacent?0:3)+slot.start/10000+rnd()*5});
     }
     options.sort((a,b)=>a.score-b.score);if(!options.length)break;
     const choice=options[0].slot,item={assignment_id:t.a.id,weekday:choice.day,starts_at:clock(choice.start),ends_at:clock(choice.end),start:choice.start,end:choice.end,subject:t.subject.name,group:t.group.name,teacher:t.a.teacher_membership_id};
     placed.push(item);busy.push({day:choice.day,start:choice.start,end:choice.end,teacher:item.teacher,group:t.a.academic_group_id});usedDays.add(choice.day);
     dayCounts.set("g|"+t.a.academic_group_id+"|"+choice.day,(dayCounts.get("g|"+t.a.academic_group_id+"|"+choice.day)||0)+1);
     dayCounts.set("t|"+t.a.teacher_membership_id+"|"+choice.day,(dayCounts.get("t|"+t.a.teacher_membership_id+"|"+choice.day)||0)+1);
    }
   }
   return placed;
  };
  let best=[];for(let i=1;i<=40;i++){const candidate=run(7919+i*104729);if(candidate.length>best.length)best=candidate;if(best.length===tasks.reduce((n,t)=>n+t.hours,0))break;}
  state.proposal=best.sort((a,b)=>a.weekday-b.weekday||a.start-b.start);
  const total=tasks.reduce((n,t)=>n+t.hours,0);
  if(best.length<total)state.proposalIssues.push("Quedaron "+(total-best.length)+" horas sin ubicar por cruces o falta de franjas. Amplía la jornada o revisa las cargas docentes.");
  state.proposalMeta={from,until,total,placed:best.length,complete:best.length===total&&state.proposalIssues.length===0};
 }
 async function saveProposal(){
  if(!state.proposal.length||state.busy)return;state.busy=true;
  try{
   if(!navigator.onLine)throw new Error("Conéctate para guardar la propuesta.");
   const payload=state.proposal.map(p=>{const a=state.assignments.find(x=>x.id===p.assignment_id),g=a&&group(a.academic_group_id);if(!a||!g)throw new Error("Una asignación dejó de estar disponible. Genera la propuesta nuevamente.");return {institution_id:state.institutionId,assignment_id:a.id,academic_group_id:a.academic_group_id,academic_year_id:g.academic_year_id,subject_id:a.subject_id,weekday:p.weekday,starts_at:p.starts_at,ends_at:p.ends_at,room:null,valid_from:state.proposalMeta.from,valid_until:state.proposalMeta.until,schedule_status:"active"};});
   const {error}=await db().from("ania_class_schedules").insert(payload);if(error)throw error;
   state.proposal=[];state.proposalIssues=[];await load();render();note("Propuesta guardada. Se insertaron "+payload.length+" franjas; PostgreSQL volvió a validar los cruces y permisos.");
  }catch(err){note(err.message||"No se pudo guardar la propuesta.",true);}finally{state.busy=false;}
 }

 const assignmentLabel=a=>(subject(a.subject_id)?.name||"Asignatura")+" · "+(group(a.academic_group_id)?.name||"Grupo");
 function render(){
  const todayText=new Date().toISOString().slice(0,10);const rows=state.schedules.filter(s=>(manager()||(s.schedule_status==="active"&&s.valid_from<=todayText&&(!s.valid_until||s.valid_until>=todayText)))&&(state.filter==="all"||String(s.weekday)===state.filter));
  const cards=rows.map(s=>'<article style="display:grid;grid-template-columns:75px minmax(0,1fr) auto;gap:12px;align-items:center;border:1px solid #e4eaf0;border-radius:9px;padding:12px"><div><strong style="font-size:13px">'+esc(weekdays[s.weekday])+'</strong><div style="font-size:11px;color:#53697b">'+esc(String(s.starts_at).slice(0,5))+'–'+esc(String(s.ends_at).slice(0,5))+'</div></div><div><strong style="font-size:13px">'+esc(subject(s.subject_id)?.name||"Asignatura")+'</strong><div style="font-size:11px;color:#68798a">'+esc(group(s.academic_group_id)?.name||"Grupo")+(s.room?" · Aula "+esc(s.room):"")+'</div><div style="font-size:10px;color:#8997a3">Vigencia: '+esc(s.valid_from)+(s.valid_until?" a "+esc(s.valid_until):" · indefinida")+'</div></div><div style="display:grid;gap:6px;justify-items:end"><span class="status">'+(s.schedule_status==="active"?"Activo":"Inactivo")+'</span>'+(manager()&&s.schedule_status==="active"?'<button type="button" data-inactivate="'+esc(s.id)+'" style="border:1px solid #dce5ec;background:#fff;border-radius:7px;padding:6px 8px;font-size:10px">Desactivar</button>':'')+'</div></article>').join("");
  const assignmentOptions=state.assignments.map(a=>'<option value="'+esc(a.id)+'">'+esc(assignmentLabel(a))+'</option>').join("");
  host.innerHTML='<div class="sectionhead" style="margin-top:25px"><h3>Horarios institucionales</h3><span>Clases por grupo, asignatura y docente</span></div><section class="panel" style="padding:20px"><div id="ania-schedule-message"></div>'+
   (manager()?'<h3 style="margin:3px 0 12px">Programar horario manual</h3>'+(state.assignments.length?'<form id="ania-schedule-form" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px"><label class="ania-field">Asignación docente<select name="assignment_id" required><option value="">Selecciona grupo y asignatura</option>'+assignmentOptions+'</select></label><label class="ania-field">Día<select name="weekday" required>'+weekdays.slice(1).map((d,i)=>'<option value="'+(i+1)+'">'+d+'</option>').join("")+'</select></label><label class="ania-field">Hora inicial<input name="starts_at" type="time" required></label><label class="ania-field">Hora final<input name="ends_at" type="time" required></label><label class="ania-field">Aula / espacio<input name="room" maxlength="100" placeholder="Ej. Aula 203"></label><label class="ania-field">Vigente desde<input name="valid_from" type="date" required value="'+new Date().toISOString().slice(0,10)+'"></label><label class="ania-field">Vigente hasta (opcional)<input name="valid_until" type="date"></label><button type="submit" style="grid-column:1/-1;border:0;border-radius:8px;background:#153a5b;color:#fff;padding:11px;font-weight:700">Guardar horario</button></form>':'<p class="notice">Primero crea asignaciones docentes activas para programar horarios.</p>')+
   (state.assignments.length?'<div style="border-top:1px solid #e4eaf0;margin-top:22px;padding-top:18px"><h3>Generador inteligente de horarios</h3><p style="font-size:12px;color:#68798a">Crea una propuesta a partir de las horas semanales y asignaciones activas. Respeta cruces de docente y grupo; no reemplaza horarios existentes.</p><form id="ania-auto-schedule" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px"><fieldset style="grid-column:1/-1;border:1px solid #e4eaf0;border-radius:9px;padding:10px"><legend style="font-size:12px">Días de clase</legend>'+weekdays.slice(1,7).map((d,i)=>'<label style="display:inline-flex;gap:5px;align-items:center;margin:4px 12px 4px 0;font-size:12px"><input type="checkbox" name="days" value="'+(i+1)+'" '+(i<5?"checked":"")+' >'+d+'</label>').join("")+'</fieldset><label class="ania-field">Inicio de jornada<input name="start" type="time" value="07:00" required></label><label class="ania-field">Fin de jornada<input name="end" type="time" value="13:00" required></label><label class="ania-field">Duración de clase (minutos)<input name="duration" type="number" min="20" max="120" step="5" value="50" required></label><label class="ania-field">Descanso entre clases (minutos)<input name="pause" type="number" min="0" max="60" step="5" value="10"></label><label class="ania-field">Vigente desde<input name="valid_from" type="date" value="'+todayText+'" required></label><label class="ania-field">Vigente hasta (opcional)<input name="valid_until" type="date"></label><button type="submit" style="grid-column:1/-1;border:0;border-radius:8px;background:#247f82;color:#fff;padding:11px;font-weight:700">Generar propuesta de horario</button></form>'+(state.proposal.length?'<div style="margin-top:14px"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><strong>Propuesta: '+state.proposalMeta.placed+' de '+state.proposalMeta.total+' horas pendientes</strong><button type="button" data-save-proposal style="border:0;border-radius:8px;background:#153a5b;color:#fff;padding:9px 13px" '+(!state.proposalMeta.complete?'disabled title="Resuelve las incidencias antes de guardar"':'')+'>Guardar propuesta</button></div><div style="display:grid;gap:6px;margin-top:10px">'+state.proposal.map(p=>'<div style="display:flex;gap:10px;flex-wrap:wrap;border:1px solid #e4eaf0;border-radius:8px;padding:8px;font-size:12px"><strong>'+esc(weekdays[p.weekday])+' · '+esc(p.starts_at.slice(0,5))+'–'+esc(p.ends_at.slice(0,5))+'</strong><span>'+esc(p.subject)+' · '+esc(p.group)+'</span></div>').join("")+'</div></div>':'')+(state.proposalIssues.length?'<div class="notice" style="margin-top:10px">'+state.proposalIssues.map(x=>'<p>'+esc(x)+'</p>').join("")+'</div>':'')+'</div>':''):'')+
   '<div class="sectionhead" style="margin:22px 0 10px"><h3>Horario semanal</h3><span>'+rows.length+' franjas visibles</span></div><label class="ania-field" style="max-width:230px">Filtrar por día<select id="ania-schedule-filter"><option value="all">Toda la semana</option>'+weekdays.slice(1).map((d,i)=>'<option value="'+(i+1)+'" '+(state.filter===String(i+1)?"selected":"")+'>'+d+'</option>').join("")+'</select></label><div style="display:grid;gap:8px;margin-top:12px">'+(cards||'<p style="font-size:13px;color:#68798a">No hay horarios registrados para mostrar.</p>')+'</div></section><p class="notice">El servidor impide cruces de horario para el mismo grupo o docente. La vigencia y los permisos se validan al guardar; los cambios no se aceptan solo por el estado visual del formulario.</p>';
  host.querySelector("#ania-schedule-filter")?.addEventListener("change",e=>{state.filter=e.target.value;render();});
  host.querySelector("#ania-schedule-form")?.addEventListener("submit",create);
  host.querySelector("#ania-auto-schedule")?.addEventListener("submit",e=>{e.preventDefault();try{generateProposal(e.currentTarget);render();note("Propuesta calculada. Revisa todas las franjas antes de guardarlas.");}catch(err){note(err.message,true);}});
  host.querySelector("[data-save-proposal]")?.addEventListener("click",saveProposal);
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
  if(!roles().some(r=>["platform_admin","institution_admin","academic_coordinator","teacher","student"].includes(r))){host.innerHTML='<div class="notice">Tu rol no tiene acceso a horarios.</div>';return;}
  if(!x?.activeInstitutionId){host.innerHTML='<div class="notice">Selecciona una institución.</div>';return;}
  try{await load();render();}catch(e){host.innerHTML='<div class="notice">'+esc(e.message||"No se pudieron cargar los horarios.")+'</div>';}
 }
 window.addEventListener("ania:view",e=>{if(e.detail?.view==="horarios")draw();});
 window.addEventListener("ania:authorization",()=>{if(document.querySelector('.navitem.active[data-view="horarios"]'))draw();});
 window.addEventListener("ania:core:institution-context",()=>{if(document.querySelector('.navitem.active[data-view="horarios"]'))draw();});
 if(document.querySelector('.navitem.active[data-view="horarios"]'))draw();
})();
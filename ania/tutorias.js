/* ANIA · tutorías y acompañamiento académico. */
(() => {
 const host=document.getElementById("ania-workspace");if(!host)return;
 const db=()=>window.ANIA_SUPABASE,ctx=()=>window.ANIA_AUTH_CONTEXT,snap=()=>window.ANIA_CORE?.context.getSnapshot();
 const st={institutionId:null,membershipId:null,assignments:[],groups:[],subjects:[],years:[],enrollments:[],students:[],sessions:[],busy:false};
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const roles=()=>ctx()?.roles||[],teacher=()=>roles().includes("teacher"),manager=()=>roles().some(r=>["institution_admin","academic_coordinator"].includes(r));
 const group=id=>st.groups.find(x=>x.id===id),subject=id=>st.subjects.find(x=>x.id===id),year=id=>st.years.find(x=>x.id===id);
 const own=()=>st.assignments.filter(a=>a.teacher_membership_id===st.membershipId);
 const assignmentLabel=a=>{const g=group(a.academic_group_id),s=subject(a.subject_id),y=g&&year(g.academic_year_id);return [s?.name,g?.name,y?.name].filter(Boolean).join(" · ")||"Asignación académica";};
 const message=(m,bad=false)=>{const n=host.querySelector("#ania-tutoring-message");if(n)n.innerHTML='<p role="status" style="color:'+(bad?"#a33b35":"#24745b")+'">'+esc(m)+'</p>';};
 async function load(){
  const c=ctx(),x=snap();if(!db()||!c?.user||!x?.activeInstitutionId)throw Error("Inicia sesión y selecciona una institución.");
  st.institutionId=x.activeInstitutionId;st.membershipId=(x.memberships||[]).find(m=>m.institution_id===st.institutionId&&m.user_id===c.user.id)?.id||null;
  const [a,g,s,y,e,students,sessions]=await Promise.all([
   db().from("ania_teacher_assignments").select("id,institution_id,teacher_membership_id,academic_group_id,subject_id,assignment_status").eq("institution_id",st.institutionId).eq("assignment_status","active"),
   db().from("ania_academic_groups").select("id,name,academic_year_id").eq("institution_id",st.institutionId).eq("status","active").order("name"),
   db().from("ania_subjects").select("id,name").eq("institution_id",st.institutionId).order("name"),
   db().from("ania_academic_years").select("id,name").eq("institution_id",st.institutionId).order("starts_on",{ascending:false}),
   db().from("ania_enrollments").select("id,student_id,academic_year_id,academic_group_id,enrollment_status").eq("institution_id",st.institutionId).eq("enrollment_status","active"),
   db().from("ania_students").select("id,first_names,last_names,student_code").eq("institution_id",st.institutionId).eq("student_status","active").order("last_names"),
   db().from("ania_tutoring_sessions").select("id,institution_id,assignment_id,academic_year_id,academic_group_id,subject_id,enrollment_id,tutor_membership_id,scheduled_start,scheduled_end,session_mode,location,meeting_url,topic,objective,session_notes,outcome,session_status,created_at").eq("institution_id",st.institutionId).order("scheduled_start",{ascending:false})
  ]);
  for(const r of [a,g,s,y,e,students,sessions])if(r.error)throw r.error;
  Object.assign(st,{assignments:a.data||[],groups:g.data||[],subjects:s.data||[],years:y.data||[],enrollments:e.data||[],students:students.data||[],sessions:sessions.data||[]});
 }
 function studentName(enrollmentId){const en=st.enrollments.find(x=>x.id===enrollmentId),s=en&&st.students.find(x=>x.id===en.student_id);return s?[s.last_names+", "+s.first_names,s.student_code].filter(Boolean).join(" · "):"Estudiante vinculado";}
 function canManageAssignment(a){return manager()||(teacher()&&a?.teacher_membership_id===st.membershipId);}
 function render(){
  const available=manager()?st.assignments:own();
  const assignmentOptions=available.map(a=>'<option value="'+esc(a.id)+'">'+esc(assignmentLabel(a))+'</option>').join("");
  const enrollmentOptions=st.enrollments.map(e=>{const g=group(e.academic_group_id),y=year(e.academic_year_id);return '<option value="'+esc(e.id)+'" data-group="'+esc(e.academic_group_id)+'" data-year="'+esc(e.academic_year_id)+'">'+esc(studentName(e.id)+" · "+(g?.name||"Grupo")+" · "+(y?.name||"Año"))+'</option>';}).join("");
  const cards=st.sessions.map(s=>{
   const a=st.assignments.find(v=>v.id===s.assignment_id),can=canManageAssignment(a);
   const start=new Date(s.scheduled_start),end=new Date(s.scheduled_end);
   return '<article class="ania-subcard" style="border:1px solid #e1e8ee;border-radius:10px;padding:13px;margin:9px 0"><div style="display:flex;gap:10px;justify-content:space-between;flex-wrap:wrap"><strong>'+esc(s.topic)+'</strong><span class="status">'+esc(({scheduled:"Programada",completed:"Realizada",cancelled:"Cancelada"})[s.session_status]||s.session_status)+'</span></div><p>'+esc(studentName(s.enrollment_id))+'</p><small style="color:#68798a">'+esc(assignmentLabel(a||{}))+' · '+esc(start.toLocaleString("es-CO"))+' – '+esc(end.toLocaleTimeString("es-CO",{hour:"2-digit",minute:"2-digit"}))+' · '+(s.session_mode==="virtual"?"Virtual":"Presencial")+'</small><p>'+esc(s.objective||"Sin objetivo adicional")+'</p>'+(s.session_mode==="virtual"&&s.meeting_url?'<p><a href="'+esc(s.meeting_url)+'" target="_blank" rel="noopener noreferrer">Abrir enlace de tutoría</a></p>':'')+(s.session_mode==="in_person"&&s.location?'<p>Lugar: '+esc(s.location)+'</p>':'')+(s.session_notes?'<p>Notas: '+esc(s.session_notes)+'</p>':'')+(s.outcome?'<p>Resultado: '+esc(s.outcome)+'</p>':'')+(can&&s.session_status==="scheduled"?'<div style="display:grid;gap:7px;margin-top:10px"><textarea data-session-notes="'+esc(s.id)+'" rows="2" maxlength="4000" placeholder="Notas del acompañamiento">'+esc(s.session_notes||"")+'</textarea><textarea data-session-outcome="'+esc(s.id)+'" rows="2" maxlength="3000" placeholder="Acuerdos y próximos pasos">'+esc(s.outcome||"")+'</textarea><div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" data-complete="'+esc(s.id)+'">Marcar realizada</button><button type="button" data-cancel="'+esc(s.id)+'">Cancelar tutoría</button></div></div>':'')+'</article>';
  }).join("");
  host.innerHTML='<style>.ania-tutoring-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px}.ania-tutoring-grid label{display:grid;gap:5px;font-size:12px;color:#526579}.ania-tutoring-grid input,.ania-tutoring-grid select,.ania-tutoring-grid textarea{box-sizing:border-box;width:100%;min-width:0;border:1px solid #d8e1e9;border-radius:7px;padding:9px;font:inherit}.ania-tutoring-grid button,.ania-subcard button{border:0;border-radius:8px;background:#153a5b;color:white;padding:10px 13px;font-weight:700}.ania-subcard textarea{box-sizing:border-box;width:100%;border:1px solid #d8e1e9;border-radius:7px;padding:9px}</style><div class="sectionhead" style="margin-top:25px"><h3>Tutorías y acompañamiento académico</h3><span>Sesiones vinculadas a estudiantes y asignaciones reales</span></div><section class="panel" style="padding:18px"><div id="ania-tutoring-message"></div>'+(manager()||teacher()?'<h3>Programar tutoría</h3><form id="ania-tutoring-form" class="ania-tutoring-grid"><label>Asignación docente<select name="assignment_id" required><option value="">Seleccionar asignación</option>'+assignmentOptions+'</select></label><label>Estudiante con vinculación activa<select name="enrollment_id" required><option value="">Seleccionar estudiante</option>'+enrollmentOptions+'</select></label><label>Tema de la tutoría<input name="topic" maxlength="180" minlength="3" required placeholder="Ej. Refuerzo en comprensión lectora"></label><label>Modalidad<select name="session_mode"><option value="in_person">Presencial</option><option value="virtual">Virtual</option></select></label><label>Inicio<input name="scheduled_start" type="datetime-local" required></label><label>Finalización<input name="scheduled_end" type="datetime-local" required></label><label id="ania-tutoring-location-label">Lugar<input name="location" maxlength="300" placeholder="Aula, biblioteca u oficina"></label><label id="ania-tutoring-url-label" hidden>Enlace HTTPS<input name="meeting_url" type="url" maxlength="1000" placeholder="https://..."></label><label style="grid-column:1/-1">Objetivo pedagógico<textarea name="objective" rows="2" maxlength="3000" placeholder="Qué aprendizaje se busca fortalecer"></textarea></label><button type="submit" style="grid-column:1/-1">Guardar tutoría</button></form>':'<p class="notice">Este espacio muestra únicamente tutorías permitidas para tu vinculación académica o relación familiar verificada.</p>')+'<hr style="border:0;border-top:1px solid #e6ebf0;margin:22px 0"><h3>Agenda y seguimiento</h3>'+(cards||'<p class="notice">No hay tutorías registradas para el alcance académico de tu cuenta.</p>')+'</section>';
  const form=host.querySelector("#ania-tutoring-form");
  if(form){
   const assignment=form.elements.assignment_id,enrollment=form.elements.enrollment_id,mode=form.elements.session_mode;
   const filterEnrollments=()=>{const a=st.assignments.find(x=>x.id===assignment.value),g=a&&group(a.academic_group_id);[...enrollment.options].forEach(o=>{if(o.value)o.hidden=!a||o.dataset.group!==a.academic_group_id||o.dataset.year!==g?.academic_year_id;});if(enrollment.selectedOptions[0]?.hidden)enrollment.value="";};
   assignment.addEventListener("change",filterEnrollments);
   const toggleMode=()=>{const virtual=mode.value==="virtual";form.querySelector("#ania-tutoring-location-label").hidden=virtual;form.querySelector("#ania-tutoring-url-label").hidden=!virtual;form.elements.location.required=!virtual;form.elements.meeting_url.required=virtual;};
   mode.addEventListener("change",toggleMode);toggleMode();
   form.addEventListener("submit",create);
  }
  host.querySelectorAll("[data-complete]").forEach(b=>b.addEventListener("click",()=>updateStatus(b.dataset.complete,"completed")));
  host.querySelectorAll("[data-cancel]").forEach(b=>b.addEventListener("click",()=>updateStatus(b.dataset.cancel,"cancelled")));
 }
 async function create(event){
  event.preventDefault();if(st.busy)return;st.busy=true;const form=event.currentTarget,button=form.querySelector('button[type="submit"]');button.disabled=true;
  try{
   const fd=new FormData(form),a=st.assignments.find(x=>x.id===String(fd.get("assignment_id"))),en=st.enrollments.find(x=>x.id===String(fd.get("enrollment_id")));
   if(!a||!canManageAssignment(a)||!en)throw Error("Selecciona una asignación autorizada y un estudiante activo.");
   const g=group(a.academic_group_id);if(en.academic_group_id!==a.academic_group_id||en.academic_year_id!==g?.academic_year_id)throw Error("El estudiante no pertenece al grupo y año de esta asignación.");
   const start=new Date(String(fd.get("scheduled_start"))),end=new Date(String(fd.get("scheduled_end")));
   if(!Number.isFinite(start.getTime())||!Number.isFinite(end.getTime())||end<=start)throw Error("Revisa las fechas: la finalización debe ser posterior al inicio.");
   const mode=String(fd.get("session_mode")),url=String(fd.get("meeting_url")||"").trim(),location=String(fd.get("location")||"").trim();
   if(mode==="virtual"&&!/^https:\/\//i.test(url))throw Error("La tutoría virtual requiere un enlace HTTPS.");
   if(mode==="in_person"&&location.length<2)throw Error("Indica el lugar de la tutoría presencial.");
   const payload={institution_id:st.institutionId,assignment_id:a.id,academic_year_id:g.academic_year_id,academic_group_id:a.academic_group_id,subject_id:a.subject_id,enrollment_id:en.id,tutor_membership_id:a.teacher_membership_id,scheduled_start:start.toISOString(),scheduled_end:end.toISOString(),session_mode:mode,location,meeting_url:url,topic:String(fd.get("topic")).trim(),objective:String(fd.get("objective")||"").trim(),created_by:ctx().user.id};
   const {error}=await db().from("ania_tutoring_sessions").insert(payload);if(error)throw error;
   await load();render();message("Tutoría programada y vinculada al estudiante y la asignación docente.");
  }catch(e){message(e.message||"No se pudo programar la tutoría.",true);}finally{st.busy=false;if(button.isConnected)button.disabled=false;}
 }
 async function updateStatus(id,status){
  if(st.busy)return;st.busy=true;
  try{const notes=host.querySelector('[data-session-notes="'+id+'"]')?.value||"",outcome=host.querySelector('[data-session-outcome="'+id+'"]')?.value||"",{error}=await db().from("ania_tutoring_sessions").update({session_status:status,session_notes:notes.trim(),outcome:outcome.trim()}).eq("id",id).eq("institution_id",st.institutionId);if(error)throw error;await load();render();message(status==="completed"?"Tutoría cerrada con seguimiento registrado.":"Tutoría cancelada.");}
  catch(e){message(e.message||"No se pudo actualizar la tutoría.",true);}finally{st.busy=false;}
 }
 async function draw(){
  const c=ctx(),x=snap();if(!c?.ready){host.innerHTML='<section class="panel">Validando sesión…</section>';return;}
  if(!c.user||c.error){host.innerHTML='<section class="panel">Inicia sesión y valida tus permisos para consultar tutorías.</section>';return;}
  if(!x?.activeInstitutionId){host.innerHTML='<section class="panel">Selecciona una institución activa.</section>';return;}
  try{await load();render();}catch(e){host.innerHTML='<div class="notice">'+esc(e.message||"No se pudo cargar la agenda de tutorías.")+'</div>';}
 }
 window.addEventListener("ania:view",e=>{if(e.detail?.view==="tutorias")draw();});
 window.addEventListener("ania:authorization",()=>{if(document.querySelector('.navitem.active[data-view="tutorias"]'))draw();});
 window.addEventListener("ania:core:institution-context",()=>{if(document.querySelector('.navitem.active[data-view="tutorias"]'))draw();});
 if(document.querySelector('.navitem.active[data-view="tutorias"]'))draw();
})();
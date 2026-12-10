/* ANIA · actividades, tareas y entregas de estudiantes. */
(() => {
 "use strict";
 const host=document.getElementById("ania-workspace");if(!host)return;
 const state={institutionId:null,membershipId:null,assignments:[],groups:[],subjects:[],activities:[],enrollments:[],students:[],submissions:[],selected:null,busy:false,studentEnrollment:null};
 const db=()=>window.ANIA_SUPABASE,auth=()=>window.ANIA_AUTH_CONTEXT,snap=()=>window.ANIA_CORE?.context.getSnapshot(),roles=()=>auth()?.roles||[];
 const teacher=()=>roles().includes("teacher"),student=()=>roles().includes("student"),manager=()=>roles().some(r=>["platform_admin","institution_admin","academic_coordinator"].includes(r));
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const note=(s,bad=false)=>{const n=host.querySelector("#ania-activity-message");if(n)n.innerHTML='<p role="status" style="font-size:12px;color:'+(bad?"#a33b35":"#24745b")+'">'+esc(s)+'</p>';};
 const dateTime=v=>v?new Date(v).toLocaleString("es-CO",{dateStyle:"medium",timeStyle:"short"}):"Sin fecha límite";
 async function load(){
  const ctx=auth(),x=snap();if(!db()||!ctx?.user||!x?.activeInstitutionId)throw new Error("Inicia sesión y selecciona una institución.");
  state.institutionId=x.activeInstitutionId;state.membershipId=(x.memberships||[]).find(m=>m.institution_id===state.institutionId&&m.user_id===ctx.user.id)?.id||null;
  const offline=window.ANIA_OFFLINE,key="activities:bundle:"+state.institutionId;
  if(!navigator.onLine){
   const cached=await offline?.cacheGet(ctx.user.id,key);if(!cached)throw new Error("No hay actividades guardadas para este dispositivo. Conéctate y abre el módulo antes de trabajar sin internet.");
   state.assignments=cached.assignments||[];state.groups=cached.groups||[];state.subjects=cached.subjects||[];state.activities=cached.activities||[];state.enrollments=cached.enrollments||[];state.submissions=cached.submissions||[];
  }else{
   const [ar,gr,sr,act]=await Promise.all([
    db().from("ania_teacher_assignments").select("id,teacher_membership_id,academic_group_id,subject_id,assignment_status").eq("institution_id",state.institutionId).eq("assignment_status","active"),
    db().from("ania_academic_groups").select("id,name,academic_year_id").eq("institution_id",state.institutionId),
    db().from("ania_subjects").select("id,name").eq("institution_id",state.institutionId),
    db().from("ania_learning_activities").select("id,institution_id,assignment_id,academic_group_id,academic_year_id,subject_id,teacher_membership_id,activity_type,title,instructions,due_at,max_score,activity_status,created_at").eq("institution_id",state.institutionId).order("created_at",{ascending:false})
   ]);
   for(const q of [ar,gr,sr,act])if(q.error)throw q.error;
   state.assignments=ar.data||[];state.groups=gr.data||[];state.subjects=sr.data||[];state.activities=act.data||[];state.enrollments=[];state.submissions=[];
   if(student()){
    const link=await db().from("ania_student_membership_links").select("student_id").eq("institution_id",state.institutionId).eq("link_status","active").not("verified_at","is",null).maybeSingle();
    if(link.error)throw link.error;if(!link.data)throw new Error("Tu cuenta aún no tiene una ficha estudiantil verificada.");
    const er=await db().from("ania_enrollments").select("id,student_id,academic_year_id,academic_group_id,enrollment_status").eq("institution_id",state.institutionId).eq("student_id",link.data.student_id).eq("enrollment_status","active");
    if(er.error)throw er.error;state.enrollments=er.data||[];
    const sub=await db().from("ania_activity_submissions").select("id,activity_id,enrollment_id,content,submission_status,submitted_at,score,feedback,graded_at").eq("institution_id",state.institutionId).eq("student_user_id",ctx.user.id);
    if(sub.error)throw sub.error;state.submissions=sub.data||[];
   }
   try{await offline?.cachePut(ctx.user.id,key,{assignments:state.assignments,groups:state.groups,subjects:state.subjects,activities:state.activities,enrollments:state.enrollments,submissions:state.submissions});}catch(cacheError){console.warn("ANIA: no se pudo guardar la caché de actividades",cacheError);}
  }
  if(student()&&offline?.pendingActivitySubmissions){
   const pending=await offline.pendingActivitySubmissions(ctx.user.id);
   for(const p of pending){const existing=state.submissions.find(s=>s.activity_id===p.activity_id&&s.enrollment_id===p.enrollment_id);if(existing){existing.content=p.content;existing.offline_pending=true;}else state.submissions.push({...p,id:"offline:"+p.queueId,submission_status:"submitted",score:null,feedback:null,offline_pending:true});}
  }
  if(state.selected&&!state.activities.some(a=>a.id===state.selected))state.selected=null;
  if(state.selected&&(teacher()||manager()))await loadRoster();
 }
 const group=id=>state.groups.find(x=>x.id===id),subject=id=>state.subjects.find(x=>x.id===id);
 const assignmentLabel=a=>(subject(a.subject_id)?.name||"Asignatura")+" · "+(group(a.academic_group_id)?.name||"Grupo");
 function ownAssignments(){return state.assignments.filter(a=>manager()||a.teacher_membership_id===state.membershipId);}
 async function loadRoster(){
  const a=state.activities.find(x=>x.id===state.selected);if(!a)return;
  const owner=auth()?.user?.id,key="activities:roster:"+state.institutionId+":"+a.id,offline=window.ANIA_OFFLINE;
  if(!navigator.onLine){
   const cached=await offline?.cacheGet(owner,key);if(!cached)throw new Error("No hay lista de estudiantes guardada para esta actividad. Conéctate para cargarla primero.");
   state.enrollments=cached.enrollments||[];state.students=cached.students||[];state.submissions=cached.submissions||[];return;
  }
  const [er,sr,sr2]=await Promise.all([
   db().from("ania_enrollments").select("id,student_id,enrollment_status").eq("institution_id",state.institutionId).eq("academic_year_id",a.academic_year_id).eq("academic_group_id",a.academic_group_id).eq("enrollment_status","active"),
   db().from("ania_students").select("id,first_names,last_names,student_code").eq("institution_id",state.institutionId).eq("student_status","active").order("last_names"),
   db().from("ania_activity_submissions").select("id,enrollment_id,student_user_id,content,submission_status,submitted_at,score,feedback,graded_at").eq("institution_id",state.institutionId).eq("activity_id",a.id)
  ]);
  for(const q of [er,sr,sr2])if(q.error)throw q.error;state.enrollments=er.data||[];state.students=sr.data||[];state.submissions=sr2.data||[];
  try{await offline?.cachePut(owner,key,{enrollments:state.enrollments,students:state.students,submissions:state.submissions});}catch(cacheError){console.warn("ANIA: no se pudo guardar la lista de entregas",cacheError);}
 }
function renderSubmissionContent(r){let data;try{data=JSON.parse(r.content);}catch(_){return renderSubmissionContent(r);}if(data?.format!=="ania-lab-report-v1")return esc(r.content);const p=data.practice||{},sim=data.simulation||{},work=data.studentWork||{},reading=sim.reading||{};return '<div style="border-left:3px solid #35a8a0;padding:8px 10px;background:#f4faf9;border-radius:7px;margin:8px 0"><strong style="font-size:12px;color:#173b57">Informe de laboratorio · '+esc(p.title||"Práctica")+'</strong><div style="font-size:11px;color:#68798a">'+esc(p.subject||"")+' · Grado '+esc(p.grade||"")+'</div><p style="font-size:12px;margin:7px 0"><strong>'+esc(reading.label||"Lectura")+' :</strong> '+esc(reading.value||"")+'</p>'+(reading.detail?'<p style="font-size:11px;margin:4px 0;color:#53697b">'+esc(reading.detail)+'</p>':'')+'<p style="font-size:12px;margin:7px 0"><strong>Observación:</strong> '+esc(work.observation||"")+'</p><p style="font-size:12px;margin:7px 0"><strong>Conclusión:</strong> '+esc(work.conclusion||"")+'</p><details style="font-size:11px;color:#53697b"><summary>Ver procedimiento e instrumentos</summary><p>Instrumentos: '+esc((sim.tools||[]).join(", ")||"No registrados")+'</p><p>Materiales: '+esc((sim.materials||[]).join(", ")||"No registrados")+'</p><ol>'+((sim.procedure||[]).map(x=>'<li>'+esc(x.step)+' · '+(x.completed?"Completado":"Pendiente")+'</li>').join(""))+'</ol></details></div>';}
 function render(){
  const mine=ownAssignments(),canManage=teacher()||manager();
  const activityCards=state.activities.map(a=>{const g=group(a.academic_group_id),s=subject(a.subject_id),editable=canManage&&(manager()||a.teacher_membership_id===state.membershipId),mineSub=student()?state.submissions.find(x=>x.activity_id===a.id&&state.enrollments.some(e=>e.id===x.enrollment_id)):null;return '<article style="border:1px solid #e4eaf0;border-radius:10px;padding:13px"><div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start"><strong>'+esc(a.title)+'</strong><span class="status">'+esc(({draft:"Borrador",published:"Publicada",closed:"Cerrada"})[a.activity_status]||a.activity_status)+'</span></div><div style="font-size:11px;color:#68798a;margin-top:4px">'+esc((s?.name||"Asignatura")+" · "+(g?.name||"Grupo")+" · "+({task:"Tarea",workshop:"Taller",lab:"Laboratorio",project:"Proyecto",reading:"Lectura",other:"Otra"}[a.activity_type]||a.activity_type))+' · Entrega: '+esc(dateTime(a.due_at))+'</div><p style="font-size:12px;color:#53697b;white-space:pre-wrap;margin:8px 0">'+esc(a.instructions)+'</p>'+(student()?'<div style="border-top:1px solid #edf1f4;padding-top:10px">'+(mineSub?'<span class="status">'+esc((mineSub.offline_pending?(mineSub.lastError?"Error de sincronización":"Pendiente de sincronización"):({draft:"Borrador",submitted:"Entregada",graded:"Calificada"})[mineSub.submission_status]||mineSub.submission_status))+'</span>'+(mineSub.offline_pending&&mineSub.lastError?'<p style="font-size:11px;color:#a33b35">No se pudo sincronizar: '+esc(mineSub.lastError)+'</p>':"")+(mineSub.score!==null?'<strong style="margin-left:8px">'+Number(mineSub.score).toFixed(2)+' / '+Number(a.max_score||0).toFixed(2)+'</strong>':'')+(mineSub.feedback?'<p style="font-size:12px;color:#53697b">Retroalimentación: '+esc(mineSub.feedback)+'</p>':''):'<span class="status">Sin entregar</span>')+(a.activity_status==="published"&&(!a.due_at||new Date(a.due_at).getTime()>=Date.now())&&(!mineSub||mineSub.submission_status!=="graded")?'<form data-submit-activity="'+esc(a.id)+'" style="display:grid;gap:8px;margin-top:9px"><textarea name="content" rows="3" maxlength="12000" required placeholder="Escribe tu respuesta o evidencia">'+esc(mineSub?.content||"")+'</textarea><button type="submit" style="border:0;border-radius:7px;background:#153a5b;color:#fff;padding:9px">Enviar entrega</button></form>':'')+'</div>':'')+(editable?'<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">'+(a.activity_status==="draft"?'<button type="button" data-publish="'+esc(a.id)+'" style="border:0;background:#1c6c68;color:#fff;border-radius:7px;padding:7px 10px">Publicar</button>':'')+(a.activity_status==="published"?'<button type="button" data-close="'+esc(a.id)+'" style="border:1px solid #dce5ec;background:#fff;border-radius:7px;padding:7px 10px">Cerrar</button>':'')+'<button type="button" data-review="'+esc(a.id)+'" style="border:1px solid #dce5ec;background:#fff;border-radius:7px;padding:7px 10px">Ver entregas</button></div>':'')+'</article>';}).join("");
  const assignmentOptions=mine.map(a=>'<option value="'+esc(a.id)+'">'+esc(assignmentLabel(a))+'</option>').join("");
  const chosen=state.activities.find(a=>a.id===state.selected);
  const submissions=chosen?state.enrollments.map(e=>{const s=state.students.find(x=>x.id===e.student_id),r=state.submissions.find(x=>x.enrollment_id===e.id);return '<article style="border:1px solid #e4eaf0;border-radius:9px;padding:11px"><div style="display:flex;justify-content:space-between;gap:8px"><strong style="font-size:13px">'+esc(s?s.last_names+", "+s.first_names:"Estudiante")+'</strong><span class="status">'+esc(r?({draft:"Borrador",submitted:"Entregada",graded:"Calificada"})[r.submission_status]:"Pendiente")+'</span></div>'+(r?'<p style="font-size:12px;white-space:pre-wrap;color:#53697b">'+esc(r.content)+'</p>'+(teacher()||manager()?'<form data-grade-submission="'+esc(r.id)+'" style="display:grid;grid-template-columns:110px minmax(150px,1fr) auto;gap:8px"><input name="score" type="number" min="0" max="'+esc(chosen.max_score||100000)+'" step="0.01" value="'+(r.score===null?"":esc(r.score))+'" placeholder="Nota" required><input name="feedback" maxlength="8000" value="'+esc(r.feedback||"")+'" placeholder="Retroalimentación"><button type="submit" style="border:0;border-radius:7px;background:#153a5b;color:#fff;padding:8px">Calificar</button></form>':''):'<p style="font-size:12px;color:#68798a">No se ha recibido una entrega.</p>')+'</article>';}).join(""):"";
  host.innerHTML='<div class="sectionhead" style="margin-top:25px"><h3>Actividades y entregas</h3><span>Tareas, talleres y proyectos por grupo</span></div><section class="panel" style="padding:20px"><div id="ania-activity-message"></div>'+
   (canManage&&mine.length?'<h3 style="margin:3px 0 12px">Crear actividad</h3><form id="ania-activity-form" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px"><label class="ania-field">Asignación docente<select name="assignment_id" required><option value="">Selecciona grupo y asignatura</option>'+assignmentOptions+'</select></label><label class="ania-field">Tipo<select name="activity_type"><option value="task">Tarea</option><option value="workshop">Taller</option><option value="lab">Laboratorio</option><option value="project">Proyecto</option><option value="reading">Lectura</option><option value="other">Otra</option></select></label><label class="ania-field">Título<input name="title" maxlength="180" required></label><label class="ania-field">Fecha límite<input name="due_at" type="datetime-local"></label><label class="ania-field">Puntaje máximo (opcional)<input name="max_score" type="number" min="0.01" max="100000" step="0.01" required></label><label class="ania-field" style="grid-column:1/-1">Instrucciones<textarea name="instructions" rows="3" maxlength="12000" required></textarea></label><button type="submit" style="grid-column:1/-1;border:0;border-radius:8px;background:#153a5b;color:#fff;padding:11px;font-weight:700">Guardar borrador</button></form>':'')+
   '<div class="sectionhead" style="margin:22px 0 10px"><h3>'+(student()?"Actividades asignadas":"Actividades registradas")+'</h3><span>'+state.activities.length+' actividades visibles</span></div><div style="display:grid;gap:9px">'+(activityCards||'<p style="font-size:13px;color:#68798a">No hay actividades disponibles.</p>')+'</div>'+
   (chosen&&!student()?'<div style="border-top:1px solid #e4eaf0;margin-top:20px;padding-top:16px"><h3>Entregas · '+esc(chosen.title)+'</h3><div style="display:grid;gap:8px">'+(submissions||'<p style="font-size:12px;color:#68798a">No hay estudiantes matriculados en este grupo.</p>')+'</div></div>':'')+
   '</section><p class="notice">Las entregas quedan asociadas a la matrícula activa. Las entregas offline se guardan cifradas y permanecen pendientes hasta que el servidor confirme la sincronización. Los archivos adjuntos aún no están habilitados.</p>';
  host.querySelector("#ania-activity-form")?.addEventListener("submit",create);
  host.querySelectorAll("[data-publish]").forEach(b=>b.addEventListener("click",()=>setStatus(b.dataset.publish,"published")));
  host.querySelectorAll("[data-close]").forEach(b=>b.addEventListener("click",()=>setStatus(b.dataset.close,"closed")));
  host.querySelectorAll("[data-review]").forEach(b=>b.addEventListener("click",async()=>{state.selected=b.dataset.review;try{await loadRoster();render();}catch(e){note(e.message,true);}}));
  host.querySelectorAll("[data-submit-activity]").forEach(f=>f.addEventListener("submit",submitActivity));
  host.querySelectorAll("[data-grade-submission]").forEach(f=>f.addEventListener("submit",gradeSubmission));
 }
 async function create(e){
  e.preventDefault();if(state.busy)return;state.busy=true;const f=e.currentTarget,b=f.querySelector("button");b.disabled=true;b.textContent="Guardando…";
  try{
   const fd=new FormData(f),a=state.assignments.find(x=>x.id===String(fd.get("assignment_id"))),g=a&&group(a.academic_group_id);if(!a||!g)throw new Error("La asignación seleccionada no está disponible.");
   const due=String(fd.get("due_at")||"");const score=String(fd.get("max_score")||"");
   const payload={institution_id:state.institutionId,assignment_id:a.id,academic_group_id:a.academic_group_id,academic_year_id:g.academic_year_id,subject_id:a.subject_id,teacher_membership_id:a.teacher_membership_id,activity_type:String(fd.get("activity_type")),title:String(fd.get("title")).trim(),instructions:String(fd.get("instructions")).trim(),due_at:due?new Date(due).toISOString():null,max_score:score?Number(score):null,activity_status:"draft"};
   const {error}=await db().from("ania_learning_activities").insert(payload);if(error)throw error;await load();render();note("Actividad guardada como borrador.");
  }catch(err){note(err.message||"No se pudo guardar la actividad.",true);}finally{state.busy=false;}
 }
 async function setStatus(id,status){
  const {error}=await db().from("ania_learning_activities").update({activity_status:status}).eq("id",id);
  if(error){note(error.message,true);return;}await load();render();note(status==="published"?"Actividad publicada.":"Actividad cerrada.");
 }
 async function queueOfflineSubmission(payload){
  const queueId=await window.ANIA_OFFLINE.enqueueActivitySubmission(auth().user.id,payload);
  const local={...payload,id:"offline:"+queueId,offline_pending:true,score:null,feedback:null};
  state.submissions=state.submissions.filter(x=>!(x.activity_id===payload.activity_id&&x.enrollment_id===payload.enrollment_id));state.submissions.push(local);
  await window.ANIA_OFFLINE.cachePut(auth().user.id,"activities:bundle:"+state.institutionId,{assignments:state.assignments,groups:state.groups,subjects:state.subjects,activities:state.activities,enrollments:state.enrollments,submissions:state.submissions});
  render();note("Respuesta guardada en este dispositivo. Queda pendiente de sincronización y no se considera entregada oficialmente hasta que el servidor la confirme.");
 }
 async function submitActivity(e){
  e.preventDefault();
  const form=e.currentTarget,id=form.dataset.submitActivity,a=state.activities.find(x=>x.id===id),enrollment=state.enrollments.find(x=>x.academic_group_id===a?.academic_group_id&&x.academic_year_id===a?.academic_year_id);
  if(!enrollment){note("No se encontró una matrícula activa para esta actividad.",true);return;}
  const content=String(new FormData(form).get("content")||"").trim();if(!content){note("Escribe tu respuesta antes de enviar.",true);return;}
  const existing=state.submissions.find(x=>x.activity_id===id&&x.enrollment_id===enrollment.id);
  const payload={institution_id:state.institutionId,activity_id:id,enrollment_id:enrollment.id,academic_group_id:a.academic_group_id,academic_year_id:a.academic_year_id,student_user_id:auth().user.id,content,submission_status:"submitted",submitted_at:new Date().toISOString()};
  if(!navigator.onLine){try{await queueOfflineSubmission(payload);}catch(err){note(err.message||"No se pudo guardar la entrega offline.",true);}return;}
  const q=existing?.offline_pending
   ?await db().from("ania_activity_submissions").upsert(payload,{onConflict:"activity_id,enrollment_id"})
   :existing?await db().from("ania_activity_submissions").update({content,submission_status:"submitted",submitted_at:new Date().toISOString()}).eq("id",existing.id)
   :await db().from("ania_activity_submissions").insert(payload);
  if(q.error){if(/fetch|network|timeout|offline/i.test(String(q.error.message||""))){try{await queueOfflineSubmission(payload);return;}catch(err){note(err.message||"No se pudo guardar la entrega offline.",true);return;}}note(q.error.message,true);return;}await load();render();note("Entrega enviada correctamente.");
 }
 async function gradeSubmission(e){
  e.preventDefault();const form=e.currentTarget,id=form.dataset.gradeSubmission,fd=new FormData(form),score=Number(fd.get("score")),feedback=String(fd.get("feedback")||"").trim();
  const submission=state.submissions.find(x=>x.id===id);if(!submission)return;
  const {error}=await db().from("ania_activity_submissions").update({score,feedback:feedback||null,submission_status:"graded",graded_by:auth().user.id,graded_at:new Date().toISOString()}).eq("id",id);
  if(error){note(error.message,true);return;}await load();if(state.selected)await loadRoster();render();note("Entrega calificada.");
 }
 async function draw(){
  const c=auth(),x=snap();if(!c?.ready){host.innerHTML='<div class="notice">Validando sesión…</div>';return;}
  if(!c.user){host.innerHTML='<div class="notice">Inicia sesión para acceder a las actividades.</div>';return;}
  if(c.error){host.innerHTML='<div class="notice">No se pudieron validar tus permisos.</div>';return;}
  if(!roles().some(r=>["platform_admin","institution_admin","academic_coordinator","teacher","student"].includes(r))){host.innerHTML='<div class="notice">Tu rol no tiene acceso a las actividades.</div>';return;}
  if(!x?.activeInstitutionId){host.innerHTML='<div class="notice">Selecciona una institución.</div>';return;}
  try{await load();render();}catch(e){
   const networkError=/fetch|network|timeout|offline/i.test(String(e.message||""));
   const cached=networkError?await window.ANIA_OFFLINE?.cacheGet(c.user.id,"activities:bundle:"+x.activeInstitutionId):null;
   if(cached){
    state.institutionId=x.activeInstitutionId;state.assignments=cached.assignments||[];state.groups=cached.groups||[];state.subjects=cached.subjects||[];state.activities=cached.activities||[];state.enrollments=cached.enrollments||[];state.submissions=cached.submissions||[];
    const pending=student()?await window.ANIA_OFFLINE?.pendingActivitySubmissions(c.user.id)||[]:[];
    for(const p of pending){const existing=state.submissions.find(s=>s.activity_id===p.activity_id&&s.enrollment_id===p.enrollment_id);if(existing){existing.content=p.content;existing.offline_pending=true;existing.lastError=p.lastError;}else state.submissions.push({...p,id:"offline:"+p.queueId,submission_status:"submitted",score:null,feedback:null});}
    render();note("Conexión no disponible: se muestran datos cifrados guardados previamente. Las entregas nuevas quedarán pendientes de sincronización.");return;
   }
   host.innerHTML='<div class="notice">'+esc(e.message||"No se pudieron cargar las actividades.")+'</div>';
  }
 }
 window.addEventListener("ania:view",e=>{if(e.detail?.view==="actividades")draw();});
 window.addEventListener("ania:authorization",()=>{if(document.querySelector('.navitem.active[data-view="actividades"]'))draw();});
 window.addEventListener("ania:core:institution-context",()=>{if(document.querySelector('.navitem.active[data-view="actividades"]'))draw();});
 if(document.querySelector('.navitem.active[data-view="actividades"]'))draw();
})();
/* ANIA · planes de mejoramiento académico por vinculación académica y asignación. */
(() => {
 "use strict";
 const host=document.getElementById("ania-workspace");if(!host)return;
 const state={institutionId:null,myMembershipId:null,plans:[],enrollments:[],students:[],groups:[],subjects:[],assignments:[],busy:false};
 const db=()=>window.ANIA_SUPABASE,auth=()=>window.ANIA_AUTH_CONTEXT,snap=()=>window.ANIA_CORE?.context.getSnapshot();
 const roles=()=>auth()?.roles||[];
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const labels={draft:"Borrador",active:"Activo",monitoring:"En seguimiento",completed:"Completado",closed:"Cerrado"};
 const note=(s,bad=false)=>{const n=host.querySelector("#ania-improve-message");if(n)n.innerHTML='<p role="status" style="font-size:12px;color:'+(bad?"#a33b35":"#24745b")+'">'+esc(s)+'</p>';};
 async function load(){
  const c=auth(),x=snap();if(!db()||!c?.user||!x?.activeInstitutionId)throw new Error("Inicia sesión y selecciona una institución.");
  state.institutionId=x.activeInstitutionId;
  state.myMembershipId=(x.memberships||[]).find(m=>m.institution_id===state.institutionId&&m.user_id===c.user.id)?.id||null;
  const qs=await Promise.all([
   db().from("ania_student_improvement_plans").select("id,enrollment_id,student_id,academic_group_id,academic_year_id,subject_id,assignment_id,title,learning_goal,strengths,improvement_needs,action_plan,evidence_of_progress,starts_on,review_on,ends_on,plan_status,created_by").eq("institution_id",state.institutionId).order("created_at",{ascending:false}).limit(150),
   db().from("ania_enrollments").select("id,student_id,academic_group_id,academic_year_id,enrollment_status").eq("institution_id",state.institutionId).eq("enrollment_status","active"),
   db().from("ania_students").select("id,first_names,last_names,student_code").eq("institution_id",state.institutionId).eq("student_status","active"),
   db().from("ania_academic_groups").select("id,name,academic_year_id").eq("institution_id",state.institutionId),
   db().from("ania_subjects").select("id,name").eq("institution_id",state.institutionId),
   db().from("ania_teacher_assignments").select("id,academic_group_id,subject_id,teacher_membership_id").eq("institution_id",state.institutionId).eq("assignment_status","active")
  ]);
  for(const q of qs)if(q.error)throw q.error;
  [state.plans,state.enrollments,state.students,state.groups,state.subjects,state.assignments]=qs.map(q=>q.data||[]);
 }
 const group=id=>state.groups.find(x=>x.id===id)?.name||"Grupo";
 const subject=id=>state.subjects.find(x=>x.id===id)?.name||"Asignatura";
 const student=id=>{const s=state.students.find(x=>x.id===id);return s?[s.first_names,s.last_names].filter(Boolean).join(" ")+" · "+(s.student_code||"Sin código"):"Estudiante";};
 function render(){
  const enrollmentOptions=state.enrollments.map(e=>'<option value="'+esc(e.id)+'">'+esc(student(e.student_id))+' — '+esc(group(e.academic_group_id))+'</option>').join("");
  const assignmentOptions=state.assignments.filter(a=>roles().includes("teacher")&&a.teacher_membership_id===state.myMembershipId).map(a=>'<option value="'+esc(a.id)+'">'+esc(group(a.academic_group_id)+" · "+subject(a.subject_id))+'</option>').join("");
  const cards=state.plans.map(p=>{
   const canManage=manager()||(roles().includes("teacher")&&state.assignments.some(a=>a.id===p.assignment_id&&a.teacher_membership_id===state.myMembershipId));
   return '<article style="border:1px solid #e4eaf0;border-radius:11px;padding:15px;display:grid;gap:7px"><div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap"><strong>'+esc(p.title)+'</strong><span class="status">'+esc(labels[p.plan_status]||p.plan_status)+'</span></div><div style="font-size:12px;color:#68798a">'+esc(student(p.student_id))+' · '+esc(group(p.academic_group_id))+' · '+esc(subject(p.subject_id))+'</div><p style="font-size:13px;margin:3px 0"><strong>Meta:</strong> '+esc(p.learning_goal)+'</p><p style="font-size:13px;margin:0"><strong>Necesidades:</strong> '+esc(p.improvement_needs)+'</p><p style="font-size:13px;margin:0"><strong>Acciones:</strong> '+esc(p.action_plan)+'</p><div style="font-size:11px;color:#68798a">Inicio: '+esc(p.starts_on)+(p.review_on?" · Revisión: "+esc(p.review_on):"")+(p.ends_on?" · Cierre previsto: "+esc(p.ends_on):"")+'</div>'+(canManage&&p.plan_status!=="completed"&&p.plan_status!=="closed"?'<div style="display:flex;gap:8px;flex-wrap:wrap"><button data-status="'+esc(p.id)+'|monitoring" style="border:1px solid #dce5ec;background:white;border-radius:8px;padding:7px 10px;font-size:11px">En seguimiento</button><button data-status="'+esc(p.id)+'|completed" style="border:1px solid #dce5ec;background:white;border-radius:8px;padding:7px 10px;font-size:11px">Completar</button></div>':'');
  }).join("");
  host.innerHTML='<div class="sectionhead" style="margin-top:25px"><h3>Planes de mejoramiento</h3><span>Metas, acciones, evidencias y seguimiento</span></div><section class="panel" style="padding:20px"><div id="ania-improve-message"></div>'+(roles().includes("teacher")&&state.myMembershipId&&state.assignments.some(a=>a.teacher_membership_id===state.myMembershipId)&&state.enrollments.length?'<h3 style="margin:2px 0 12px">Crear plan individual</h3><form id="ania-improve-form" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px"><label class="ania-field" style="grid-column:1/-1">Estudiante y vinculación académica<select name="enrollment_id" required><option value="">Selecciona estudiante</option>'+enrollmentOptions+'</select></label><label class="ania-field">Asignación académica<select name="assignment_id" required><option value="">Selecciona asignación</option>'+assignmentOptions+'</select></label><label class="ania-field">Título del plan<input name="title" required minlength="3" maxlength="180"></label><label class="ania-field">Fecha de inicio<input name="starts_on" type="date" required value="'+new Date().toISOString().slice(0,10)+'"></label><label class="ania-field">Fecha de revisión<input name="review_on" type="date"></label><label class="ania-field">Fecha de cierre prevista<input name="ends_on" type="date"></label><label class="ania-field" style="grid-column:1/-1">Meta de aprendizaje<textarea name="learning_goal" required minlength="3" maxlength="8000" rows="2"></textarea></label><label class="ania-field" style="grid-column:1/-1">Fortalezas identificadas<textarea name="strengths" maxlength="4000" rows="2"></textarea></label><label class="ania-field" style="grid-column:1/-1">Necesidades de mejoramiento<textarea name="improvement_needs" required minlength="3" maxlength="8000" rows="2"></textarea></label><label class="ania-field" style="grid-column:1/-1">Acciones y estrategias<textarea name="action_plan" required minlength="3" maxlength="12000" rows="3"></textarea></label><button type="submit" style="grid-column:1/-1;border:0;border-radius:8px;background:#153a5b;color:white;padding:11px;font-weight:700">Guardar plan</button></form>':'<p class="notice">Se requieren vinculaciones académicas activas y asignaciones docentes activas para crear planes.</p>')+'<div class="sectionhead" style="margin:25px 0 12px"><h3>Planes registrados</h3><span>'+state.plans.length+' visibles</span></div><div style="display:grid;gap:10px">'+(cards||'<p style="font-size:13px;color:#68798a">No hay planes de mejoramiento registrados.</p>')+'</div></section><p class="notice">Los planes están vinculados a una vinculación académica, grupo, año y asignación docente. La base de datos limita la consulta y los cambios a los permisos de institución o asignación.</p>';
  host.querySelector("#ania-improve-form")?.addEventListener("submit",create);
  host.querySelectorAll("[data-status]").forEach(b=>b.addEventListener("click",()=>changeStatus(b.dataset.status)));
 }
 const manager=()=>["platform_admin","institution_admin","academic_coordinator"].some(r=>(auth()?.roles||[]).includes(r));
 async function create(e){
  e.preventDefault();if(state.busy)return;state.busy=true;const form=e.currentTarget,button=form.querySelector('button[type="submit"]');button.disabled=true;
  try{
   const fd=new FormData(form),en=state.enrollments.find(x=>x.id===String(fd.get("enrollment_id"))),a=state.assignments.find(x=>x.id===String(fd.get("assignment_id")));
   if(!en||!a)throw new Error("Selecciona una vinculación académica y una asignación válidas.");
   if(!roles().includes("teacher")||a.teacher_membership_id!==state.myMembershipId)throw new Error("Solo puedes crear planes desde una asignación docente propia.");
   if(en.academic_group_id!==a.academic_group_id||en.academic_year_id!==state.groups.find(g=>g.id===a.academic_group_id)?.academic_year_id)throw new Error("La asignación debe corresponder al grupo y año lectivo del estudiante.");
   const start=String(fd.get("starts_on")),review=String(fd.get("review_on")||""),end=String(fd.get("ends_on")||"");
   if((review&&review<start)||(end&&end<start))throw new Error("Las fechas de revisión y cierre deben ser posteriores al inicio.");
   const payload={institution_id:state.institutionId,enrollment_id:en.id,student_id:en.student_id,academic_group_id:en.academic_group_id,academic_year_id:en.academic_year_id,subject_id:a.subject_id,assignment_id:a.id,title:String(fd.get("title")).trim(),learning_goal:String(fd.get("learning_goal")).trim(),strengths:String(fd.get("strengths")||"").trim(),improvement_needs:String(fd.get("improvement_needs")).trim(),action_plan:String(fd.get("action_plan")).trim(),starts_on:start,review_on:review||null,ends_on:end||null,plan_status:"draft"};
   const {error}=await db().from("ania_student_improvement_plans").insert(payload);if(error)throw error;await load();render();note("Plan de mejoramiento guardado.");
  }catch(err){note(err.message||"No se pudo guardar el plan.",true);}finally{state.busy=false;button.disabled=false;}
 }
 async function changeStatus(value){
  const [id,status]=value.split("|");if(!["monitoring","completed"].includes(status)||state.busy)return;const plan=state.plans.find(p=>p.id===id);const own=roles().includes("teacher")&&state.assignments.some(a=>a.id===plan?.assignment_id&&a.teacher_membership_id===state.myMembershipId);if(!manager()&&!own){note("No tienes permiso para actualizar este plan.",true);return;}state.busy=true;
  try{const {error}=await db().from("ania_student_improvement_plans").update({plan_status:status}).eq("id",id).eq("institution_id",state.institutionId);if(error)throw error;await load();render();note("Estado del plan actualizado.");}
  catch(err){note(err.message||"No se pudo actualizar el plan.",true);}finally{state.busy=false;}
 }
 async function draw(){
  const c=auth(),x=snap();if(!c?.ready){host.innerHTML='<div class="notice">Validando sesión…</div>';return;}
  if(!c.user){host.innerHTML='<div class="notice">Inicia sesión para consultar planes de mejoramiento.</div>';return;}
  if(c.error){host.innerHTML='<div class="notice">No se pudieron validar tus permisos.</div>';return;}
  if(!["platform_admin","institution_admin","academic_coordinator","teacher"].some(r=>(c.roles||[]).includes(r))){host.innerHTML='<div class="notice">Tu rol no tiene acceso a planes de mejoramiento.</div>';return;}
  if(!x?.activeInstitutionId){host.innerHTML='<div class="notice">Selecciona una institución activa.</div>';return;}
  try{await load();render();}catch(e){host.innerHTML='<div class="notice">'+esc(e.message||"No se pudieron cargar los planes.")+'</div>';}
 }
 window.addEventListener("ania:view",e=>{if(e.detail?.view==="mejoramiento")draw();});
 window.addEventListener("ania:authorization",()=>{if(document.querySelector('.navitem.active[data-view="mejoramiento"]'))draw();});
 window.addEventListener("ania:core:institution-context",()=>{if(document.querySelector('.navitem.active[data-view="mejoramiento"]'))draw();});
 if(document.querySelector('.navitem.active[data-view="mejoramiento"]'))draw();
})();
/* ANIA · metas personales de estudio del estudiante. */
(() => {
 "use strict";
 const host=document.getElementById("ania-workspace");if(!host)return;
 const state={institutionId:null,enrollments:[],students:[],subjects:[],goals:[],busy:false};
 const db=()=>window.ANIA_SUPABASE,auth=()=>window.ANIA_AUTH_CONTEXT,snap=()=>window.ANIA_CORE?.context.getSnapshot();
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const msg=(s,bad=false)=>{const n=host.querySelector("#ania-study-message");if(n)n.innerHTML='<p role="status" style="font-size:12px;color:'+(bad?"#a33b35":"#24745b")+'">'+esc(s)+'</p>';};
 const currentStudent=()=>state.students[0];
 const subjectName=id=>state.subjects.find(x=>x.id===id)?.name||"Meta general";
 async function load(){
  const c=auth(),x=snap();if(!db()||!c?.user||!x?.activeInstitutionId)throw new Error("Inicia sesión y selecciona una institución.");
  state.institutionId=x.activeInstitutionId;
  const [en,st,su,go]=await Promise.all([
   db().from("ania_enrollments").select("id,student_id,academic_group_id,academic_year_id,enrollment_status").eq("institution_id",state.institutionId).eq("enrollment_status","active"),
   db().from("ania_students").select("id,first_names,last_names").eq("institution_id",state.institutionId),
   db().from("ania_subjects").select("id,name").eq("institution_id",state.institutionId).eq("status","active"),
   db().from("ania_student_study_goals").select("id,enrollment_id,student_id,academic_group_id,academic_year_id,subject_id,title,goal_description,target_date,goal_status,completed_at,created_at").eq("institution_id",state.institutionId).order("created_at",{ascending:false})
  ]);
  for(const q of [en,st,su,go])if(q.error)throw q.error;
  state.enrollments=en.data||[];state.students=st.data||[];state.subjects=su.data||[];state.goals=go.data||[];
  if(!state.enrollments.length)throw new Error("Tu cuenta todavía no tiene una vinculación académica activa vinculada en esta institución.");
  const allowedIds=new Set(state.enrollments.map(e=>e.student_id));
  state.students=state.students.filter(s=>allowedIds.has(s.id));
  if(!state.students.length)throw new Error("No se pudo cargar tu ficha de estudiante vinculada.");
  state.goals=state.goals.filter(g=>allowedIds.has(g.student_id));
 }
 function render(){
  const student=state.students[0],enrollments=state.enrollments.filter(e=>e.student_id===student.id);
  const goals=state.goals.filter(g=>g.student_id===student.id);
  const active=goals.filter(g=>g.goal_status==="active").length,completed=goals.filter(g=>g.goal_status==="completed").length;
  const options=state.subjects.map(s=>'<option value="'+esc(s.id)+'">'+esc(s.name)+'</option>').join("");
  const cards=goals.map(g=>'<article style="border:1px solid #e4eaf0;border-radius:10px;padding:13px"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><strong>'+esc(g.title)+'</strong><span class="status">'+esc(({active:"En curso",completed:"Completada",paused:"En pausa"})[g.goal_status]||g.goal_status)+'</span></div><div style="font-size:11px;color:#68798a;margin-top:5px">'+esc(subjectName(g.subject_id))+(g.target_date?" · Fecha objetivo: "+esc(new Date(g.target_date+"T12:00:00").toLocaleDateString("es-CO")):"")+'</div><p style="font-size:13px;color:#53697b;margin:8px 0;white-space:pre-wrap">'+esc(g.goal_description)+'</p>'+(g.goal_status!=="completed"?'<div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" data-goal-status="completed" data-goal-id="'+esc(g.id)+'" style="border:0;border-radius:7px;background:#1c6c68;color:#fff;padding:7px 10px">Marcar completada</button><button type="button" data-goal-status="'+(g.goal_status==="paused"?"active":"paused")+'" data-goal-id="'+esc(g.id)+'" style="border:1px solid #dce5ec;background:#fff;border-radius:7px;padding:7px 10px">'+(g.goal_status==="paused"?"Reanudar":"Pausar")+'</button></div>':'')+'</article>').join("");
  host.innerHTML='<div class="sectionhead" style="margin-top:25px"><h3>Mi plan personal de estudio</h3><span>Metas y hábitos de aprendizaje</span></div><section class="panel" style="padding:20px"><div id="ania-study-message" aria-live="polite"></div><div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px;margin-bottom:18px"><div class="stat"><span>Metas registradas</span><strong>'+goals.length+'</strong></div><div class="stat"><span>En curso</span><strong>'+active+'</strong></div><div class="stat"><span>Completadas</span><strong>'+completed+'</strong></div></div><h3 style="margin:3px 0 12px">Definir una nueva meta</h3><form id="ania-study-form" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px"><label class="ania-field">Asignatura<select name="subject_id"><option value="">Meta general</option>'+options+'</select></label><label class="ania-field">Fecha objetivo (opcional)<input type="date" name="target_date"></label><label class="ania-field" style="grid-column:1/-1">¿Qué quieres lograr?<input name="title" required minlength="3" maxlength="180" placeholder="Ej. Mejorar mi comprensión lectora"></label><label class="ania-field" style="grid-column:1/-1">¿Qué acciones vas a realizar?<textarea name="goal_description" rows="3" maxlength="3000" required placeholder="Describe cómo vas a estudiar, practicar y comprobar tu avance."></textarea></label><button type="submit" style="grid-column:1/-1;border:0;border-radius:8px;background:#153a5b;color:#fff;padding:11px;font-weight:700">Guardar mi meta</button></form><div class="sectionhead" style="margin:22px 0 10px"><h3>Mis metas de aprendizaje</h3><span>'+goals.length+' metas</span></div><div style="display:grid;gap:9px">'+(cards||'<p style="font-size:13px;color:#68798a">Todavía no has definido metas. Comienza con un objetivo pequeño y alcanzable.</p>')+'</div></section><p class="notice">Tus metas son personales y se guardan vinculadas a tu vinculación académica. Docentes y acudientes solo pueden consultarlas cuando las reglas institucionales de acceso a estudiantes y vínculos familiares lo permiten.</p>';
  host.querySelector("#ania-study-form")?.addEventListener("submit",create);
  host.querySelectorAll("[data-goal-status]").forEach(b=>b.addEventListener("click",()=>setStatus(b.dataset.goalId,b.dataset.goalStatus)));
 }
 async function create(e){
  e.preventDefault();if(state.busy)return;state.busy=true;
  try{
   const f=e.currentTarget,student=state.students[0],en=state.enrollments.find(x=>x.student_id===student.id);
   if(!en)throw new Error("No se encontró una vinculación académica activa.");
   const subject=f.elements.subject_id.value||null;
   const payload={institution_id:state.institutionId,enrollment_id:en.id,student_id:student.id,academic_group_id:en.academic_group_id,academic_year_id:en.academic_year_id,subject_id:subject,title:f.elements.title.value.trim(),goal_description:f.elements.goal_description.value.trim(),target_date:f.elements.target_date.value||null,goal_status:"active",created_by:auth().user.id};
   const {error}=await db().from("ania_student_study_goals").insert(payload);if(error)throw error;
   await load();render();msg("Meta guardada. Puedes actualizar su estado a medida que avances.");
  }catch(err){msg(err.message||"No se pudo guardar la meta.",true);}finally{state.busy=false;}
 }
 async function setStatus(id,status){
  const {error}=await db().from("ania_student_study_goals").update({goal_status:status}).eq("id",id).eq("institution_id",state.institutionId);
  if(error){msg(error.message,true);return;}await load();render();msg("Estado de la meta actualizado.");
 }
 async function draw(){
  const c=auth(),x=snap();if(!c?.ready){host.innerHTML='<section class="panel" style="padding:20px">Validando sesión…</section>';return;}
  if(!c.user){host.innerHTML='<div class="notice">Inicia sesión para consultar tu plan personal.</div>';return;}
  if(c.error||!c.roles?.includes("student")){host.innerHTML='<div class="notice">Este módulo está disponible para cuentas de estudiante.</div>';return;}
  if(!x?.activeInstitutionId){host.innerHTML='<div class="notice">Selecciona tu institución activa.</div>';return;}
  try{await load();render();}catch(e){host.innerHTML='<div class="notice">'+esc(e.message||"No se pudo cargar tu plan de estudio.")+'</div>';}
 }
 window.addEventListener("ania:view",e=>{if(e.detail?.view==="plan-estudio")draw();});
 window.addEventListener("ania:authorization",()=>{if(document.querySelector('.navitem.active[data-view="plan-estudio"]'))draw();});
 window.addEventListener("ania:core:institution-context",()=>{if(document.querySelector('.navitem.active[data-view="plan-estudio"]'))draw();});
 if(document.querySelector('.navitem.active[data-view="plan-estudio"]'))draw();
})();
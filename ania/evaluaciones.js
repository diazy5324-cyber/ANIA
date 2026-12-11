/* ANIA · evaluaciones, publicación y calificaciones con control por asignación. */
(() => {
 const host=document.getElementById("ania-workspace"); if(!host)return;
 const state={institutionId:null,membershipId:null,assignments:[],groups:[],subjects:[],years:[],periods:[],assessments:[],roster:[],students:[],results:[],allResults:[],versions:[],banks:[],bankQuestions:[],assessmentQuestions:[],selected:null,busy:false};
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const ctx=()=>window.ANIA_AUTH_CONTEXT, snap=()=>window.ANIA_CORE?.context.getSnapshot(), db=()=>window.ANIA_SUPABASE;
 const roles=()=>[...new Set([...(ctx()?.roles||[]),...(ctx()?.globalRoles||[])])];
 const teacher=()=>roles().includes("teacher");
 const reviewer=()=>roles().some(r=>["academic_coordinator","institution_admin","platform_admin"].includes(r));
 const ownsAssessment=a=>Boolean(a&&teacher()&&a.teacher_membership_id===state.membershipId);
 const canUse=()=>teacher()||reviewer();
 const note=(s,bad=false)=>{const n=host.querySelector("#ania-eval-message");if(n)n.innerHTML='<p role="status" style="color:'+(bad?"#a33b35":"#24745b")+';font-size:12px">'+esc(s)+'</p>';};
 function group(id){return state.groups.find(x=>x.id===id)}
 function subject(id){return state.subjects.find(x=>x.id===id)}
 function year(id){return state.years.find(x=>x.id===id)}
 async function load(){
  const x=snap(),c=ctx();if(!db()||!c?.user||!x?.activeInstitutionId)throw new Error("Inicia sesión y selecciona una institución.");
  state.institutionId=x.activeInstitutionId;
  const m=(x.memberships||[]).find(v=>v.institution_id===state.institutionId&&v.user_id===c.user.id);
  state.membershipId=m?.id||null;
  const [ar,gr,sr,yr,er,rr]=await Promise.all([
   db().from("ania_teacher_assignments").select("id,teacher_membership_id,academic_group_id,subject_id,assignment_status").eq("institution_id",state.institutionId).eq("assignment_status","active"),
   db().from("ania_academic_groups").select("id,name,academic_year_id").eq("institution_id",state.institutionId).eq("status","active").order("name"),
   db().from("ania_subjects").select("id,name").eq("institution_id",state.institutionId).order("name"),
   db().from("ania_academic_years").select("id,name").eq("institution_id",state.institutionId).order("starts_on",{ascending:false}),
   db().from("ania_assessments").select("id,institution_id,academic_year_id,academic_group_id,subject_id,teacher_membership_id,assignment_id,grading_period_id,title,description,assessment_type,max_score,weight,due_date,assessment_status,created_at").eq("institution_id",state.institutionId).order("created_at",{ascending:false}),
   db().from("ania_assessment_results").select("assessment_id,score").eq("institution_id",state.institutionId)
  ]);
  for(const r of [ar,gr,sr,yr,er,rr])if(r.error)throw r.error;
  state.assignments=ar.data||[];state.groups=gr.data||[];state.subjects=sr.data||[];state.years=yr.data||[];state.assessments=er.data||[];state.allResults=rr.data||[];
  const ids=state.years.map(v=>v.id);
  const pr=ids.length?await db().from("ania_grading_periods").select("id,academic_year_id,name,sequence_no,status").in("academic_year_id",ids).order("sequence_no"):{data:[],error:null};
  if(pr.error)throw pr.error;state.periods=pr.data||[];
  if(state.selected&&!state.assessments.some(a=>a.id===state.selected))state.selected=null;
  if(state.selected)await loadRoster();
 }
 function ownAssignments(){return state.assignments.filter(a=>a.teacher_membership_id===state.membershipId)}
 function assignmentLabel(a){const g=group(a.academic_group_id),s=subject(a.subject_id),y=g&&year(g.academic_year_id);return g&&s&&y?s.name+" · "+g.name+" · "+y.name:"Asignación"}
 async function loadRoster(){
  const a=state.assessments.find(v=>v.id===state.selected);if(!a)return;
  const [e,s,r,v,l]=await Promise.all([
   db().from("ania_enrollments").select("id,student_id,enrollment_status").eq("institution_id",state.institutionId).eq("academic_year_id",a.academic_year_id).eq("academic_group_id",a.academic_group_id).eq("enrollment_status","active"),
   db().from("ania_students").select("id,first_names,last_names,student_code").eq("institution_id",state.institutionId).eq("student_status","active").order("last_names"),
   db().from("ania_assessment_results").select("id,enrollment_id,score,feedback,graded_at").eq("institution_id",state.institutionId).eq("assessment_id",a.id),
   db().from("ania_assessment_versions").select("id,version_number,version_event,snapshot,changed_by,created_at").eq("institution_id",state.institutionId).eq("assessment_id",a.id).order("version_number",{ascending:false}),
   db().from("ania_assessment_questions").select("id,question_id,position,points").eq("institution_id",state.institutionId).eq("assessment_id",a.id).order("position")
  ]);
  for(const q of [e,s,r,v,l])if(q.error)throw q.error;
  state.roster=e.data||[];state.students=s.data||[];state.results=r.data||[];state.versions=v.data||[];state.assessmentQuestions=l.data||[];
  const banks=await db().from("ania_question_banks").select("id,title").eq("institution_id",state.institutionId).eq("assignment_id",a.assignment_id).eq("bank_status","published").order("title");
  if(banks.error)throw banks.error;state.banks=banks.data||[];
  const bankIds=state.banks.map(b=>b.id);
  const questions=bankIds.length?await db().from("ania_questions").select("id,bank_id,prompt,question_type,difficulty,cognitive_level,options").eq("institution_id",state.institutionId).in("bank_id",bankIds).eq("question_status","published").order("position"):{data:[],error:null};
  if(questions.error)throw questions.error;state.bankQuestions=questions.data||[];
 }
 function render(){
  const own=ownAssignments();
  const assignmentOptions=own.map(a=>'<option value="'+esc(a.id)+'">'+esc(assignmentLabel(a))+'</option>').join("");
  const periods=state.periods.map(p=>'<option value="'+esc(p.id)+'" data-year="'+esc(p.academic_year_id)+'">'+esc(p.name)+'</option>').join("");
  const chosen=state.assessments.find(a=>a.id===state.selected);
  const canEditChosen=ownsAssessment(chosen);
  const canCreate=teacher()&&own.length>0;
  const typeLabels={diagnostic:"Diagnóstica",quiz:"Cuestionario",exam:"Examen",project:"Proyecto",activity:"Actividad",workshop:"Taller",oral:"Oral",rubric:"Rúbrica",recovery:"Recuperación",other:"Otra"};
  const counts={total:state.assessments.length,draft:state.assessments.filter(a=>a.assessment_status==="draft").length,published:state.assessments.filter(a=>a.assessment_status==="published").length,closed:state.assessments.filter(a=>a.assessment_status==="closed").length};
  const cards=state.assessments.map(a=>{const s=subject(a.subject_id),g=group(a.academic_group_id),mine=a.teacher_membership_id===state.membershipId,results=state.allResults.filter(r=>r.assessment_id===a.id),avg=results.length?results.reduce((n,r)=>n+Number(r.score),0)/results.length:0,pct=results.length?avg/Number(a.max_score)*100:null;return '<article data-type="'+esc(a.assessment_type)+'" data-period="'+esc(a.grading_period_id)+'" style="border:1px solid #e4eaf0;border-radius:10px;padding:13px"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><strong>'+esc(a.title)+'</strong><span class="status">'+esc(({draft:"Borrador",published:"Publicada",closed:"Cerrada"})[a.assessment_status]||a.assessment_status)+'</span></div><small style="color:#68798a">'+esc((typeLabels[a.assessment_type]||a.assessment_type)+" · "+(s?.name||"Asignatura")+" · "+(g?.name||"Grupo")+" · Máximo "+a.max_score+" · Peso "+a.weight)+'</small><small style="display:block;color:#24745b;margin-top:5px">'+(results.length?esc(results.length+" calificaciones · promedio "+pct.toFixed(1)+"% del puntaje máximo"):"Sin calificaciones registradas")+'</small><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><button type="button" data-open="'+esc(a.id)+'" style="border:1px solid #dce5ec;background:#fff;border-radius:7px;padding:7px 10px">Ver calificaciones</button>'+(mine&&teacher()&&a.assessment_status==="draft"?'<button type="button" data-publish="'+esc(a.id)+'" style="border:0;background:#1c6c68;color:#fff;border-radius:7px;padding:7px 10px">Publicar evaluación</button>':'')+(mine&&teacher()&&a.assessment_status==="published"?'<button type="button" data-close="'+esc(a.id)+'" style="border:1px solid #dce5ec;background:#fff;border-radius:7px;padding:7px 10px">Cerrar evaluación</button>':'')+'</div></article>'}).join("");
  let roster="";
  if(chosen){
   roster=state.roster.map(e=>{const st=state.students.find(v=>v.id===e.student_id),r=state.results.find(v=>v.enrollment_id===e.id);return '<div data-enrollment="'+esc(e.id)+'" style="display:grid;grid-template-columns:minmax(130px,1fr) 110px minmax(140px,1fr);gap:9px;align-items:center;padding:10px 0;border-bottom:1px solid #e9eef2"><div><strong style="font-size:13px">'+esc(st?st.last_names+", "+st.first_names:"Estudiante")+'</strong><small style="display:block;color:#68798a">'+esc(st?.student_code||"")+'</small></div><input class="ania-score" type="number" min="0" max="'+esc(chosen.max_score)+'" step="0.01" value="'+(r?esc(r.score):"")+'" placeholder="0–'+esc(chosen.max_score)+'" aria-label="Calificación" style="width:100%;padding:9px;border:1px solid #dce5ec;border-radius:7px" '+(chosen.assessment_status!=="published"||!canEditChosen?"disabled":"")+'><input class="ania-feedback" maxlength="8000" value="'+esc(r?.feedback||"")+'" placeholder="Retroalimentación" aria-label="Retroalimentación" style="width:100%;padding:9px;border:1px solid #dce5ec;border-radius:7px" '+(chosen.assessment_status!=="published"||!canEditChosen?"disabled":"")+'></div>'}).join("");
  }
  host.innerHTML='<div class="sectionhead" style="margin-top:25px"><h3>Evaluación y calificaciones</h3><span>Evaluaciones y resultados conectados a Supabase</span></div><section class="panel" style="padding:20px"><div id="ania-eval-message"></div>'+
   (canCreate?'<h3 style="margin:4px 0 12px">Crear evaluación</h3><form id="ania-eval-form" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px"><label class="ania-field">Grupo y asignatura<select name="assignment_id" required><option value="">Selecciona asignación</option>'+assignmentOptions+'</select></label><label class="ania-field">Periodo académico<select name="grading_period_id" required><option value="">Selecciona periodo</option>'+periods+'</select></label><label class="ania-field">Título<input name="title" maxlength="180" required></label><label class="ania-field">Tipo<select name="assessment_type"><option value="diagnostic">Diagnóstica</option><option value="activity">Actividad</option><option value="quiz">Cuestionario</option><option value="exam">Examen</option><option value="project">Proyecto</option><option value="workshop">Taller</option><option value="oral">Evaluación oral</option><option value="rubric">Rúbrica</option><option value="recovery">Recuperación</option><option value="other">Otro</option></select></label><label class="ania-field">Puntaje máximo<input name="max_score" type="number" min="0.01" max="100000" step="0.01" value="5" required></label><label class="ania-field">Peso (%)<input name="weight" type="number" min="0.01" max="100" step="0.01" value="1" required></label><label class="ania-field">Fecha límite<input name="due_date" type="date"></label><label class="ania-field" style="grid-column:1/-1">Descripción<textarea name="description" rows="2" maxlength="8000"></textarea></label><button type="submit" style="grid-column:1/-1;border:0;border-radius:8px;background:#153a5b;color:#fff;padding:11px;font-weight:700">Guardar borrador</button></form>':'')+
   '<h3 style="margin:24px 0 10px">Centro integral de evaluación</h3><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(115px,1fr));gap:8px;margin-bottom:13px"><div class="panel" style="padding:10px"><strong>'+counts.total+'</strong><small style="display:block;color:#68798a">Total</small></div><div class="panel" style="padding:10px"><strong>'+counts.draft+'</strong><small style="display:block;color:#68798a">Borradores</small></div><div class="panel" style="padding:10px"><strong>'+counts.published+'</strong><small style="display:block;color:#68798a">Publicadas</small></div><div class="panel" style="padding:10px"><strong>'+counts.closed+'</strong><small style="display:block;color:#68798a">Cerradas</small></div></div><div style="display:flex;gap:8px;flex-wrap:wrap;margin:0 0 12px"><label class="ania-field">Tipo<select id="ania-eval-type-filter"><option value="">Todos los tipos</option><option value="diagnostic">Diagnósticas</option><option value="quiz">Cuestionarios</option><option value="exam">Exámenes</option><option value="project">Proyectos</option><option value="activity">Actividades</option><option value="workshop">Talleres</option><option value="oral">Orales</option><option value="rubric">Rúbricas</option><option value="recovery">Recuperaciones</option><option value="other">Otras</option></select></label><label class="ania-field">Estado<select id="ania-eval-status-filter"><option value="">Todos los estados</option><option value="draft">Borrador</option><option value="published">Publicada</option><option value="closed">Cerrada</option></select></label></div><div id="ania-eval-cards" style="display:grid;gap:9px">'+(cards||'<p style="font-size:13px;color:#68798a">No hay evaluaciones. No se cargan datos de demostración.</p>')+'</div>'+
   (chosen?'<div style="margin-top:22px;border-top:1px solid #e4eaf0;padding-top:16px"><h3 style="margin:0 0 4px">'+esc(chosen.title)+'</h3><p style="font-size:12px;color:#68798a;margin:0 0 14px">Puntaje máximo: '+esc(chosen.max_score)+' · Estado: '+esc(chosen.assessment_status)+'</p><section style="border:1px solid #e4eaf0;border-radius:10px;padding:13px;margin-bottom:18px"><h4 style="margin:0 0 8px">Preguntas incluidas en la evaluación</h4><p style="font-size:12px;color:#68798a">Puntaje asignado: '+state.assessmentQuestions.reduce((n,q)=>n+Number(q.points),0).toFixed(2)+' / '+esc(chosen.max_score)+' · '+state.assessmentQuestions.length+' preguntas</p>'+(chosen.assessment_status==="draft"&&canEditChosen?'<form id="ania-assessment-add-question" style="display:grid;grid-template-columns:minmax(180px,1fr) 100px auto;gap:8px;align-items:end"><label class="ania-field">Pregunta publicada<select name="question_id" required><option value="">Selecciona una pregunta</option>'+state.bankQuestions.filter(q=>!state.assessmentQuestions.some(x=>x.question_id===q.id)).map(q=>'<option value="'+esc(q.id)+'">'+esc(q.prompt.slice(0,115))+' · '+esc(q.difficulty)+'</option>').join("")+'</select></label><label class="ania-field">Puntos<input name="points" type="number" min="0.01" step="0.01" value="1" required></label><button type="submit" style="border:0;border-radius:8px;background:#153a5b;color:#fff;padding:10px 12px">Agregar</button></form><details style="margin-top:12px"><summary style="cursor:pointer;color:#245b88;font-weight:700">Composición guiada del cuestionario</summary><form id="ania-assessment-guided" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px;margin-top:10px"><label class="ania-field">Dificultad<select name="difficulty"><option value="all">Cualquier nivel</option><option value="easy">Básica</option><option value="medium">Intermedia</option><option value="hard">Avanzada</option></select></label><label class="ania-field">Nivel cognitivo<select name="cognitive_level"><option value="all">Cualquiera</option><option value="remember">Recordar</option><option value="understand">Comprender</option><option value="apply">Aplicar</option><option value="analyze">Analizar</option><option value="evaluate">Evaluar</option><option value="create">Crear</option></select></label><label class="ania-field">Cantidad<input name="count" type="number" min="1" max="50" value="5" required></label><label class="ania-field">Puntos por pregunta<input name="points" type="number" min="0.01" step="0.01" value="1" required></label><button type="submit" style="grid-column:1/-1;border:0;border-radius:8px;background:#1c6c68;color:#fff;padding:10px 12px">Proponer selección equilibrada</button></form><p style="font-size:11px;color:#68798a">La selección se hace con preguntas publicadas del banco de esta asignación. El docente revisa la propuesta y puede retirar preguntas antes de publicar la evaluación.</p></details>':'')+(state.assessmentQuestions.length?state.assessmentQuestions.map((item,i)=>{const q=state.bankQuestions.find(x=>x.id===item.question_id);return '<div style="padding:10px 0;border-top:1px solid #edf1f4;display:flex;justify-content:space-between;gap:10px"><div><strong style="font-size:12px">'+(i+1)+'. '+esc(q?.prompt||"Pregunta vinculada")+'</strong><small style="display:block;color:#68798a">'+esc(q?.question_type||"")+' · '+esc(q?.difficulty||"")+' · '+esc(item.points)+' puntos</small></div>'+(chosen.assessment_status==="draft"&&canEditChosen?'<button type="button" data-remove-assessment-question="'+esc(item.id)+'" style="border:1px solid #dce5ec;background:#fff;border-radius:7px;padding:6px 9px">Quitar</button>':'')+'</div>'}).join(""):'<p style="font-size:12px;color:#68798a">Todavía no has agregado preguntas publicadas de tu banco.</p>')+'</section><div style="display:grid;grid-template-columns:minmax(130px,1fr) 110px minmax(140px,1fr);gap:9px;font-size:11px;color:#68798a;font-weight:700;padding-bottom:6px"><span>ESTUDIANTE</span><span>NOTA</span><span>RETROALIMENTACIÓN</span></div>'+(roster||'<p style="font-size:13px;color:#68798a">No hay estudiantes con vinculación académica activa en este grupo.</p>')+(chosen.assessment_status==="published"&&canEditChosen?'<button id="ania-eval-save" style="margin-top:15px;border:0;border-radius:8px;background:#153a5b;color:#fff;padding:10px 15px;font-weight:700">Guardar calificaciones</button>':'')+'<section style="margin-top:20px;border-top:1px solid #e4eaf0;padding-top:14px"><h4 style="margin:0 0 9px">Historial de versiones</h4>'+(state.versions.length?state.versions.map(v=>{const s=v.snapshot||{};return '<div style="padding:9px 0;border-bottom:1px solid #edf1f4"><strong>Versión '+esc(v.version_number)+' · '+(v.version_event==="created"?"Creación":"Modificación")+'</strong><small style="display:block;color:#68798a">'+esc(s.title||chosen.title)+' · '+esc(s.assessment_status||"")+' · '+esc(new Date(v.created_at).toLocaleString("es-CO"))+'</small></div>'}).join(""):'<p style="font-size:12px;color:#68798a">El historial se irá formando con cada creación o modificación posterior a su activación.</p>')+'</section></div>':'')+
   '</section><p class="notice">Las calificaciones se validan en PostgreSQL contra el puntaje máximo, la vinculación académica activa, el grupo, la asignación docente y el estado publicado de la evaluación. Los datos sensibles se filtran mediante RLS.</p>';
  host.querySelector("#ania-eval-form")?.addEventListener("submit",create);
  const applyFilters=()=>{const t=host.querySelector("#ania-eval-type-filter")?.value||"",s=host.querySelector("#ania-eval-status-filter")?.value||"";host.querySelectorAll("#ania-eval-cards article").forEach(card=>{const status=card.querySelector(".status")?.textContent||"";card.hidden=Boolean((t&&card.dataset.type!==t)||(s&&status!==({draft:"Borrador",published:"Publicada",closed:"Cerrada"})[s]));});};
  host.querySelector("#ania-eval-type-filter")?.addEventListener("change",applyFilters);host.querySelector("#ania-eval-status-filter")?.addEventListener("change",applyFilters);
  host.querySelectorAll("[data-open]").forEach(b=>b.addEventListener("click",async()=>{state.selected=b.dataset.open;try{await loadRoster();render();}catch(e){note(e.message,true);}}));
  host.querySelectorAll("[data-publish]").forEach(b=>b.addEventListener("click",()=>changeStatus(b.dataset.publish,"published")));
  host.querySelectorAll("[data-close]").forEach(b=>b.addEventListener("click",()=>changeStatus(b.dataset.close,"closed")));
  host.querySelector("#ania-eval-save")?.addEventListener("click",saveGrades);
  host.querySelector("#ania-assessment-add-question")?.addEventListener("submit",addAssessmentQuestion);
  host.querySelector("#ania-assessment-guided")?.addEventListener("submit",guidedCompose);
  host.querySelectorAll("[data-remove-assessment-question]").forEach(b=>b.addEventListener("click",()=>removeAssessmentQuestion(b.dataset.removeAssessmentQuestion)));
  const f=host.querySelector("#ania-eval-form");
  if(f){const a=f.elements.assignment_id,p=f.elements.grading_period_id;a.addEventListener("change",()=>{const x=state.assignments.find(v=>v.id===a.value),g=x&&group(x.academic_group_id),y=g?.academic_year_id;[...p.options].forEach(o=>{if(o.value)o.hidden=o.dataset.year!==y;});p.value="";});}
 }
 async function create(e){
  e.preventDefault();if(state.busy)return;state.busy=true;const f=e.currentTarget,b=f.querySelector("button");b.disabled=true;
  try{const fd=new FormData(f),a=state.assignments.find(v=>v.id===String(fd.get("assignment_id")));if(!a||a.teacher_membership_id!==state.membershipId)throw new Error("Selecciona una asignación docente propia y activa.");
   const g=group(a.academic_group_id);if(!g)throw new Error("Grupo no disponible.");const period=state.periods.find(v=>v.id===String(fd.get("grading_period_id")));if(!period||period.academic_year_id!==g.academic_year_id)throw new Error("El periodo no corresponde al año del grupo.");
   const payload={institution_id:state.institutionId,academic_year_id:g.academic_year_id,academic_group_id:g.id,subject_id:a.subject_id,teacher_membership_id:state.membershipId,assignment_id:a.id,grading_period_id:period.id,title:String(fd.get("title")).trim(),description:String(fd.get("description")||"").trim(),assessment_type:String(fd.get("assessment_type")),max_score:Number(fd.get("max_score")),weight:Number(fd.get("weight")),due_date:String(fd.get("due_date")||"")||null};
   const {error}=await db().from("ania_assessments").insert(payload);if(error)throw error;await load();render();note("Borrador de evaluación guardado.");
  }catch(err){note(err.message||"No se pudo crear la evaluación.",true);}finally{state.busy=false;if(b.isConnected)b.disabled=false;}
 }
 async function changeStatus(id,status){
  if(state.busy)return;state.busy=true;
  try{const a=state.assessments.find(v=>v.id===id);if(!ownsAssessment(a))throw new Error("Solo puedes cambiar el estado de una evaluación creada por tu membresía docente.");const {error}=await db().from("ania_assessments").update({assessment_status:status}).eq("id",id);if(error)throw error;await load();render();note(status==="published"?"Evaluación publicada. Ya se pueden registrar calificaciones.":"Evaluación cerrada.");}
  catch(e){note(e.message||"No se pudo cambiar el estado.",true);}finally{state.busy=false;}
 }
 async function addAssessmentQuestion(e){
  e.preventDefault();if(state.busy)return;state.busy=true;
  try{
   const a=state.assessments.find(v=>v.id===state.selected),f=e.currentTarget;
   if(!a||a.assessment_status!=="draft"||!ownsAssessment(a))throw new Error("Solo puedes editar preguntas de un borrador propio.");
   const q=state.bankQuestions.find(v=>v.id===f.elements.question_id.value);
   const points=Number(f.elements.points.value);
   if(!q||!Number.isFinite(points)||points<=0)throw new Error("Selecciona una pregunta publicada y asigna puntos válidos.");
   const position=state.assessmentQuestions.reduce((m,x)=>Math.max(m,Number(x.position)||0),0)+1;
   const {error}=await db().from("ania_assessment_questions").insert({institution_id:state.institutionId,assessment_id:a.id,question_id:q.id,position,points,created_by:ctx().user.id});
   if(error)throw error;await loadRoster();render();note("Pregunta agregada. La clave correcta permanece protegida.");
  }catch(err){note(err.message||"No se pudo agregar la pregunta.",true);}finally{state.busy=false;}
 }
 async function guidedCompose(e){
  e.preventDefault();if(state.busy)return;state.busy=true;
  try{
   const a=state.assessments.find(v=>v.id===state.selected),f=e.currentTarget;
   if(!a||a.assessment_status!=="draft"||!ownsAssessment(a))throw new Error("La composición guiada solo está disponible en borradores propios.");
   const difficulty=f.elements.difficulty.value,cognitive=f.elements.cognitive_level.value,count=Number(f.elements.count.value),points=Number(f.elements.points.value);
   if(!Number.isInteger(count)||count<1||count>50||!Number.isFinite(points)||points<=0)throw new Error("Revisa la cantidad y los puntos por pregunta.");
   const used=new Set(state.assessmentQuestions.map(q=>q.question_id));
   let pool=state.bankQuestions.filter(q=>!used.has(q.id)&&(difficulty==="all"||q.difficulty===difficulty)&&(cognitive==="all"||q.cognitive_level===cognitive));
   if(pool.length<count)throw new Error("Solo hay "+pool.length+" preguntas publicadas disponibles con esos filtros.");
   const max=Number(a.max_score),current=state.assessmentQuestions.reduce((n,q)=>n+Number(q.points),0);
   if(current+count*points>max)throw new Error("La propuesta sumaría "+(current+count*points)+" puntos y supera el máximo de "+max+".");
   for(let i=pool.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]];}
   const questions=pool.slice(0,count).map(q=>({question_id:q.id,points}));
   const {data,error}=await db().rpc("ania_compose_assessment_questions",{p_institution_id:state.institutionId,p_assessment_id:a.id,p_questions:questions});if(error)throw error;
   await loadRoster();render();note("Se agregaron "+data+" preguntas como propuesta revisable. Verifica su pertinencia antes de publicar.");
  }catch(err){note(err.message||"No se pudo generar la composición.",true);}finally{state.busy=false;}
 }
 async function removeAssessmentQuestion(id){
  if(state.busy)return;state.busy=true;
  try{
   const a=state.assessments.find(v=>v.id===state.selected);if(!a||a.assessment_status!=="draft"||!ownsAssessment(a))throw new Error("Solo puedes editar preguntas de un borrador propio.");
   const {error}=await db().from("ania_assessment_questions").delete().eq("id",id).eq("assessment_id",a.id).eq("institution_id",state.institutionId);
   if(error)throw error;await loadRoster();render();note("Pregunta retirada del borrador.");
  }catch(err){note(err.message||"No se pudo retirar la pregunta.",true);}finally{state.busy=false;}
 }
 async function saveGrades(){
  if(state.busy)return;state.busy=true;const b=host.querySelector("#ania-eval-save");if(b){b.disabled=true;b.textContent="Guardando…";}
  try{const a=state.assessments.find(v=>v.id===state.selected);if(!ownsAssessment(a))throw new Error("Solo puedes calificar evaluaciones de tu propia membresía docente.");if(a.assessment_status!=="published")throw new Error("La evaluación debe estar publicada.");
   const rows=[...host.querySelectorAll("[data-enrollment]")];let saved=0;
   for(const row of rows){const raw=row.querySelector(".ania-score").value.trim();if(!raw)continue;const score=Number(raw);if(!Number.isFinite(score)||score<0||score>Number(a.max_score))throw new Error("Cada nota debe estar entre 0 y "+a.max_score+".");
    const {error}=await db().from("ania_assessment_results").upsert({institution_id:state.institutionId,assessment_id:a.id,academic_year_id:a.academic_year_id,academic_group_id:a.academic_group_id,enrollment_id:row.dataset.enrollment,score,feedback:row.querySelector(".ania-feedback").value.trim(),graded_by:ctx().user.id},{onConflict:"assessment_id,enrollment_id"});if(error)throw error;saved++;
   }
   await loadRoster();render();note("Se guardaron "+saved+" calificaciones.");
  }catch(e){note(e.message||"No se pudieron guardar las calificaciones.",true);}finally{state.busy=false;if(b?.isConnected){b.disabled=false;b.textContent="Guardar calificaciones";}}
 }
 async function draw(){
  const c=ctx(),x=snap();if(!c?.ready){host.innerHTML='<section class="panel" style="padding:20px">Validando sesión…</section>';return;}
  if(!c.user){host.innerHTML='<section class="panel" style="padding:20px">Inicia sesión para consultar evaluaciones.</section>';return;}
  if(c.error){host.innerHTML='<div class="notice">No se pudieron validar los permisos. El módulo permanece bloqueado.</div>';return;}
  if(!canUse()){host.innerHTML='<div class="notice">Tu rol no tiene acceso a evaluación y calificaciones.</div>';return;}
  if(!x?.activeInstitutionId){host.innerHTML='<div class="notice">Selecciona una institución activa.</div>';return;}
  try{await load();render();}catch(e){host.innerHTML='<div class="notice">'+esc(e.message||"No se pudo cargar evaluación.")+'</div>';}
 }
 window.addEventListener("ania:view",e=>{if(e.detail?.view==="evaluacion")draw();});
 window.addEventListener("ania:authorization",()=>{if(document.querySelector('.navitem.active[data-view="evaluacion"]'))draw();});
 window.addEventListener("ania:core:institution-context",()=>{if(document.querySelector('.navitem.active[data-view="evaluacion"]'))draw();});
 if(document.querySelector('.navitem.active[data-view="evaluacion"]'))draw();
})();
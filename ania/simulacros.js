/* ANIA · autoría de simulacros con preguntas publicadas y alcance por asignación. */
(() => {
 "use strict";
 const host=document.getElementById("ania-workspace");if(!host)return;
 const state={institutionId:null,assignments:[],groups:[],subjects:[],years:[],periods:[],banks:[],questions:[],exams:[],items:[],selectedExamId:null,busy:false};
 const db=()=>window.ANIA_SUPABASE,auth=()=>window.ANIA_AUTH_CONTEXT,snapshot=()=>window.ANIA_CORE?.context.getSnapshot();
 const roles=()=>auth()?.roles||[];
 const canRead=()=>roles().some(r=>["teacher","academic_coordinator","institution_admin","platform_admin"].includes(r));
 const canManage=()=>canRead();
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const say=(m,bad=false)=>{const n=host.querySelector("#ania-mock-message");if(n)n.innerHTML='<p role="status" style="font-size:12px;color:'+(bad?"#a33b35":"#24745b")+'">'+esc(m)+'</p>';};
 const group=id=>state.groups.find(x=>x.id===id),subject=id=>state.subjects.find(x=>x.id===id),year=id=>state.years.find(x=>x.id===id);
 const assignmentLabel=a=>{const g=group(a.academic_group_id),s=subject(a.subject_id),y=year(g?.academic_year_id);return (s?.name||"Asignatura")+" · "+(g?.name||"Grupo")+" · "+(y?.name||"Año");};
 async function load(){
  const c=auth(),x=snapshot();if(!db()||!c?.user||!x?.activeInstitutionId)throw new Error("Inicia sesión y selecciona una institución.");
  state.institutionId=x.activeInstitutionId;const iid=state.institutionId;
  const [ar,gr,sr,yr,pr,br,qr,er]=await Promise.all([
   db().from("ania_teacher_assignments").select("id,teacher_membership_id,academic_group_id,subject_id,assignment_status").eq("institution_id",iid).eq("assignment_status","active"),
   db().from("ania_academic_groups").select("id,name,academic_year_id").eq("institution_id",iid).eq("status","active").order("name"),
   db().from("ania_subjects").select("id,name").eq("institution_id",iid).eq("status","active").order("name"),
   db().from("ania_academic_years").select("id,name,is_current").eq("institution_id",iid).order("starts_on",{ascending:false}),
   db().from("ania_grading_periods").select("id,name,academic_year_id,sequence_no").order("sequence_no"),
   db().from("ania_question_banks").select("id,title,bank_status,assignment_id").eq("institution_id",iid).eq("bank_status","published"),
   db().from("ania_questions").select("id,bank_id,assignment_id,question_type,prompt,options,difficulty").eq("institution_id",iid).eq("question_status","published").order("created_at",{ascending:false}),
   db().from("ania_mock_exams").select("id,title,description,assignment_id,teacher_membership_id,academic_year_id,academic_group_id,subject_id,grading_period_id,duration_minutes,attempts_allowed,shuffle_questions,available_from,available_to,exam_status,created_at").eq("institution_id",iid).order("created_at",{ascending:false})
  ]);
  for(const q of [ar,gr,sr,yr,pr,br,qr,er])if(q.error)throw q.error;
  const own=(x.memberships||[]).find(m=>m.institution_id===iid&&m.user_id===c.user.id);
  state.assignments=(ar.data||[]).filter(a=>!roles().includes("teacher")||a.teacher_membership_id===own?.id);
  state.groups=gr.data||[];state.subjects=sr.data||[];state.years=yr.data||[];
  state.periods=pr.data||[];state.banks=br.data||[];state.questions=qr.data||[];state.exams=er.data||[];
  if(state.selectedExamId&&!state.exams.some(e=>e.id===state.selectedExamId))state.selectedExamId=null;
  if(!state.selectedExamId&&state.exams.length)state.selectedExamId=state.exams[0].id;
  await loadItems();
 }
 async function loadItems(){
  state.items=[];if(!state.selectedExamId)return;
  const q=await db().from("ania_mock_exam_items").select("id,exam_id,question_id,position,points").eq("institution_id",state.institutionId).eq("exam_id",state.selectedExamId).order("position");
  if(q.error)throw q.error;state.items=q.data||[];
 }
 function render(){
  const selected=state.exams.find(e=>e.id===state.selectedExamId);
  const examOptions=state.exams.map(e=>'<option value="'+esc(e.id)+'" '+(e.id===state.selectedExamId?"selected":"")+'>'+esc(e.title)+' · '+esc(e.exam_status)+'</option>').join("");
  const assignmentOptions=state.assignments.map(a=>'<option value="'+esc(a.id)+'">'+esc(assignmentLabel(a))+'</option>').join("");
  const periodOptions=state.periods.map(p=>'<option value="'+esc(p.id)+'" data-year="'+esc(p.academic_year_id)+'">'+esc(p.name)+'</option>').join("");
  const examQuestions=selected?state.items.map(item=>{const q=state.questions.find(x=>x.id===item.question_id);return '<article style="border:1px solid #e4eaf0;border-radius:9px;padding:11px;margin-top:8px"><div style="display:flex;justify-content:space-between;gap:10px"><span class="status">Pregunta '+item.position+'</span><strong style="font-size:12px">'+Number(item.points).toFixed(2)+' puntos</strong></div><p style="font-size:13px;margin:8px 0">'+esc(q?.prompt||"Pregunta no disponible en la lista autorizada")+'</p><small style="color:#68798a">'+esc(q?.question_type||"")+'</small>'+(selected.exam_status==="draft"&&canManage()?'<button type="button" data-remove-item="'+esc(item.id)+'" style="display:block;margin-top:8px;border:1px solid #dce5ec;border-radius:7px;background:#fff;padding:6px 9px;color:#a33b35;font-size:11px">Retirar del simulacro</button>':'')+'</article>';}).join(""):'';
  const availableQuestions=selected?state.questions.filter(q=>q.assignment_id===selected.assignment_id&&state.banks.some(b=>b.id===q.bank_id&&b.bank_status==="published")):[];
  const statusLabel={draft:"Borrador",published:"Publicado",closed:"Cerrado"};
  host.innerHTML='<div class="sectionhead" style="margin-top:25px"><h3>Simulacros</h3><span>Construcción de pruebas por asignación</span></div><section class="panel" style="padding:20px"><div id="ania-mock-message"></div><label class="ania-field" style="max-width:650px">Simulacro<select id="ania-mock-select"><option value="">Selecciona un simulacro…</option>'+examOptions+'</select></label>'+(selected?'<div style="margin:14px 0"><strong>'+esc(selected.title)+'</strong><div style="font-size:12px;color:#68798a">'+esc(assignmentLabel(selected))+' · '+esc(statusLabel[selected.exam_status]||selected.exam_status)+' · '+selected.duration_minutes+' minutos · '+selected.attempts_allowed+' intento(s)</div><p style="font-size:12px;color:#53697b">'+esc(selected.description)+'</p>'+(selected.exam_status==="draft"&&canManage()?'<button id="ania-mock-publish" type="button" style="border:0;border-radius:8px;background:#153a5b;color:#fff;padding:9px 13px;font-weight:700">Publicar simulacro</button>':'')+(selected.exam_status==="published"&&canManage()?'<button id="ania-mock-close" type="button" style="border:1px solid #dce5ec;border-radius:8px;background:#fff;color:#a33b35;padding:9px 13px;margin-left:8px">Cerrar simulacro</button>':'')+'</div>':'<p style="font-size:12px;color:#68798a">Aún no hay simulacros en esta institución.</p>')+
  (canManage()?'<details style="border-top:1px solid #e4eaf0;padding-top:15px"><summary style="cursor:pointer;font-weight:700;color:#245b88">Crear simulacro</summary><form id="ania-mock-create" style="display:grid;gap:10px;margin-top:12px"><label class="ania-field">Asignación docente<select name="assignment_id" required><option value="">Selecciona grupo y asignatura…</option>'+assignmentOptions+'</select></label><label class="ania-field">Periodo académico<select name="grading_period_id"><option value="">Sin periodo específico</option>'+periodOptions+'</select></label><label class="ania-field">Nombre del simulacro<input name="title" required minlength="3" maxlength="180" placeholder="Ej. Simulacro de comprensión lectora"></label><label class="ania-field">Descripción<textarea name="description" rows="2" maxlength="3000" placeholder="Propósito y contenidos evaluados"></textarea></label><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px"><label class="ania-field">Duración (minutos)<input name="duration_minutes" type="number" min="1" max="300" value="60" required></label><label class="ania-field">Intentos permitidos<input name="attempts_allowed" type="number" min="1" max="10" value="1" required></label></div><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px"><label class="ania-field">Disponible desde<input name="available_from" type="datetime-local"></label><label class="ania-field">Disponible hasta<input name="available_to" type="datetime-local"></label></div><label style="font-size:12px"><input name="shuffle_questions" type="checkbox"> Mezclar el orden de las preguntas para cada intento</label><button type="submit" style="border:0;border-radius:8px;background:#153a5b;color:#fff;padding:10px 14px;font-weight:700">Guardar como borrador</button></form></details>':'')+
  (selected?'<div style="border-top:1px solid #e4eaf0;margin-top:18px;padding-top:16px"><div class="sectionhead" style="margin:0 0 10px"><h3>Preguntas del simulacro</h3><span>'+state.items.length+' incluidas</span></div>'+examQuestions+(selected.exam_status==="draft"&&canManage()?'<form id="ania-mock-add-item" style="display:grid;grid-template-columns:minmax(0,1fr) 120px auto;gap:8px;align-items:end;margin-top:14px"><label class="ania-field">Pregunta publicada<select name="question_id" required><option value="">Selecciona una pregunta…</option>'+availableQuestions.map(q=>'<option value="'+esc(q.id)+'">'+esc(q.prompt.slice(0,115))+'</option>').join("")+'</select></label><label class="ania-field">Puntos<input name="points" type="number" min="0.01" max="1000" step="0.01" value="1" required></label><button type="submit" style="border:0;border-radius:8px;background:#245b88;color:#fff;padding:10px 12px;font-weight:700">Agregar</button></form>':'')+'</div>':'')+'</section><p class="notice">La autoría, configuración, armado y publicación del simulacro están conectados. La ejecución del intento por parte del estudiante, el temporizador y la calificación automática forman parte de la siguiente etapa del módulo.</p>';
  host.querySelector("#ania-mock-select")?.addEventListener("change",async e=>{state.selectedExamId=e.target.value||null;try{await loadItems();render();}catch(err){say(err.message,true);}});
  host.querySelector("#ania-mock-create")?.addEventListener("submit",createExam);
  host.querySelector("#ania-mock-add-item")?.addEventListener("submit",addItem);
  host.querySelector("#ania-mock-publish")?.addEventListener("click",()=>changeStatus("published"));
  host.querySelector("#ania-mock-close")?.addEventListener("click",()=>changeStatus("closed"));
  host.querySelectorAll("[data-remove-item]").forEach(b=>b.addEventListener("click",removeItem));
  const assignmentSelect=host.querySelector('#ania-mock-create [name="assignment_id"]');
  assignmentSelect?.addEventListener("change",()=>{const a=state.assignments.find(x=>x.id===assignmentSelect.value),g=group(a?.academic_group_id),period=host.querySelector('#ania-mock-create [name="grading_period_id"]');if(period)[...period.options].forEach(o=>{if(o.value)o.hidden=o.dataset.year!==g?.academic_year_id;});});
 }
 async function createExam(e){
  e.preventDefault();if(state.busy)return;state.busy=true;
  try{
   const f=e.currentTarget,a=state.assignments.find(x=>x.id===f.elements.assignment_id.value),g=group(a?.academic_group_id);if(!a||!g)throw new Error("Selecciona una asignación válida.");
   const period=f.elements.grading_period_id.value||null;if(period&&!state.periods.some(p=>p.id===period&&p.academic_year_id===g.academic_year_id))throw new Error("El periodo no corresponde al año lectivo del grupo.");
   const toIso=v=>v?new Date(v).toISOString():null;
   const c=auth(),payload={institution_id:state.institutionId,teacher_membership_id:a.teacher_membership_id,assignment_id:a.id,academic_year_id:g.academic_year_id,academic_group_id:g.id,subject_id:a.subject_id,grading_period_id:period,title:f.elements.title.value.trim(),description:f.elements.description.value.trim(),duration_minutes:Number(f.elements.duration_minutes.value),attempts_allowed:Number(f.elements.attempts_allowed.value),shuffle_questions:f.elements.shuffle_questions.checked,available_from:toIso(f.elements.available_from.value),available_to:toIso(f.elements.available_to.value),exam_status:"draft",created_by:c.user.id};
   const q=await db().from("ania_mock_exams").insert(payload).select("id").single();if(q.error)throw q.error;
   state.selectedExamId=q.data.id;await load();render();say("Simulacro creado como borrador. Agrega preguntas publicadas antes de publicarlo.");
  }catch(err){say(err.message||"No se pudo crear el simulacro.",true);}finally{state.busy=false;}
 }
 async function addItem(e){
  e.preventDefault();const f=e.currentTarget,question=state.questions.find(q=>q.id===f.elements.question_id.value);if(!question) {say("Selecciona una pregunta publicada.",true);return;}
  const exam=state.exams.find(x=>x.id===state.selectedExamId);if(!exam||exam.exam_status!=="draft"){say("Solo puedes agregar preguntas a un simulacro en borrador.",true);return;}
  const {error}=await db().from("ania_mock_exam_items").insert({institution_id:state.institutionId,exam_id:exam.id,question_id:question.id,position:state.items.length+1,points:Number(f.elements.points.value)});
  if(error){say(error.message,true);return;}await loadItems();render();say("Pregunta agregada al simulacro.");
 }
 async function changeStatus(next){
  const exam=state.exams.find(x=>x.id===state.selectedExamId);if(!exam)return;
  const {error}=await db().from("ania_mock_exams").update({exam_status:next}).eq("id",exam.id).eq("institution_id",state.institutionId);
  if(error){say(error.message,true);return;}await load();render();say(next==="published"?"Simulacro publicado.":"Simulacro cerrado.");
 }
 async function removeItem(e){
  const id=e.currentTarget.dataset.removeItem;const {error}=await db().from("ania_mock_exam_items").delete().eq("id",id).eq("institution_id",state.institutionId);
  if(error){say(error.message,true);return;}await loadItems();render();say("Pregunta retirada del simulacro.");
 }
 async function draw(){
  const c=auth(),x=snapshot();if(!c?.ready){host.innerHTML='<section class="panel" style="padding:20px">Validando sesión…</section>';return;}
  if(!c.user){host.innerHTML='<div class="notice">Inicia sesión para administrar simulacros.</div>';return;}
  if(c.error){host.innerHTML='<div class="notice">'+esc(c.error)+'</div>';return;}
  if(!canRead()){host.innerHTML='<div class="notice">Tu rol no tiene permiso para consultar simulacros.</div>';return;}
  if(!x?.activeInstitutionId){host.innerHTML='<div class="notice">Selecciona una institución activa.</div>';return;}
  try{await load();render();}catch(e){host.innerHTML='<div class="notice">'+esc(e.message||"No se pudieron cargar los simulacros.")+'</div>';}
 }
 window.addEventListener("ania:view",e=>{if(e.detail?.view==="simulacros")draw();});
 window.addEventListener("ania:authorization",()=>{if(document.querySelector('.navitem.active[data-view="simulacros"]'))draw();});
 window.addEventListener("ania:core:institution-context",()=>{if(document.querySelector('.navitem.active[data-view="simulacros"]'))draw();});
 if(document.querySelector('.navitem.active[data-view="simulacros"]'))draw();
})();
/* ANIA · banco de preguntas institucional con claves separadas y validación transaccional. */
(() => {
 "use strict";
 const host=document.getElementById("ania-workspace");if(!host)return;
 const state={institutionId:null,assignments:[],groups:[],subjects:[],years:[],banks:[],questions:[],selectedBankId:null,busy:false};
 const db=()=>window.ANIA_SUPABASE,auth=()=>window.ANIA_AUTH_CONTEXT,snapshot=()=>window.ANIA_CORE?.context.getSnapshot();
 const roles=()=>auth()?.roles||[];
 const canRead=()=>roles().some(r=>["teacher","academic_coordinator","institution_admin","platform_admin"].includes(r));
 const canManage=()=>roles().some(r=>["teacher","academic_coordinator","institution_admin","platform_admin"].includes(r));
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const say=(message,bad=false)=>{const n=host.querySelector("#ania-qb-message");if(n)n.innerHTML='<p role="status" style="font-size:12px;color:'+(bad?"#a33b35":"#24745b")+'">'+esc(message)+'</p>';};
 const group=id=>state.groups.find(x=>x.id===id),subject=id=>state.subjects.find(x=>x.id===id),year=id=>state.years.find(x=>x.id===id);
 const assignmentLabel=a=>{const g=group(a.academic_group_id),s=subject(a.subject_id),y=year(g?.academic_year_id);return (s?.name||"Asignatura")+" · "+(g?.name||"Grupo")+" · "+(y?.name||"Año lectivo");};
 async function load(){
  const c=auth(),x=snapshot();if(!db()||!c?.user||!x?.activeInstitutionId)throw new Error("Inicia sesión y selecciona una institución.");
  state.institutionId=x.activeInstitutionId;
  const iid=state.institutionId;
  const [ar,gr,sr,yr,br]=await Promise.all([
   db().from("ania_teacher_assignments").select("id,teacher_membership_id,academic_group_id,subject_id,assignment_status").eq("institution_id",iid).eq("assignment_status","active"),
   db().from("ania_academic_groups").select("id,name,academic_year_id,grade_level_id").eq("institution_id",iid).eq("status","active").order("name"),
   db().from("ania_subjects").select("id,name").eq("institution_id",iid).eq("status","active").order("name"),
   db().from("ania_academic_years").select("id,name,is_current").eq("institution_id",iid).order("starts_on",{ascending:false}),
   db().from("ania_question_banks").select("id,title,description,bank_status,assignment_id,teacher_membership_id,academic_year_id,academic_group_id,subject_id,created_at").eq("institution_id",iid).order("created_at",{ascending:false})
  ]);
  for(const q of [ar,gr,sr,yr,br])if(q.error)throw q.error;
  const memberships=x.memberships||[];
  const own=memberships.find(m=>m.institution_id===iid&&m.user_id===c.user.id);
  state.assignments=(ar.data||[]).filter(a=>!roles().includes("teacher")||a.teacher_membership_id===own?.id);
  state.groups=gr.data||[];state.subjects=sr.data||[];state.years=yr.data||[];state.banks=br.data||[];
  if(state.selectedBankId&&!state.banks.some(b=>b.id===state.selectedBankId))state.selectedBankId=null;
  if(!state.selectedBankId&&state.banks.length)state.selectedBankId=state.banks[0].id;
  await loadQuestions();
 }
 async function loadQuestions(){
  state.questions=[];if(!state.selectedBankId)return;
  const q=await db().from("ania_questions").select("id,bank_id,question_type,prompt,options,difficulty,cognitive_level,question_status,position,created_at").eq("institution_id",state.institutionId).eq("bank_id",state.selectedBankId).order("position").order("created_at",{ascending:false});
  if(q.error)throw q.error;state.questions=q.data||[];
 }
 function optionsFields(){
  return '<div id="ania-qb-options" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:8px"><label class="ania-field">Opción A<input name="option_A" maxlength="1000" placeholder="Texto de la opción A"></label><label class="ania-field">Opción B<input name="option_B" maxlength="1000" placeholder="Texto de la opción B"></label><label class="ania-field">Opción C<input name="option_C" maxlength="1000" placeholder="Texto de la opción C"></label><label class="ania-field">Opción D<input name="option_D" maxlength="1000" placeholder="Texto de la opción D"></label></div>';
 }
 function render(){
  const selected=state.banks.find(b=>b.id===state.selectedBankId);
  const bankOptions=state.banks.map(b=>'<option value="'+esc(b.id)+'" '+(b.id===state.selectedBankId?"selected":"")+'>'+esc(b.title)+' · '+esc(b.bank_status)+'</option>').join("");
  const assignmentOptions=state.assignments.map(a=>'<option value="'+esc(a.id)+'">'+esc(assignmentLabel(a))+'</option>').join("");
  const bankMeta=selected?assignmentLabel(selected):"Sin banco seleccionado";
  const questions=state.questions.map(q=>'<article style="border:1px solid #e4eaf0;border-radius:10px;padding:13px;margin-top:9px"><div style="display:flex;justify-content:space-between;gap:10px;align-items:flex-start"><div><span class="status">'+esc(({single_choice:"Selección única",multiple_choice:"Selección múltiple",true_false:"Verdadero/Falso",short_answer:"Respuesta corta"}[q.question_type]||q.question_type))+'</span> <span style="font-size:11px;color:#68798a">'+esc(({easy:"Básica",medium:"Intermedia",hard:"Avanzada"}[q.difficulty]||q.difficulty))+' · '+esc(q.cognitive_level)+'</span></div><span style="font-size:11px;color:#68798a">'+esc(q.question_status)+'</span></div><p style="font-size:13px;margin:10px 0">'+esc(q.prompt)+'</p>'+(q.options||[]).map(o=>'<div style="font-size:12px;color:#53697b;padding:2px 0">'+esc(o.id)+'. '+esc(o.text)+'</div>').join("")+(canManage()&&q.question_status!=="archived"?'<button type="button" data-question-status="'+esc(q.id)+'" data-next="'+(q.question_status==="published"?"archived":"published")+'" style="margin-top:10px;border:1px solid #dce5ec;border-radius:7px;background:#fff;padding:7px 10px;color:#245b88;font-size:11px">'+(q.question_status==="published"?"Archivar pregunta":"Publicar pregunta")+'</button>':'')+'</article>').join("");
  host.innerHTML='<div class="sectionhead" style="margin-top:25px"><h3>Banco de preguntas</h3><span>Repositorio pedagógico por asignación</span></div><section class="panel" style="padding:20px"><div id="ania-qb-message"></div><label class="ania-field" style="max-width:650px">Banco de preguntas<select id="ania-qb-bank"><option value="">Selecciona un banco…</option>'+bankOptions+'</select></label>'+(selected?'<div style="margin:12px 0 18px"><strong>'+esc(selected.title)+'</strong><div style="font-size:12px;color:#68798a">'+esc(bankMeta)+' · Estado: '+esc(selected.bank_status)+'</div>'+(canManage()&&selected.bank_status!=="archived"?'<button id="ania-qb-bank-publish" type="button" style="margin-top:9px;border:1px solid #dce5ec;border-radius:7px;background:#fff;padding:7px 10px;color:#245b88;font-size:11px">'+(selected.bank_status==="published"?"Archivar banco":"Publicar banco")+'</button>':'')+'</div>':'<p style="font-size:12px;color:#68798a">Aún no hay bancos de preguntas visibles para esta institución.</p>')+
  (canManage()?'<details style="border-top:1px solid #e4eaf0;padding-top:15px"><summary style="cursor:pointer;font-weight:700;color:#245b88">Crear banco de preguntas</summary><form id="ania-qb-create-bank" style="display:grid;gap:10px;margin-top:12px"><label class="ania-field">Asignación docente<select name="assignment_id" required><option value="">Selecciona grupo y asignatura…</option>'+assignmentOptions+'</select></label><label class="ania-field">Nombre del banco<input name="title" required minlength="3" maxlength="160" placeholder="Ej. Comprensión lectora · periodo 1"></label><label class="ania-field">Descripción<textarea name="description" rows="2" maxlength="2000" placeholder="Propósito y alcance del banco"></textarea></label><button type="submit" style="border:0;border-radius:8px;background:#153a5b;color:white;padding:10px 14px;font-weight:700">Crear banco</button></form></details>':'')+
  (selected?'<div style="border-top:1px solid #e4eaf0;margin-top:18px;padding-top:16px"><div class="sectionhead" style="margin:0 0 10px"><h3>Preguntas del banco</h3><span>'+state.questions.length+' registradas</span></div><input id="ania-qb-search" type="search" placeholder="Buscar en el enunciado…" style="width:100%;max-width:480px;padding:10px;border:1px solid #dce5ec;border-radius:8px">'+
  (canManage()?'<details style="margin-top:14px"><summary style="cursor:pointer;font-weight:700;color:#245b88">Agregar pregunta</summary><form id="ania-qb-create-question" style="display:grid;gap:10px;margin-top:12px"><label class="ania-field">Tipo de pregunta<select name="question_type"><option value="single_choice">Selección única</option><option value="multiple_choice">Selección múltiple</option><option value="true_false">Verdadero o falso</option><option value="short_answer">Respuesta corta</option></select></label><label class="ania-field">Enunciado<textarea name="prompt" rows="3" required minlength="5" maxlength="12000" placeholder="Escribe la pregunta con claridad"></textarea></label>'+optionsFields()+'<div id="ania-qb-answer-single"><label class="ania-field">Respuesta correcta<select name="correct_single"><option value="A">Opción A</option><option value="B">Opción B</option><option value="C">Opción C</option><option value="D">Opción D</option></select></label></div><div id="ania-qb-answer-multiple" hidden style="display:grid;gap:6px"><strong style="font-size:12px">Respuestas correctas</strong>'+["A","B","C","D"].map(v=>'<label style="font-size:12px"><input type="checkbox" name="correct_multiple" value="'+v+'"> Opción '+v+'</label>').join("")+'</div><div id="ania-qb-answer-bool" hidden><label class="ania-field">Respuesta correcta<select name="correct_bool"><option value="true">Verdadero</option><option value="false">Falso</option></select></label></div><div id="ania-qb-answer-short" hidden><label class="ania-field">Respuestas aceptadas<input name="accepted_answers" maxlength="1000" placeholder="Respuesta 1 | sinónimo | otra forma"></label></div><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px"><label class="ania-field">Dificultad<select name="difficulty"><option value="easy">Básica</option><option value="medium" selected>Intermedia</option><option value="hard">Avanzada</option></select></label><label class="ania-field">Nivel cognitivo<select name="cognitive_level"><option value="remember">Recordar</option><option value="understand" selected>Comprender</option><option value="apply">Aplicar</option><option value="analyze">Analizar</option><option value="evaluate">Evaluar</option><option value="create">Crear</option></select></label></div><label class="ania-field">Explicación de la respuesta (solo personal autorizado)<textarea name="explanation" rows="2" maxlength="4000" placeholder="Justificación pedagógica de la respuesta"></textarea></label><button type="submit" style="border:0;border-radius:8px;background:#153a5b;color:white;padding:10px 14px;font-weight:700">Guardar pregunta</button></form></details>':'')+
  '<div id="ania-qb-question-list">'+(questions||'<p style="font-size:12px;color:#68798a;margin-top:14px">Este banco todavía no tiene preguntas.</p>')+'</div></div>':'')+'</section><p class="notice">Las claves correctas y explicaciones se almacenan en una tabla separada con permisos más restrictivos. El alumnado no recibe las respuestas correctas desde el banco de preguntas.</p>';
  host.querySelector("#ania-qb-bank")?.addEventListener("change",async e=>{state.selectedBankId=e.target.value||null;try{await loadQuestions();render();}catch(err){say(err.message,true);}});
  host.querySelector("#ania-qb-create-bank")?.addEventListener("submit",createBank);
  host.querySelector("#ania-qb-create-question")?.addEventListener("submit",createQuestion);
  host.querySelector("#ania-qb-create-question [name=question_type]")?.addEventListener("change",toggleAnswerFields);
  host.querySelector("#ania-qb-search")?.addEventListener("input",e=>{const term=e.target.value.toLowerCase();host.querySelectorAll("#ania-qb-question-list article").forEach(card=>{card.hidden=!card.textContent.toLowerCase().includes(term);});});
  host.querySelector("#ania-qb-bank-publish")?.addEventListener("click",changeBankStatus);
  host.querySelectorAll("[data-question-status]").forEach(b=>b.addEventListener("click",changeQuestionStatus));
 }
 function toggleAnswerFields(){
  const form=host.querySelector("#ania-qb-create-question"),type=form?.elements.question_type.value;
  const show=(id,on)=>{const el=host.querySelector(id);if(el)el.hidden=!on;};
  show("#ania-qb-options",["single_choice","multiple_choice"].includes(type));
  show("#ania-qb-answer-single",type==="single_choice");show("#ania-qb-answer-multiple",type==="multiple_choice");show("#ania-qb-answer-bool",type==="true_false");show("#ania-qb-answer-short",type==="short_answer");
 }
 async function createBank(e){
  e.preventDefault();if(state.busy)return;state.busy=true;
  try{
   const form=e.currentTarget,assignment=state.assignments.find(a=>a.id===form.elements.assignment_id.value),g=group(assignment?.academic_group_id);
   if(!assignment||!g)throw new Error("Selecciona una asignación válida.");
   const c=auth(),payload={institution_id:state.institutionId,teacher_membership_id:assignment.teacher_membership_id,assignment_id:assignment.id,academic_year_id:g.academic_year_id,academic_group_id:g.id,subject_id:assignment.subject_id,grade_level_id:g.grade_level_id||null,title:form.elements.title.value.trim(),description:form.elements.description.value.trim(),bank_status:"draft",created_by:c.user.id};
   const result=await db().from("ania_question_banks").insert(payload).select("id").single();if(result.error)throw result.error;
   state.selectedBankId=result.data.id;await load();render();say("Banco creado correctamente y guardado como borrador.");
  }catch(err){say(err.message||"No se pudo crear el banco.",true);}finally{state.busy=false;}
 }
 async function createQuestion(e){
  e.preventDefault();if(state.busy)return;state.busy=true;
  try{
   const form=e.currentTarget,type=form.elements.question_type.value;
   if(!state.selectedBankId)throw new Error("Selecciona un banco.");
   let opts=[],answer={};
   if(type==="single_choice"||type==="multiple_choice"){
    opts=["A","B","C","D"].map(id=>({id,text:form.elements["option_"+id].value.trim()})).filter(o=>o.text);
    if(opts.length<2)throw new Error("Escribe al menos dos opciones.");
    if(type==="single_choice")answer={option_id:form.elements.correct_single.value};
    else {const ids=[...form.querySelectorAll('[name="correct_multiple"]:checked')].map(x=>x.value);if(!ids.length)throw new Error("Selecciona una o más respuestas correctas.");answer={option_ids:ids};}
   }else if(type==="true_false"){opts=[{id:"true",text:"Verdadero"},{id:"false",text:"Falso"}];answer={value:form.elements.correct_bool.value};}
   else {const accepted=form.elements.accepted_answers.value.split("|").map(x=>x.trim()).filter(Boolean);if(!accepted.length)throw new Error("Define al menos una respuesta aceptada.");answer={accepted_answers:accepted};}
   const {data,error}=await db().rpc("ania_create_question",{p_institution_id:state.institutionId,p_bank_id:state.selectedBankId,p_question_type:type,p_prompt:form.elements.prompt.value.trim(),p_options:opts,p_difficulty:form.elements.difficulty.value,p_cognitive_level:form.elements.cognitive_level.value,p_correct_answer:answer,p_explanation:form.elements.explanation.value.trim()});
   if(error)throw error;
   await loadQuestions();render();say("Pregunta guardada en borrador. Su clave quedó protegida por permisos separados.");
  }catch(err){say(err.message||"No se pudo guardar la pregunta.",true);}finally{state.busy=false;}
 }
 async function changeBankStatus(){
  const b=state.banks.find(x=>x.id===state.selectedBankId);if(!b)return;
  const next=b.bank_status==="published"?"archived":"published";
  const {error}=await db().from("ania_question_banks").update({bank_status:next}).eq("id",b.id).eq("institution_id",state.institutionId);
  if(error){say(error.message,true);return;}await load();render();say("Estado del banco actualizado.");
 }
 async function changeQuestionStatus(e){
  const id=e.currentTarget.dataset.questionStatus,next=e.currentTarget.dataset.next;
  const {error}=await db().from("ania_questions").update({question_status:next}).eq("id",id).eq("bank_id",state.selectedBankId).eq("institution_id",state.institutionId);
  if(error){say(error.message,true);return;}await loadQuestions();render();say("Estado de la pregunta actualizado.");
 }
 async function draw(){
  const c=auth(),x=snapshot();if(!c?.ready){host.innerHTML='<section class="panel" style="padding:20px">Validando sesión…</section>';return;}
  if(!c.user){host.innerHTML='<div class="notice">Inicia sesión para consultar el banco de preguntas.</div>';return;}
  if(c.error){host.innerHTML='<div class="notice">'+esc(c.error)+'</div>';return;}
  if(!canRead()){host.innerHTML='<div class="notice">Tu rol no tiene permiso para consultar bancos de preguntas.</div>';return;}
  if(!x?.activeInstitutionId){host.innerHTML='<div class="notice">Selecciona una institución activa.</div>';return;}
  try{await load();render();}catch(e){host.innerHTML='<div class="notice">'+esc(e.message||"No se pudo cargar el banco de preguntas.")+'</div>';}
 }
 window.addEventListener("ania:view",e=>{if(e.detail?.view==="preguntas")draw();});
 window.addEventListener("ania:authorization",()=>{if(document.querySelector('.navitem.active[data-view="preguntas"]'))draw();});
 window.addEventListener("ania:core:institution-context",()=>{if(document.querySelector('.navitem.active[data-view="preguntas"]'))draw();});
 if(document.querySelector('.navitem.active[data-view="preguntas"]'))draw();
})();
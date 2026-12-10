/* ANIA · espacio personal y ejecución segura de simulacros. */
(() => {
 "use strict";
 const host=document.getElementById("ania-workspace");if(!host)return;
 const state={institutionId:null,student:null,enrollments:[],groups:[],years:[],results:[],assessments:[],attendance:[],lessons:[],exams:[],attempts:[],currentAttempt:null,currentExam:null,items:[],questions:[],responses:[],timer:null,busy:false,pendingSaves:0,autoSubmitRequested:false};
 const db=()=>window.ANIA_SUPABASE,auth=()=>window.ANIA_AUTH_CONTEXT,snap=()=>window.ANIA_CORE?.context.getSnapshot();
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const date=v=>v?new Date(v+"T00:00:00").toLocaleDateString("es-CO",{day:"2-digit",month:"short",year:"numeric"}):"Sin fecha";
 const stopTimer=()=>{if(state.timer){clearInterval(state.timer);state.timer=null;}};
 const note=(s,bad=false)=>{const n=host.querySelector("#ania-student-message");if(n)n.innerHTML='<p role="status" style="font-size:12px;color:'+(bad?"#a33b35":"#24745b")+'">'+esc(s)+'</p>';};
 async function load(){
  const c=auth(),x=snap();if(!c?.user||!x?.activeInstitutionId)throw new Error("Inicia sesión y selecciona una institución.");
  state.institutionId=x.activeInstitutionId;
  if(!navigator.onLine){const cached=await window.ANIA_OFFLINE?.cacheGet(c.user.id,"student-space:"+state.institutionId);if(!cached)throw new Error("No hay información estudiantil guardada en este dispositivo. Conéctate para cargarla primero.");for(const key of ["student","enrollments","groups","years","results","assessments","attendance","lessons","exams","attempts"])state[key]=cached[key]||[];return;}
  const link=await db().from("ania_student_membership_links").select("student_id,link_status,verified_at").eq("institution_id",state.institutionId).eq("link_status","active").not("verified_at","is",null).maybeSingle();
  if(link.error)throw link.error;if(!link.data){state.student=null;return;}
  const sr=await db().from("ania_students").select("id,first_names,last_names,student_code,student_status").eq("institution_id",state.institutionId).eq("id",link.data.student_id).maybeSingle();
  if(sr.error)throw sr.error;state.student=sr.data;
  const er=await db().from("ania_enrollments").select("id,academic_year_id,academic_group_id,enrollment_status,enrolled_on").eq("institution_id",state.institutionId).eq("student_id",state.student.id).order("enrolled_on",{ascending:false});
  if(er.error)throw er.error;state.enrollments=er.data||[];
  const groupIds=[...new Set(state.enrollments.map(e=>e.academic_group_id))],yearIds=[...new Set(state.enrollments.map(e=>e.academic_year_id))],enrollmentIds=state.enrollments.map(e=>e.id);
  const [gr,yr,rr,ar,att,lp,ex,at]=await Promise.all([
   groupIds.length?db().from("ania_academic_groups").select("id,name,academic_year_id").eq("institution_id",state.institutionId).in("id",groupIds):Promise.resolve({data:[],error:null}),
   yearIds.length?db().from("ania_academic_years").select("id,name,is_current").eq("institution_id",state.institutionId).in("id",yearIds):Promise.resolve({data:[],error:null}),
   enrollmentIds.length?db().from("ania_assessment_results").select("id,assessment_id,enrollment_id,score,feedback,graded_at").eq("institution_id",state.institutionId).in("enrollment_id",enrollmentIds).order("graded_at",{ascending:false}):Promise.resolve({data:[],error:null}),
   db().from("ania_assessments").select("id,title,subject_id,grading_period_id,due_date,assessment_status").eq("institution_id",state.institutionId).in("assessment_status",["published","closed"]),
   enrollmentIds.length?db().from("ania_attendance_records").select("id,lesson_plan_id,enrollment_id,attendance_status,arrival_time,created_at").eq("institution_id",state.institutionId).in("enrollment_id",enrollmentIds):Promise.resolve({data:[],error:null}),
   groupIds.length?db().from("ania_lesson_plans").select("id,title,scheduled_on,lesson_status,academic_group_id,academic_year_id").eq("institution_id",state.institutionId).in("academic_group_id",groupIds).in("lesson_status",["planned","completed"]).order("scheduled_on",{ascending:false}).limit(20):Promise.resolve({data:[],error:null}),
   db().from("ania_mock_exams").select("id,title,description,duration_minutes,attempts_allowed,shuffle_questions,available_from,available_to,exam_status,academic_group_id,academic_year_id").eq("institution_id",state.institutionId).in("exam_status",["published","closed"]).order("created_at",{ascending:false}),
   db().from("ania_mock_exam_attempts").select("id,exam_id,enrollment_id,attempt_no,attempt_status,started_at,submitted_at,score,max_score").eq("institution_id",state.institutionId).order("started_at",{ascending:false})
  ]);
  for(const q of [gr,yr,rr,ar,att,lp,ex,at])if(q.error)throw q.error;
  state.groups=gr.data||[];state.years=yr.data||[];state.results=rr.data||[];state.assessments=ar.data||[];state.attendance=att.data||[];state.lessons=lp.data||[];state.exams=ex.data||[];state.attempts=at.data||[];
  try{await window.ANIA_OFFLINE?.cachePut(c.user.id,"student-space:"+state.institutionId,{student:state.student,enrollments:state.enrollments,groups:state.groups,years:state.years,results:state.results,assessments:state.assessments,attendance:state.attendance,lessons:state.lessons,exams:state.exams,attempts:state.attempts});}catch(cacheError){console.warn("ANIA: no se pudo guardar el espacio estudiantil offline",cacheError);}
 }
 function examAttempts(examId){return state.attempts.filter(a=>a.exam_id===examId);}
 function examCard(exam){
  const attempts=examAttempts(exam.id),active=attempts.find(a=>a.attempt_status==="in_progress"),last=attempts[0];
  const now=Date.now(),inWindow=(!exam.available_from||new Date(exam.available_from).getTime()<=now)&&(!exam.available_to||new Date(exam.available_to).getTime()>=now);
  const canStart=navigator.onLine&&exam.exam_status==="published"&&inWindow&&!active&&attempts.length<exam.attempts_allowed;
  const score=last&&last.score!==null?'<div style="font-size:12px;color:#53697b;margin-top:5px">Último resultado: <strong>'+Number(last.score).toFixed(2)+' / '+Number(last.max_score||0).toFixed(2)+'</strong></div>':'';
  const action=active?(navigator.onLine?'<button type="button" data-continue-attempt="'+esc(active.id)+'" style="border:0;border-radius:8px;background:#153a5b;color:#fff;padding:8px 12px">Continuar intento</button>':'<span class="status">Conéctate para continuar</span>'):canStart?'<button type="button" data-start-exam="'+esc(exam.id)+'" style="border:0;border-radius:8px;background:#153a5b;color:#fff;padding:8px 12px">Iniciar simulacro</button>':'<span class="status">'+(exam.exam_status==="closed"?"Cerrado":!inWindow?"Fuera de disponibilidad":attempts.length>=exam.attempts_allowed?"Intentos agotados":"Requiere conexión")+'</span>';
  return '<article style="border:1px solid #e4eaf0;border-radius:10px;padding:13px;margin-top:9px"><div style="display:flex;justify-content:space-between;gap:10px;align-items:flex-start"><strong style="font-size:14px">'+esc(exam.title)+'</strong><span class="status">'+esc(exam.exam_status==="closed"?"Cerrado":"Disponible")+'</span></div><p style="font-size:12px;color:#53697b;margin:6px 0">'+esc(exam.description||"Evaluación de práctica")+'</p><div style="font-size:11px;color:#68798a">'+exam.duration_minutes+' min · '+attempts.length+'/'+exam.attempts_allowed+' intentos utilizados</div>'+score+'<div style="margin-top:10px">'+action+'</div></article>';
 }
 function render(){
  if(!state.student){host.innerHTML='<div class="sectionhead" style="margin-top:25px"><h3>Mi espacio</h3></div><div class="notice">Tu cuenta tiene rol de estudiante, pero todavía no está vinculada a una ficha escolar verificada. Solicita al administrador institucional que complete la vinculación.</div>';return;}
  const active=state.enrollments.find(e=>e.enrollment_status==="active"),g=state.groups.find(x=>x.id===active?.academic_group_id),y=state.years.find(x=>x.id===active?.academic_year_id);
  const present=state.attendance.filter(x=>x.attendance_status==="present"||x.attendance_status==="late").length,absent=state.attendance.filter(x=>x.attendance_status==="absent").length;
  const gradeRows=state.results.map(r=>{const a=state.assessments.find(x=>x.id===r.assessment_id);return '<article style="border-bottom:1px solid #edf1f4;padding:10px 0"><div style="display:flex;justify-content:space-between;gap:10px"><strong style="font-size:13px">'+esc(a?.title||"Evaluación")+'</strong><span class="status">'+Number(r.score).toFixed(2)+'</span></div>'+(r.feedback?'<p style="font-size:12px;color:#53697b;margin:5px 0">'+esc(r.feedback)+'</p>':'')+'<small style="color:#68798a">'+esc(r.graded_at?new Date(r.graded_at).toLocaleDateString("es-CO"):"")+'</small></article>';}).join("");
  const lessons=state.lessons.map(l=>'<article style="border-bottom:1px solid #edf1f4;padding:10px 0"><strong style="font-size:13px">'+esc(l.title)+'</strong><div style="font-size:11px;color:#68798a">'+esc(date(l.scheduled_on))+' · '+esc(l.lesson_status==="completed"?"Realizada":"Programada")+'</div></article>').join("");
  const exams=state.exams.map(examCard).join("");
  host.innerHTML='<div class="sectionhead" style="margin-top:25px"><h3>Mi espacio de estudiante</h3><span>Información de tu trayectoria escolar</span></div><section class="panel" style="padding:20px"><div class="eyebrow">Perfil escolar</div><h2 style="margin:7px 0 3px;font-size:22px">'+esc(state.student.first_names+" "+state.student.last_names)+'</h2><p style="margin:0;color:#68798a;font-size:12px">Código: '+esc(state.student.student_code||"No asignado")+' · '+esc(y?.name||"Sin año activo")+' · '+esc(g?.name||"Sin grupo activo")+'</p><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px;margin:18px 0"><div class="stat" style="padding:12px"><small>Registros de asistencia</small><strong style="display:block;font-size:23px">'+state.attendance.length+'</strong></div><div class="stat" style="padding:12px"><small>Presente / tarde</small><strong style="display:block;font-size:23px">'+present+'</strong></div><div class="stat" style="padding:12px"><small>Ausencias</small><strong style="display:block;font-size:23px">'+absent+'</strong></div><div class="stat" style="padding:12px"><small>Calificaciones</small><strong style="display:block;font-size:23px">'+state.results.length+'</strong></div></div><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:22px"><section><h3 style="font-size:15px">Mis calificaciones</h3>'+(gradeRows||'<p style="font-size:12px;color:#68798a">Todavía no hay calificaciones publicadas.</p>')+'</section><section><h3 style="font-size:15px">Mis clases</h3>'+(lessons||'<p style="font-size:12px;color:#68798a">No hay clases programadas disponibles.</p>')+'</section></div><section style="border-top:1px solid #e4eaf0;margin-top:20px;padding-top:16px"><div class="sectionhead" style="margin:0 0 8px"><h3>Simulacros</h3><span>Prácticas disponibles</span></div><div id="ania-student-message"></div>'+(exams||'<p style="font-size:12px;color:#68798a">No hay simulacros disponibles en este momento.</p>')+'</section></section><p class="notice">Esta información se obtiene de tu ficha vinculada y de los registros que la institución ha autorizado para tu cuenta. Los simulacros requieren conexión a internet; las respuestas se guardan en el servidor y se califican allí, sin enviar claves de respuesta al navegador.</p>';
  host.querySelectorAll("[data-start-exam]").forEach(b=>b.addEventListener("click",()=>startExam(b.dataset.startExam)));
  host.querySelectorAll("[data-continue-attempt]").forEach(b=>b.addEventListener("click",()=>openAttempt(b.dataset.continueAttempt)));
 }
 async function startExam(examId){
  if(!navigator.onLine){note("Necesitas conexión a internet para iniciar un simulacro.",true);return;}
  const {data,error}=await db().rpc("ania_start_mock_exam",{p_exam_id:examId});if(error){note(error.message,true);return;}
  await openAttempt(data);
 }
 async function openAttempt(attemptId){
  if(!navigator.onLine){note("Necesitas conexión a internet para abrir o continuar un simulacro.",true);return;}
  stopTimer();
  const a=await db().from("ania_mock_exam_attempts").select("id,exam_id,attempt_no,attempt_status,started_at,submitted_at,score,max_score").eq("id",attemptId).maybeSingle();
  if(a.error||!a.data){note(a.error?.message||"No se encontró el intento.",true);return;}
  state.currentAttempt=a.data;state.currentExam=state.exams.find(x=>x.id===a.data.exam_id)||null;state.items=[];state.questions=[];state.responses=[];
  const r=await db().from("ania_mock_exam_responses").select("id,exam_item_id,question_id,answer,is_correct,awarded_points").eq("attempt_id",attemptId);
  if(r.error){note(r.error.message,true);return;}state.responses=r.data||[];
  if(a.data.attempt_status==="in_progress"){
   const exam=state.currentExam;if(!exam){note("El simulacro ya no está disponible.",true);return;}
   const items=await db().from("ania_mock_exam_items").select("id,question_id,position,points").eq("exam_id",exam.id).eq("institution_id",state.institutionId).order("position");
   if(items.error){note(items.error.message,true);return;}state.items=items.data||[];
   const ids=state.items.map(x=>x.question_id);
   if(ids.length){const qs=await db().from("ania_questions").select("id,question_type,prompt,options").eq("institution_id",state.institutionId).in("id",ids);if(qs.error){note(qs.error.message,true);return;}state.questions=qs.data||[];}
   if(state.currentExam?.shuffle_questions){const hash=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;};state.items.sort((a,b)=>hash(state.currentAttempt.id+":"+a.id)-hash(state.currentAttempt.id+":"+b.id));}
  }
  renderAttempt();
 }
 function answerMarkup(item,q){
  const old=state.responses.find(r=>r.exam_item_id===item.id)?.answer||{};
  if(q.question_type==="single_choice")return (q.options||[]).map(o=>'<label style="display:flex;gap:8px;align-items:flex-start;padding:7px 0;font-size:13px"><input type="radio" name="answer-'+esc(item.id)+'" value="'+esc(o.id)+'" '+(old.option_id===o.id?"checked":"")+'><span>'+esc(o.text)+'</span></label>').join("");
  if(q.question_type==="multiple_choice")return (q.options||[]).map(o=>'<label style="display:flex;gap:8px;align-items:flex-start;padding:7px 0;font-size:13px"><input type="checkbox" data-multi="'+esc(item.id)+'" value="'+esc(o.id)+'" '+((old.option_ids||[]).includes(o.id)?"checked":"")+'><span>'+esc(o.text)+'</span></label>').join("");
  if(q.question_type==="true_false")return '<label class="ania-field">Respuesta<select data-truefalse="'+esc(item.id)+'"><option value="">Selecciona…</option><option value="true" '+(old.value==="true"?"selected":"")+'>Verdadero</option><option value="false" '+(old.value==="false"?"selected":"")+'>Falso</option></select></label>';
  return '<label class="ania-field">Tu respuesta<textarea data-short="'+esc(item.id)+'" rows="3" maxlength="4000" placeholder="Escribe tu respuesta">'+esc(old.text||"")+'</textarea></label>';
 }
 function renderAttempt(){
  const a=state.currentAttempt,e=state.currentExam;if(!a)return;
  if(a.attempt_status!=="in_progress"){
   const correct=state.responses.filter(r=>r.is_correct===true).length,wrong=state.responses.filter(r=>r.is_correct===false).length;
   host.innerHTML='<div class="sectionhead" style="margin-top:25px"><h3>Resultado del simulacro</h3><span>'+esc(e?.title||"Simulacro")+'</span></div><section class="panel" style="padding:20px"><div class="eyebrow">Intento '+a.attempt_no+'</div><h2 style="font-size:30px;margin:8px 0">'+Number(a.score||0).toFixed(2)+' / '+Number(a.max_score||0).toFixed(2)+'</h2><p style="font-size:12px;color:#68798a">'+correct+' respuestas correctas · '+wrong+' incorrectas · '+esc(a.attempt_status==="expired"?"Tiempo agotado":"Entregado y calificado")+'</p><div style="display:grid;gap:8px;margin-top:16px">'+state.responses.map(r=>'<div style="border-bottom:1px solid #edf1f4;padding:8px 0;font-size:12px">'+(r.is_correct?'<span style="color:#24745b">Correcta</span>':'<span style="color:#a33b35">Incorrecta</span>')+' · '+Number(r.awarded_points||0).toFixed(2)+' puntos</div>').join("")+'</div><button id="ania-student-back" type="button" style="margin-top:18px;border:0;border-radius:8px;background:#153a5b;color:white;padding:10px 14px">Volver a mi espacio</button></section>';
   host.querySelector("#ania-student-back")?.addEventListener("click",backToDashboard);return;
  }
  const cards=state.items.map((item,displayIndex)=>{const q=state.questions.find(x=>x.id===item.question_id);if(!q)return "";return '<article style="border:1px solid #e4eaf0;border-radius:10px;padding:14px;margin:10px 0"><div style="display:flex;justify-content:space-between;gap:10px"><span class="status">Pregunta '+(displayIndex+1)+'</span><small style="color:#68798a">'+Number(item.points).toFixed(2)+' puntos</small></div><p style="font-size:14px;line-height:1.5;margin:12px 0">'+esc(q.prompt)+'</p>'+answerMarkup(item,q)+'<div data-save-status="'+esc(item.id)+'" style="font-size:11px;color:#68798a;margin-top:7px"></div><button type="button" data-save-answer="'+esc(item.id)+'" style="margin-top:8px;border:1px solid #dce5ec;border-radius:7px;background:#fff;padding:7px 10px;color:#245b88;font-size:11px">Guardar respuesta</button></article>';}).join("");
  host.innerHTML='<div class="sectionhead" style="margin-top:25px"><h3>'+esc(e?.title||"Simulacro")+'</h3><span>Intento '+a.attempt_no+'</span></div><section class="panel" style="padding:18px"><div style="display:flex;justify-content:space-between;gap:12px;align-items:center;flex-wrap:wrap"><div><div class="eyebrow">Tiempo restante</div><strong id="ania-exam-timer" style="font-size:24px;font-variant-numeric:tabular-nums">--:--</strong></div><span style="font-size:11px;color:#68798a">'+state.items.length+' preguntas</span></div><div id="ania-student-message"></div><div style="margin-top:14px">'+cards+'</div><button id="ania-student-submit-exam" type="button" style="border:0;border-radius:8px;background:#153a5b;color:#fff;padding:11px 15px;font-weight:700;margin-top:12px">Entregar y calificar</button><p style="font-size:11px;color:#68798a;margin-top:10px">Las respuestas se guardan en el servidor al pulsar «Guardar respuesta». Al entregar, la calificación se calcula en la base de datos.</p></section>';
  host.querySelectorAll("[data-save-answer]").forEach(b=>b.addEventListener("click",()=>saveAnswer(b.dataset.saveAnswer)));
  host.querySelector("#ania-student-submit-exam")?.addEventListener("click",()=>submitExam(false));
  startTimer();
 }
 async function saveAnswer(itemId){
  if(!navigator.onLine){note("Conéctate a internet para guardar tu respuesta.",true);return;}
  const item=state.items.find(x=>x.id===itemId),q=state.questions.find(x=>x.id===item?.question_id);if(!item||!q)return;
  let answer={};
  if(q.question_type==="single_choice"){const selected=host.querySelector('input[name="answer-'+itemId+'"]:checked');if(!selected){note("Selecciona una opción.",true);return;}answer={option_id:selected.value};}
  else if(q.question_type==="multiple_choice"){const ids=[...host.querySelectorAll('[data-multi="'+itemId+'"]:checked')].map(x=>x.value);if(!ids.length){note("Selecciona al menos una opción.",true);return;}answer={option_ids:ids};}
  else if(q.question_type==="true_false"){const v=host.querySelector('[data-truefalse="'+itemId+'"]')?.value;if(!v){note("Selecciona verdadero o falso.",true);return;}answer={value:v};}
  else {const v=host.querySelector('[data-short="'+itemId+'"]')?.value.trim();if(!v){note("Escribe tu respuesta.",true);return;}answer={text:v};}
  const status=host.querySelector('[data-save-status="'+itemId+'"]');if(status)status.textContent="Guardando…";
  const saveButton=host.querySelector('[data-save-answer="'+itemId+'"]');if(saveButton)saveButton.disabled=true;
  state.pendingSaves++;const submitButton=host.querySelector("#ania-student-submit-exam");if(submitButton)submitButton.disabled=true;
  try{
   const {data,error}=await db().rpc("ania_save_mock_exam_response",{p_attempt_id:state.currentAttempt.id,p_exam_item_id:itemId,p_answer:answer});
   if(error)throw error;
   const existing=state.responses.find(x=>x.exam_item_id===itemId);if(existing)existing.answer=answer;else state.responses.push({id:data,exam_item_id:itemId,question_id:item.question_id,answer,is_correct:null,awarded_points:null});
   if(status)status.textContent="Respuesta guardada";
  }catch(error){if(status)status.textContent="No guardada";note(error.message,true);}
  finally{state.pendingSaves--;if(saveButton)saveButton.disabled=false;if(submitButton)submitButton.disabled=state.pendingSaves>0;if(state.pendingSaves===0&&state.autoSubmitRequested){state.autoSubmitRequested=false;submitExam(true);}}
 }
 function startTimer(){
  stopTimer();const timer=host.querySelector("#ania-exam-timer");if(!timer)return;
  const ends=new Date(state.currentAttempt.started_at).getTime()+Number(state.currentExam?.duration_minutes||60)*60000;
  const tick=()=>{const remaining=ends-Date.now();if(remaining<=0){timer.textContent="00:00";stopTimer();submitExam(true);return;}const secs=Math.floor(remaining/1000);timer.textContent=String(Math.floor(secs/60)).padStart(2,"0")+":"+String(secs%60).padStart(2,"0");};
  tick();state.timer=setInterval(tick,1000);
 }
 async function submitExam(automatic){
  if(state.busy)return;if(state.pendingSaves>0){if(automatic)state.autoSubmitRequested=true;else note("Espera a que se guarden las respuestas antes de entregar.",true);return;}if(!navigator.onLine){if(automatic)state.autoSubmitRequested=true;note("Se requiere conexión para entregar y calificar el simulacro.",true);return;}
  if(!automatic&&!window.confirm("¿Deseas entregar el simulacro? No podrás modificar tus respuestas después."))return;
  state.busy=true;try{
   const {data,error}=await db().rpc("ania_submit_mock_exam",{p_attempt_id:state.currentAttempt.id});if(error)throw error;
   stopTimer();const result=Array.isArray(data)?data[0]:data;state.currentAttempt={...state.currentAttempt,attempt_status:result?.attempt_status||"graded",score:result?.score??0,max_score:result?.max_score??0,submitted_at:new Date().toISOString()};
   const rr=await db().from("ania_mock_exam_responses").select("id,exam_item_id,question_id,answer,is_correct,awarded_points").eq("attempt_id",state.currentAttempt.id);if(!rr.error)state.responses=rr.data||[];
   renderAttempt();
  }catch(e){note(e.message||"No se pudo entregar el simulacro.",true);}finally{state.busy=false;}
 }
 async function backToDashboard(){stopTimer();state.currentAttempt=null;state.currentExam=null;await draw();}
 async function draw(){
  stopTimer();const c=auth(),x=snap();if(!c?.ready){host.innerHTML="Validando sesión…";return;}
  if(!c.user){host.innerHTML='<div class="notice">Inicia sesión para acceder a tu espacio.</div>';return;}
  if(c.error){host.innerHTML='<div class="notice">'+esc(c.error)+'</div>';return;}
  if(!c.roles?.includes("student")){host.innerHTML='<div class="notice">Este espacio está disponible para cuentas con rol estudiante.</div>';return;}
  if(!x?.activeInstitutionId){host.innerHTML='<div class="notice">Selecciona tu institución.</div>';return;}
  try{await load();render();}catch(e){
   const networkError=/fetch|network|timeout|offline/i.test(String(e.message||""));
   const cached=networkError?await window.ANIA_OFFLINE?.cacheGet(c.user.id,"student-space:"+x.activeInstitutionId):null;
   if(cached){for(const key of ["student","enrollments","groups","years","results","assessments","attendance","lessons","exams","attempts"])state[key]=cached[key]||[];state.institutionId=x.activeInstitutionId;render();return;}
   host.innerHTML='<div class="notice">'+esc(e.message||"No se pudo cargar tu espacio.")+'</div>';
  }
 }
 window.addEventListener("ania:view",e=>{if(e.detail?.view==="mi-espacio")draw();else stopTimer();});
 window.addEventListener("ania:authorization",()=>{if(document.querySelector('.navitem.active[data-view="mi-espacio"]'))draw();});
 window.addEventListener("ania:core:institution-context",()=>{if(document.querySelector('.navitem.active[data-view="mi-espacio"]'))draw();});
 window.addEventListener("online",()=>{if(state.currentAttempt?.attempt_status==="in_progress"&&state.currentExam){const end=new Date(state.currentAttempt.started_at).getTime()+Number(state.currentExam.duration_minutes||60)*60000;if(state.autoSubmitRequested||Date.now()>=end)submitExam(true);}});
 window.addEventListener("beforeunload",stopTimer);
 if(document.querySelector('.navitem.active[data-view="mi-espacio"]'))draw();
})();
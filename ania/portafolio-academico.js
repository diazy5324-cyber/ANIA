/* ANIA · portafolio e historial de evidencias de aprendizaje. */
(() => {
 "use strict";
 const host=document.getElementById("ania-workspace");if(!host)return;
 const db=()=>window.ANIA_SUPABASE,auth=()=>window.ANIA_AUTH_CONTEXT,snap=()=>window.ANIA_CORE?.context.getSnapshot(),roles=()=>auth()?.roles||[];
 const staff=()=>roles().some(r=>["platform_admin","institution_admin","academic_coordinator","teacher"].includes(r));
 const student=()=>roles().includes("student"),guardian=()=>roles().includes("guardian");
 const state={institutionId:null,enrollments:[],students:[],selected:null,results:[],attendance:[],submissions:[],observations:[],recognitions:[],competencyEvidence:[],rubricScores:[],competencies:[],rubricCriteria:[],busy:false};
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const note=(s,bad=false)=>{const n=host.querySelector("#ania-portfolio-note");if(n)n.innerHTML='<p role="status" style="font-size:12px;color:'+(bad?"#a33b35":"#24745b")+'">'+esc(s)+'</p>';};
 const studentName=id=>{const s=state.students.find(x=>x.id===id);return s?[s.first_names,s.last_names].filter(Boolean).join(" "):"Estudiante";};
 async function loadBase(){
  const c=auth(),x=snap();if(!db()||!c?.user||!x?.activeInstitutionId)throw new Error("Inicia sesión y selecciona una institución.");
  if(!staff()&&!student()&&!guardian())throw new Error("Tu rol no tiene acceso al portafolio académico.");
  state.institutionId=x.activeInstitutionId;
  const [e,s]=await Promise.all([
   db().from("ania_enrollments").select("id,student_id,academic_group_id,academic_year_id,enrollment_status,enrolled_on").eq("institution_id",state.institutionId).eq("enrollment_status","active").order("enrolled_on",{ascending:false}),
   db().from("ania_students").select("id,first_names,last_names,student_code").eq("institution_id",state.institutionId).order("last_names")
  ]);
  if(e.error)throw e.error;if(s.error)throw s.error;
  state.enrollments=e.data||[];state.students=s.data||[];
  if(student()||guardian()){
   // RLS must restrict this list to the authenticated student's or verified child's records.
   if(!state.enrollments.length)throw new Error("No hay una vinculación académica visible para esta cuenta.");
  }
  if(!state.selected||!state.enrollments.some(x=>x.id===state.selected))state.selected=state.enrollments[0]?.id||null;
 }
 async function loadEvidence(){
  const id=state.selected;if(!id){state.results=[];state.attendance=[];state.submissions=[];state.observations=[];state.recognitions=[];state.competencyEvidence=[];state.rubricScores=[];state.competencies=[];state.rubricCriteria=[];return;}
  const iid=state.institutionId;
  const [r,a,s,o,n]=await Promise.all([
   db().from("ania_assessment_results").select("id,assessment_id,score,feedback,graded_at,academic_year_id,academic_group_id").eq("institution_id",iid).eq("enrollment_id",id).order("graded_at",{ascending:false}),
   db().from("ania_attendance_records").select("id,attendance_status,created_at,subject_id,notes").eq("institution_id",iid).eq("enrollment_id",id).order("created_at",{ascending:false}).limit(500),
   db().from("ania_activity_submissions").select("id,activity_id,submission_status,submitted_at,score,feedback,content").eq("institution_id",iid).eq("enrollment_id",id).order("submitted_at",{ascending:false}),
   db().from("ania_student_observations").select("id,title,details,observation_type,severity,follow_up_status,follow_up_due,created_at,guardian_visible,competency_id").eq("institution_id",iid).eq("enrollment_id",id).order("created_at",{ascending:false}),
   db().from("ania_student_recognitions").select("id,title,description,recognition_type,recognition_status,issued_at").eq("institution_id",iid).eq("enrollment_id",id).order("created_at",{ascending:false})
  ]);
  for(const q of [r,a,s,o,n])if(q.error)throw q.error;
  state.results=r.data||[];state.attendance=a.data||[];state.submissions=s.data||[];state.observations=o.data||[];state.recognitions=n.data||[];
  const assessmentIds=[...new Set(state.results.map(x=>x.assessment_id).filter(Boolean))];
  const [ce,rs]=await Promise.all([
   assessmentIds.length?db().from("ania_assessment_competencies").select("assessment_id,competency_id,evidence_description").eq("institution_id",iid).in("assessment_id",assessmentIds):{data:[],error:null},
   db().from("ania_rubric_scores").select("assessment_id,criterion_id,level_key,score,feedback,graded_at").eq("institution_id",iid).eq("enrollment_id",id).order("graded_at",{ascending:false})
  ]);
  if(ce.error)throw ce.error;if(rs.error)throw rs.error;
  state.competencyEvidence=ce.data||[];state.rubricScores=rs.data||[];
  const competencyIds=[...new Set([...state.competencyEvidence.map(x=>x.competency_id),...state.observations.map(x=>x.competency_id)].filter(Boolean))],criterionIds=[...new Set(state.rubricScores.map(x=>x.criterion_id).filter(Boolean))];
  const [co,cr]=await Promise.all([
   competencyIds.length?db().from("ania_competencies").select("id,code,name").in("id",competencyIds):{data:[],error:null},
   criterionIds.length?db().from("ania_rubric_criteria").select("id,criterion").in("id",criterionIds):{data:[],error:null}
  ]);
  if(co.error)throw co.error;if(cr.error)throw cr.error;
  state.competencies=co.data||[];state.rubricCriteria=cr.data||[];
 }
 function timeline(){
  const items=[];
  for(const x of state.results)items.push({date:x.graded_at||"",kind:"Evaluación",title:"Resultado de evaluación",detail:"Puntaje: "+x.score,extra:x.feedback||""});
  for(const x of state.attendance)items.push({date:x.created_at||"",kind:"Asistencia",title:({present:"Asistencia",absent:"Inasistencia",late:"Llegada tarde",excused:"Ausencia justificada"})[x.attendance_status]||x.attendance_status,detail:x.notes||""});
  for(const x of state.submissions)items.push({date:x.submitted_at||"",kind:"Actividad",title:"Entrega de actividad",detail:({submitted:"Entregada",graded:"Calificada",late:"Entregada fuera de plazo",returned:"Devuelta"})[x.submission_status]||x.submission_status,extra:x.score==null?"":("Puntaje: "+x.score),feedback:x.feedback||""});
  for(const x of state.observations){const competency=state.competencies.find(c=>c.id===x.competency_id);items.push({date:x.created_at||"",kind:"Acompañamiento",title:x.title,detail:x.details,extra:"Seguimiento: "+x.follow_up_status+(x.competency_id?" · Competencia: "+(competency?.name||"Asociada"):"")});}
  const resultByAssessment=new Map(state.results.map(x=>[x.assessment_id,x]));
  for(const x of state.competencyEvidence){const result=resultByAssessment.get(x.assessment_id),competency=state.competencies.find(c=>c.id===x.competency_id);items.push({date:result?.graded_at||"",kind:"Competencia",title:competency?.name||"Evidencia de competencia",detail:x.evidence_description,extra:competency?.code||"Asociada a evaluación"});}
  for(const x of state.rubricScores){const criterion=state.rubricCriteria.find(c=>c.id===x.criterion_id);items.push({date:x.graded_at||"",kind:"Rúbrica",title:criterion?.criterion||"Criterio de rúbrica",detail:"Nivel: "+x.level_key+" · Puntaje: "+x.score,feedback:x.feedback||""});}
  for(const x of state.recognitions)if(x.recognition_status==="issued")items.push({date:x.issued_at||"",kind:"Reconocimiento",title:x.title,detail:x.description,extra:x.recognition_type});
  return items.sort((a,b)=>String(b.date).localeCompare(String(a.date)));
 }
 function render(){
  const opts=state.enrollments.map(e=>'<option value="'+esc(e.id)+'" '+(e.id===state.selected?"selected":"")+'>'+esc(studentName(e.student_id))+' · '+esc(e.enrolled_on||"Vinculación activa")+'</option>').join("");
  const events=timeline(),attendance=state.attendance.length;
  host.innerHTML='<div class="sectionhead" style="margin-top:25px"><h3>Portafolio e historial académico</h3><span>Evidencias de aprendizaje y acompañamiento</span></div><section class="panel" style="padding:20px"><div id="ania-portfolio-note"></div>'+
   '<label class="ania-field" style="display:block;max-width:650px">Estudiante y vinculación académica<select id="ania-portfolio-enrollment" style="width:100%;padding:10px;border:1px solid #dce5ec;border-radius:8px" '+(state.enrollments.length>1?"":"disabled")+'>'+opts+'</select></label>'+
   '<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(130px,1fr));margin:15px 0"><div class="stat"><div class="stathead">Resultados</div><strong>'+state.results.length+'</strong><small>Evaluaciones registradas</small></div><div class="stat"><div class="stathead">Entregas</div><strong>'+state.submissions.length+'</strong><small>Actividades enviadas</small></div><div class="stat"><div class="stathead">Competencias</div><strong>'+new Set(state.competencyEvidence.map(x=>x.competency_id)).size+'</strong><small>Evidencias vinculadas</small></div><div class="stat"><div class="stathead">Rúbricas</div><strong>'+state.rubricScores.length+'</strong><small>Criterios valorados</small></div><div class="stat"><div class="stathead">Asistencia</div><strong>'+attendance+'</strong><small>Registros disponibles</small></div><div class="stat"><div class="stathead">Evidencias</div><strong>'+events.length+'</strong><small>Elementos en historial</small></div></div>'+
   '<div class="sectionhead"><h3>Trayectoria de aprendizaje</h3><span>'+events.length+' registros</span></div>'+
   (events.length?'<div style="display:grid;gap:9px">'+events.map(x=>'<article style="border:1px solid #e4eaf0;border-radius:10px;padding:12px"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><strong>'+esc(x.title)+'</strong><span class="status">'+esc(x.kind)+'</span></div><div style="font-size:11px;color:#68798a;margin:4px 0">'+esc(x.date?new Date(x.date).toLocaleString("es-CO"):"Fecha no disponible")+'</div><p style="font-size:12px;color:#53697b;white-space:pre-wrap;margin:6px 0">'+esc(x.detail)+'</p>'+(x.extra?'<p style="font-size:11px;color:#53697b;margin:4px 0">'+esc(x.extra)+'</p>':"")+(x.feedback?'<p style="font-size:12px;color:#245b88;margin:5px 0">Retroalimentación: '+esc(x.feedback)+'</p>':"")+'</article>').join("")+'</div>':'<p style="font-size:13px;color:#68798a">Todavía no hay evidencias académicas disponibles para esta vinculación.</p>')+
   '<p class="notice">Este portafolio reúne registros existentes de ANIA. No modifica calificaciones, asistencia ni observaciones; su visibilidad depende de los permisos y políticas RLS de cada registro.</p></section>';
  host.querySelector("#ania-portfolio-enrollment")?.addEventListener("change",async e=>{state.selected=e.target.value;await refresh();});
 }
 async function refresh(){if(state.busy)return;state.busy=true;try{await loadEvidence();render();}catch(e){note(e.message||"No fue posible cargar las evidencias.",true);}finally{state.busy=false;}}
 async function draw(){host.innerHTML='<div class="notice">Cargando portafolio académico…</div>';try{await loadBase();await refresh();}catch(e){host.innerHTML='<div class="notice">'+esc(e.message||"No se pudo abrir el portafolio académico.")+'</div>';}}
 window.addEventListener("ania:view",e=>{if(e.detail?.view==="portafolio")draw();});
 window.addEventListener("ania:authorization",()=>{if(document.querySelector('.navitem.active[data-view="portafolio"]'))draw();});
 window.addEventListener("ania:core:institution-context",()=>{if(document.querySelector('.navitem.active[data-view="portafolio"]'))draw();});
 if(document.querySelector('.navitem.active[data-view="portafolio"]'))draw();
})();

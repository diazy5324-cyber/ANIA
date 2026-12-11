/* ANIA · boletín de seguimiento académico imprimible. */
(() => {
 "use strict";
 const host=document.getElementById("ania-workspace");if(!host)return;
 const state={institutionId:null,students:[],enrollments:[],years:[],periods:[],groups:[],subjects:[],report:null,busy:false};
 const db=()=>window.ANIA_SUPABASE,auth=()=>window.ANIA_AUTH_CONTEXT,snap=()=>window.ANIA_CORE?.context.getSnapshot(),roles=()=>[...new Set([...(auth()?.roles||[]),...(auth()?.globalRoles||[])])];
 const studentRole=()=>roles().includes("student"),staff=()=>roles().some(r=>["platform_admin","institution_admin","academic_coordinator","teacher","administrative_staff"].includes(r));
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const note=(s,bad=false)=>{const n=host.querySelector("#ania-report-message");if(n)n.innerHTML='<p role="status" style="font-size:12px;color:'+(bad?"#a33b35":"#24745b")+'">'+esc(s)+'</p>';};
 async function load(){
  const c=auth(),x=snap();if(!db()||!c?.user||!x?.activeInstitutionId)throw new Error("Inicia sesión y selecciona una institución.");
  state.institutionId=x.activeInstitutionId;const offline=window.ANIA_OFFLINE,key="report-card:bundle:"+state.institutionId;
  if(!navigator.onLine){
   const cached=await offline?.cacheGet(c.user.id,key);if(!cached)throw new Error("No hay datos de boletines guardados. Conéctate y consulta un periodo antes de usar este módulo offline.");
   for(const k of ["students","enrollments","years","periods","groups","subjects"])state[k]=cached[k]||[];
   return;
  }
  const [s,e,y,g,sub]=await Promise.all([
   db().from("ania_students").select("id,first_names,last_names,student_code,student_status").eq("institution_id",state.institutionId).order("last_names"),
   db().from("ania_enrollments").select("id,student_id,academic_year_id,academic_group_id,enrollment_status").eq("institution_id",state.institutionId).order("enrolled_on",{ascending:false}),
   db().from("ania_academic_years").select("id,name,is_current").eq("institution_id",state.institutionId).order("starts_on",{ascending:false}),
   db().from("ania_academic_groups").select("id,name,academic_year_id").eq("institution_id",state.institutionId),
   db().from("ania_subjects").select("id,name").eq("institution_id",state.institutionId)
  ]);
  for(const q of [s,e,y,g,sub])if(q.error)throw q.error;
  state.students=s.data||[];state.enrollments=e.data||[];state.years=y.data||[];state.groups=g.data||[];state.subjects=sub.data||[];
  const ids=state.years.map(z=>z.id),p=ids.length?await db().from("ania_grading_periods").select("id,academic_year_id,name,sequence_no,starts_on,ends_on").in("academic_year_id",ids).order("sequence_no"):{data:[],error:null};
  if(p.error)throw p.error;state.periods=p.data||[];
  try{await offline?.cachePut(c.user.id,key,{students:state.students,enrollments:state.enrollments,years:state.years,periods:state.periods,groups:state.groups,subjects:state.subjects});}catch(cacheError){console.warn("ANIA: no se pudo guardar caché de boletines",cacheError);}
 }
 const studentName=id=>{const s=state.students.find(x=>x.id===id);return s?s.last_names+", "+s.first_names:"Estudiante";};
 const groupName=id=>state.groups.find(x=>x.id===id)?.name||"Grupo";
 const yearName=id=>state.years.find(x=>x.id===id)?.name||"Año lectivo";
 function render(){
  const firstStudent=studentRole()?state.students[0]?.id:"";
  const selectedStudent=firstStudent||state.students[0]?.id||"";
  const enrollments=state.enrollments.filter(e=>e.student_id===selectedStudent);
  const yearOptions=[...new Set(enrollments.map(e=>e.academic_year_id))].map(id=>state.years.find(y=>y.id===id)).filter(Boolean);
  const yearId=yearOptions.find(y=>y.is_current)?.id||yearOptions[0]?.id||"";
  const periodOptions=state.periods.filter(p=>p.academic_year_id===yearId);
  host.innerHTML='<div class="sectionhead" style="margin-top:25px"><h3>Boletín de seguimiento académico</h3><span>Resultados y asistencia por periodo</span></div><section class="panel" style="padding:20px"><div id="ania-report-message"></div><form id="ania-report-form" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px">'+(staff()?'<label class="ania-field">Estudiante<select name="student_id" required><option value="">Selecciona estudiante</option>'+state.students.map(s=>'<option value="'+esc(s.id)+'">'+esc(s.last_names+", "+s.first_names+(s.student_code?" · "+s.student_code:""))+'</option>').join("")+'</select></label>':'<div class="ania-field">Estudiante<strong>'+esc(studentName(selectedStudent))+'</strong><input type="hidden" name="student_id" value="'+esc(selectedStudent)+'"></div>')+'<label class="ania-field">Año lectivo<select name="academic_year_id" required><option value="">Selecciona año</option>'+yearOptions.map(y=>'<option value="'+esc(y.id)+'" '+(y.id===yearId?"selected":"")+'>'+esc(y.name)+'</option>').join("")+'</select></label><label class="ania-field">Periodo<select name="grading_period_id" required><option value="">Selecciona periodo</option>'+periodOptions.map(p=>'<option value="'+esc(p.id)+'">'+esc(p.name)+'</option>').join("")+'</select></label><button type="submit" style="grid-column:1/-1;border:0;border-radius:8px;background:#153a5b;color:#fff;padding:10px;font-weight:700">Generar boletín</button></form><div id="ania-report-preview" style="margin-top:18px"></div></section><p class="notice">El promedio se calcula con el peso de las evaluaciones ya calificadas y publicadas en el periodo y se presenta como porcentaje de seguimiento. La asistencia corresponde al acumulado del año lectivo. No sustituye la escala oficial de calificación de la institución ni un certificado académico.</p>';
  const form=host.querySelector("#ania-report-form");
  form?.elements.student_id?.addEventListener("change",()=>{const id=form.elements.student_id.value,ens=state.enrollments.filter(e=>e.student_id===id),ys=[...new Set(ens.map(e=>e.academic_year_id))].map(x=>state.years.find(y=>y.id===x)).filter(Boolean);form.elements.academic_year_id.innerHTML='<option value="">Selecciona año</option>'+ys.map(y=>'<option value="'+esc(y.id)+'">'+esc(y.name)+'</option>').join("");form.elements.grading_period_id.innerHTML='<option value="">Selecciona periodo</option>';});
  form?.elements.academic_year_id?.addEventListener("change",()=>{const ps=state.periods.filter(p=>p.academic_year_id===form.elements.academic_year_id.value);form.elements.grading_period_id.innerHTML='<option value="">Selecciona periodo</option>'+ps.map(p=>'<option value="'+esc(p.id)+'">'+esc(p.name)+'</option>').join("");});
  form?.addEventListener("submit",generate);
 }
 async function generate(e){
  e.preventDefault();if(state.busy)return;state.busy=true;const form=e.currentTarget,b=form.querySelector("button");b.disabled=true;b.textContent="Generando…";
  try{
   const fd=new FormData(form),studentId=String(fd.get("student_id")),yearId=String(fd.get("academic_year_id")),periodId=String(fd.get("grading_period_id"));
   const enrollment=state.enrollments.find(x=>x.student_id===studentId&&x.academic_year_id===yearId);
   if(!enrollment)throw new Error("No existe una vinculación académica autorizada para ese estudiante y año.");
   const period=state.periods.find(p=>p.id===periodId&&p.academic_year_id===yearId);if(!period)throw new Error("Selecciona un periodo del año elegido.");
   if(!navigator.onLine){
    const cached=await window.ANIA_OFFLINE?.cacheGet(auth().user.id,"report-card:"+state.institutionId+":"+enrollment.id+":"+periodId);
    if(!cached)throw new Error("Este boletín no está guardado en el dispositivo. Conéctate para generarlo por primera vez.");
    state.report=cached;renderReport();note("Boletín consultado desde la copia cifrada local.");return;
   }
   const assessments=await db().from("ania_assessments").select("id,title,subject_id,max_score,weight,assessment_type,assessment_status").eq("institution_id",state.institutionId).eq("academic_year_id",yearId).eq("academic_group_id",enrollment.academic_group_id).eq("grading_period_id",periodId).in("assessment_status",["published","closed"]);
   if(assessments.error)throw assessments.error;
   const a=assessments.data||[],ids=a.map(x=>x.id);
   const [results,attendance]=await Promise.all([
    ids.length?db().from("ania_assessment_results").select("id,assessment_id,score,feedback,graded_at").eq("institution_id",state.institutionId).eq("enrollment_id",enrollment.id).in("assessment_id",ids):Promise.resolve({data:[],error:null}),
    db().from("ania_attendance_records").select("id,attendance_status").eq("institution_id",state.institutionId).eq("enrollment_id",enrollment.id)
   ]);
   if(results.error)throw results.error;if(attendance.error)throw attendance.error;
   const rows=(results.data||[]).map(r=>({...r,assessment:a.find(x=>x.id===r.assessment_id)})).filter(r=>r.assessment);
   const bySubject=new Map();
   for(const r of rows){const id=r.assessment.subject_id;if(!bySubject.has(id))bySubject.set(id,[]);bySubject.get(id).push(r);}
   const subjects=[...bySubject.entries()].map(([id,rs])=>{const total=rs.reduce((n,r)=>n+Number(r.assessment.weight||0),0),weighted=total?rs.reduce((n,r)=>n+(Number(r.score)/Number(r.assessment.max_score))*100*Number(r.assessment.weight||0),0)/total:null;return {id,name:state.subjects.find(s=>s.id===id)?.name||"Asignatura",weighted,rows:rs};});
   const att=attendance.data||[],attendanceStats={total:att.length,present:att.filter(x=>x.attendance_status==="present").length,late:att.filter(x=>x.attendance_status==="late").length,absent:att.filter(x=>x.attendance_status==="absent").length,excused:att.filter(x=>x.attendance_status==="excused").length};
   const totalWeight=rows.reduce((n,r)=>n+Number(r.assessment.weight||0),0),overall=totalWeight?rows.reduce((n,r)=>n+(Number(r.score)/Number(r.assessment.max_score))*100*Number(r.assessment.weight||0),0)/totalWeight:null;
   state.report={studentId,enrollment,period,yearId,rows,subjects,attendanceStats,overall};
   try{await window.ANIA_OFFLINE?.cachePut(auth().user.id,"report-card:"+state.institutionId+":"+enrollment.id+":"+periodId,state.report);}catch(cacheError){console.warn("ANIA: no se pudo guardar el boletín offline",cacheError);}
   renderReport();
  }catch(err){
   if(/fetch|network|timeout|offline/i.test(String(err.message||""))){
    const retry=new FormData(form),sid=String(retry.get("student_id")),yid=String(retry.get("academic_year_id")),pid=String(retry.get("grading_period_id")),en=state.enrollments.find(x=>x.student_id===sid&&x.academic_year_id===yid);
    const cached=en?await window.ANIA_OFFLINE?.cacheGet(auth().user.id,"report-card:"+state.institutionId+":"+en.id+":"+pid):null;
    if(cached){state.report=cached;renderReport();note("Boletín recuperado desde la copia cifrada local.");return;}
   }
   note(err.message||"No fue posible generar el boletín.",true);
  }finally{state.busy=false;if(b.isConnected){b.disabled=false;b.textContent="Generar boletín";}}
 }
 function renderReport(){
  const r=state.report;if(!r)return;
  const p=host.querySelector("#ania-report-preview"),student=state.students.find(s=>s.id===r.studentId);
  if(!p)return;
  p.innerHTML='<style>@media print{body *{visibility:hidden!important}.ania-print-report,.ania-print-report *{visibility:visible!important}.ania-print-report{position:absolute;left:0;top:0;width:100%;background:#fff!important;color:#111!important;padding:22px!important;box-shadow:none!important}.ania-print-report button{display:none!important}}</style><div class="ania-print-report" style="border:1px solid #dce5ec;border-radius:10px;padding:20px;background:#fff;color:#263746"><div style="text-align:center;border-bottom:2px solid #153a5b;padding-bottom:12px"><div style="font-size:11px;letter-spacing:2px;color:#68798a">ANIA · INFORME ACADÉMICO</div><h2 style="margin:7px 0;font-size:22px">'+esc(snap()?.activeInstitutionName||"Institución educativa")+'</h2><strong>Boletín de seguimiento · '+esc(r.period.name)+'</strong></div><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px;margin:16px 0;font-size:12px"><div><b>Estudiante</b><br>'+esc(student?student.last_names+", "+student.first_names:"")+'</div><div><b>Código</b><br>'+esc(student?.student_code||"No asignado")+'</div><div><b>Grupo</b><br>'+esc(groupName(r.enrollment.academic_group_id))+'</div><div><b>Año</b><br>'+esc(yearName(r.yearId))+'</div></div><h3 style="font-size:15px;margin:16px 0 8px">Desempeño por asignatura</h3><table style="width:100%;border-collapse:collapse;font-size:12px"><thead><tr><th style="text-align:left;border-bottom:1px solid #ccd5dd;padding:8px">Asignatura</th><th style="text-align:right;border-bottom:1px solid #ccd5dd;padding:8px">Promedio ponderado</th><th style="text-align:right;border-bottom:1px solid #ccd5dd;padding:8px">Evaluaciones</th></tr></thead><tbody>'+(r.subjects.length?r.subjects.map(s=>'<tr><td style="border-bottom:1px solid #e4eaf0;padding:8px">'+esc(s.name)+'</td><td style="text-align:right;border-bottom:1px solid #e4eaf0;padding:8px">'+(s.weighted===null?"—":s.weighted.toFixed(1)+"%")+'</td><td style="text-align:right;border-bottom:1px solid #e4eaf0;padding:8px">'+s.rows.length+'</td></tr>').join(""):'<tr><td colspan="3" style="padding:12px">No hay calificaciones publicadas en este periodo.</td></tr>')+'</tbody></table><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;margin:15px 0;padding:12px;background:#f4f7f9;border-radius:8px"><strong>Promedio ponderado general: '+(r.overall===null?"Sin datos":r.overall.toFixed(1)+"%")+'</strong><span>Asistencia acumulada del año: '+r.attendanceStats.total+' registros · '+r.attendanceStats.present+' presentes · '+r.attendanceStats.late+' tardanzas · '+r.attendanceStats.absent+' ausencias · '+r.attendanceStats.excused+' excusas</span></div><h3 style="font-size:15px;margin:16px 0 8px">Detalle de evaluaciones</h3><table style="width:100%;border-collapse:collapse;font-size:11px"><thead><tr><th style="text-align:left;border-bottom:1px solid #ccd5dd;padding:7px">Evaluación</th><th style="text-align:left;border-bottom:1px solid #ccd5dd;padding:7px">Asignatura</th><th style="text-align:right;border-bottom:1px solid #ccd5dd;padding:7px">Nota</th><th style="text-align:right;border-bottom:1px solid #ccd5dd;padding:7px">Peso</th></tr></thead><tbody>'+(r.rows.length?r.rows.map(x=>'<tr><td style="border-bottom:1px solid #e4eaf0;padding:7px">'+esc(x.assessment.title)+'</td><td style="border-bottom:1px solid #e4eaf0;padding:7px">'+esc(state.subjects.find(s=>s.id===x.assessment.subject_id)?.name||"Asignatura")+'</td><td style="text-align:right;border-bottom:1px solid #e4eaf0;padding:7px">'+Number(x.score).toFixed(2)+' / '+Number(x.assessment.max_score).toFixed(2)+'</td><td style="text-align:right;border-bottom:1px solid #e4eaf0;padding:7px">'+Number(x.assessment.weight).toFixed(1)+'%</td></tr>').join(""):'<tr><td colspan="4" style="padding:12px">Sin evaluaciones calificadas.</td></tr>')+'</tbody></table><p style="font-size:10px;color:#68798a;margin-top:18px">Documento informativo generado por ANIA. El promedio se expresa en porcentaje ponderado y no reemplaza la escala, boletín oficial ni certificación aprobada por la institución.</p><div style="display:flex;gap:8px;justify-content:flex-end;margin-top:14px"><button type="button" id="ania-report-print" style="border:0;border-radius:8px;background:#153a5b;color:#fff;padding:9px 13px">Imprimir / Guardar como PDF</button></div></div>';
  p.querySelector("#ania-report-print")?.addEventListener("click",()=>window.print());
 }
 async function draw(){
  const c=auth(),x=snap();if(!c?.ready){host.innerHTML='<div class="notice">Validando sesión…</div>';return;}
  if(!c.user){host.innerHTML='<div class="notice">Inicia sesión para consultar boletines.</div>';return;}
  if(c.error){host.innerHTML='<div class="notice">No se pudieron validar tus permisos.</div>';return;}
  if(!roles().some(r=>["platform_admin","institution_admin","academic_coordinator","teacher","administrative_staff","student"].includes(r))){host.innerHTML='<div class="notice">Tu rol no tiene acceso a boletines.</div>';return;}
  if(!x?.activeInstitutionId){host.innerHTML='<div class="notice">Selecciona una institución.</div>';return;}
  try{await load();render();}catch(e){
   const cached=/fetch|network|timeout|offline/i.test(String(e.message||""))?await window.ANIA_OFFLINE?.cacheGet(c.user.id,"report-card:bundle:"+x.activeInstitutionId):null;
   if(cached){state.institutionId=x.activeInstitutionId;for(const k of ["students","enrollments","years","periods","groups","subjects"])state[k]=cached[k]||[];render();note("Conexión no disponible: usando datos académicos guardados localmente.");return;}
   host.innerHTML='<div class="notice">'+esc(e.message||"No se pudo cargar el boletín.")+'</div>';
  }
 }
 window.addEventListener("ania:view",e=>{if(e.detail?.view==="boletines")draw();});
 window.addEventListener("ania:authorization",()=>{if(document.querySelector('.navitem.active[data-view="boletines"]'))draw();});
 window.addEventListener("ania:core:institution-context",()=>{if(document.querySelector('.navitem.active[data-view="boletines"]'))draw();});
 if(document.querySelector('.navitem.active[data-view="boletines"]'))draw();
})();
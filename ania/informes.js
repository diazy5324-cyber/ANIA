/* ANIA · informes agregados por grupo y asignación; no expone listados nominales. */
(() => {
 const host=document.getElementById("ania-workspace");if(!host)return;
 const state={institutionId:null,groups:[],years:[],subjects:[],assignments:[],enrollments:[],lessons:[],attendance:[],assessments:[],results:[],yearId:"",groupId:"",busy:false};
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const ctx=()=>window.ANIA_AUTH_CONTEXT,snap=()=>window.ANIA_CORE?.context.getSnapshot(),db=()=>window.ANIA_SUPABASE;
 const roles=()=>ctx()?.roles||[],canView=()=>roles().some(r=>["teacher","academic_coordinator","institution_admin","platform_admin"].includes(r));
 const note=(s,bad=false)=>{const n=host.querySelector("#ania-report-message");if(n)n.innerHTML='<p role="status" style="font-size:12px;color:'+(bad?"#a33b35":"#53697b")+'">'+esc(s)+'</p>';};
 async function load(){
  const x=snap(),c=ctx();if(!db()||!c?.user||!x?.activeInstitutionId)throw new Error("Inicia sesión y selecciona una institución.");
  state.institutionId=x.activeInstitutionId;
  const iid=state.institutionId;
  const queries=await Promise.all([
   db().from("ania_academic_groups").select("id,name,academic_year_id").eq("institution_id",iid).eq("status","active").order("name"),
   db().from("ania_academic_years").select("id,name,is_current").eq("institution_id",iid).order("starts_on",{ascending:false}),
   db().from("ania_subjects").select("id,name").eq("institution_id",iid).order("name"),
   db().from("ania_teacher_assignments").select("id,academic_group_id,subject_id,teacher_membership_id").eq("institution_id",iid).eq("assignment_status","active"),
   db().from("ania_enrollments").select("id,student_id,academic_group_id,academic_year_id,enrollment_status").eq("institution_id",iid).eq("enrollment_status","active"),
   db().from("ania_lesson_plans").select("id,academic_group_id,academic_year_id,subject_id,assignment_id,lesson_status").eq("institution_id",iid),
   db().from("ania_attendance_records").select("id,academic_group_id,academic_year_id,subject_id,assignment_id,attendance_status").eq("institution_id",iid),
   db().from("ania_assessments").select("id,academic_group_id,academic_year_id,subject_id,assignment_id,max_score,weight,assessment_status").eq("institution_id",iid),
   db().from("ania_assessment_results").select("id,assessment_id,academic_group_id,academic_year_id,enrollment_id,score").eq("institution_id",iid)
  ]);
  for(const q of queries)if(q.error)throw q.error;
  [state.groups,state.years,state.subjects,state.assignments,state.enrollments,state.lessons,state.attendance,state.assessments,state.results]=queries.map(q=>q.data||[]);
  if(!state.yearId)state.yearId=state.years.find(y=>y.is_current)?.id||state.years[0]?.id||"";
  if(state.groupId&&!state.groups.some(g=>g.id===state.groupId))state.groupId="";
 }
 const labelGroup=id=>state.groups.find(g=>g.id===id)?.name||"Grupo";
 const labelSubject=id=>state.subjects.find(s=>s.id===id)?.name||"Asignatura";
 function reportRows(){
  const groups=state.groups.filter(g=>g.academic_year_id===state.yearId&&(!state.groupId||g.id===state.groupId));
  const combos=[];
  for(const a of state.assignments){const g=groups.find(x=>x.id===a.academic_group_id);if(!g)continue;combos.push({assignment:a,group:g});}
  return combos.map(({assignment:a,group:g})=>{
   const enrolled=state.enrollments.filter(e=>e.academic_group_id===g.id&&e.academic_year_id===g.academic_year_id);
   const lessons=state.lessons.filter(l=>l.assignment_id===a.id&&["planned","completed"].includes(l.lesson_status));
   const att=state.attendance.filter(r=>r.assignment_id===a.id);
   const assessments=state.assessments.filter(x=>x.assignment_id===a.id&&x.assessment_status!=="draft");
   const resultIds=new Set(assessments.map(x=>x.id));
   const results=state.results.filter(r=>resultIds.has(r.assessment_id));
   const assessmentMap=new Map(assessments.map(x=>[x.id,x]));
   const weightTotal=results.reduce((sum,r)=>sum+(Number(assessmentMap.get(r.assessment_id)?.weight)||0),0);
   const gradePct=weightTotal?results.reduce((sum,r)=>sum+(Number(r.score)/Number(assessmentMap.get(r.assessment_id)?.max_score||1))*100*(Number(assessmentMap.get(r.assessment_id)?.weight)||0),0)/weightTotal:null;
   const attendanceRate=att.length?((att.filter(r=>["present","late"].includes(r.attendance_status)).length/att.length)*100):null;
   return {group:g,assignment:a,subject:labelSubject(a.subject_id),students:enrolled.length,lessons:lessons.length,attendance:att.length,attendanceRate,assessments:assessments.length,grades:results.length,gradePct};
  });
 }
 function render(){
  const rows=reportRows(),activeStudents=new Set(state.enrollments.filter(e=>e.academic_year_id===state.yearId&&(!state.groupId||e.academic_group_id===state.groupId)).map(e=>e.student_id)).size,years=state.years.map(y=>'<option value="'+esc(y.id)+'" '+(y.id===state.yearId?"selected":"")+'>'+esc(y.name)+'</option>').join("");
  const groups=state.groups.filter(g=>g.academic_year_id===state.yearId).map(g=>'<option value="'+esc(g.id)+'" '+(g.id===state.groupId?"selected":"")+'>'+esc(g.name)+'</option>').join("");
  host.innerHTML='<div class="sectionhead" style="margin-top:25px"><h3>Informes académicos</h3><span>Indicadores agregados con acceso institucional</span></div><section class="panel" style="padding:20px"><div id="ania-report-message"></div><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px"><label class="ania-field">Año lectivo<select id="ania-report-year">'+years+'</select></label><label class="ania-field">Grupo<select id="ania-report-group"><option value="">Todos los grupos</option>'+groups+'</select></label></div><div style="display:flex;gap:10px;flex-wrap:wrap;margin:18px 0"><div class="stat" style="flex:1;min-width:120px;padding:13px"><small>Asignaciones visibles</small><strong style="display:block;font-size:23px">'+rows.length+'</strong></div><div class="stat" style="flex:1;min-width:120px;padding:13px"><small>Estudiantes activos</small><strong style="display:block;font-size:23px">'+activeStudents+'</strong><small>Grupos con asignación</small></div><div class="stat" style="flex:1;min-width:120px;padding:13px"><small>Clases registradas</small><strong style="display:block;font-size:23px">'+rows.reduce((s,r)=>s+r.lessons,0)+'</strong></div></div><div style="overflow:auto"><table style="width:100%;border-collapse:collapse;font-size:12px;min-width:720px"><thead><tr style="text-align:left;color:#68798a;border-bottom:1px solid #e4eaf0"><th style="padding:10px 7px">GRUPO</th><th style="padding:10px 7px">ASIGNATURA</th><th style="padding:10px 7px">ESTUDIANTES</th><th style="padding:10px 7px">CLASES</th><th style="padding:10px 7px">ASISTENCIA</th><th style="padding:10px 7px">EVALUACIONES</th><th style="padding:10px 7px">PROMEDIO</th></tr></thead><tbody>'+(rows.length?rows.map(r=>'<tr style="border-bottom:1px solid #edf1f4"><td style="padding:10px 7px">'+esc(r.group.name)+'</td><td style="padding:10px 7px">'+esc(r.subject)+'</td><td style="padding:10px 7px">'+r.students+'</td><td style="padding:10px 7px">'+r.lessons+'</td><td style="padding:10px 7px">'+(r.attendanceRate===null?"—":r.attendanceRate.toFixed(1)+"%")+'</td><td style="padding:10px 7px">'+r.assessments+' · '+r.grades+' notas</td><td style="padding:10px 7px">'+(r.gradePct===null?"—":r.gradePct.toFixed(1)+"%")+'</td></tr>').join(""):'<tr><td colspan="7" style="padding:16px;color:#68798a">No hay datos autorizados para los filtros seleccionados.</td></tr>')+'</tbody></table></div><p style="font-size:11px;color:#68798a;margin:12px 0 0">Los promedios se expresan en porcentaje y ponderan las calificaciones registradas según el peso de cada evaluación. No se muestran nombres ni documentos personales.</p></section><p class="notice">Los informes se calculan con datos que el servidor ya autorizó mediante RLS. Un valor vacío indica que no hay registros disponibles para ese indicador, no un resultado de cero.</p>';
  host.querySelector("#ania-report-year")?.addEventListener("change",e=>{state.yearId=e.target.value;state.groupId="";render();});
  host.querySelector("#ania-report-group")?.addEventListener("change",e=>{state.groupId=e.target.value;render();});
 }
 async function draw(){
  const c=ctx(),x=snap();if(!c?.ready){host.innerHTML='<section class="panel" style="padding:20px">Validando sesión…</section>';return;}
  if(!c.user){host.innerHTML='<section class="panel" style="padding:20px">Inicia sesión para consultar informes.</section>';return;}
  if(c.error){host.innerHTML='<div class="notice">No se pudieron validar los permisos.</div>';return;}
  if(!canView()){host.innerHTML='<div class="notice">Tu rol no tiene permiso para consultar informes.</div>';return;}
  if(!x?.activeInstitutionId){host.innerHTML='<div class="notice">Selecciona una institución activa.</div>';return;}
  try{await load();render();}catch(e){host.innerHTML='<div class="notice">'+esc(e.message||"No se pudieron cargar los informes.")+'</div>';}
 }
 window.addEventListener("ania:view",e=>{if(e.detail?.view==="informes")draw();});
 window.addEventListener("ania:authorization",()=>{if(document.querySelector('.navitem.active[data-view="informes"]'))draw();});
 window.addEventListener("ania:core:institution-context",()=>{if(document.querySelector('.navitem.active[data-view="informes"]'))draw();});
 if(document.querySelector('.navitem.active[data-view="informes"]'))draw();
})();
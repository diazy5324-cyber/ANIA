/* ANIA · alertas tempranas agregadas; señales pedagógicas, nunca diagnósticos automáticos. */
(() => {
 "use strict";
 const host=document.getElementById("ania-workspace");if(!host)return;
 const state={institutionId:null,groups:[],years:[],enrollments:[],attendance:[],assessments:[],results:[],yearId:"",absenceThreshold:20,gradeThreshold:60};
 const db=()=>window.ANIA_SUPABASE,auth=()=>window.ANIA_AUTH_CONTEXT,snap=()=>window.ANIA_CORE?.context.getSnapshot();
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const roles=()=>auth()?.roles||[],allowed=()=>roles().some(r=>["teacher","academic_coordinator","institution_admin","platform_admin"].includes(r));
 async function fetchAll(build){
  const rows=[],pageSize=500,maxRows=50000;
  for(let offset=0;offset<maxRows;offset+=pageSize){
   const q=await build().order("id",{ascending:true}).range(offset,offset+pageSize-1);
   if(q.error)throw q.error;
   const page=q.data||[];rows.push(...page);
   if(page.length<pageSize)return rows;
  }
  throw new Error("El informe supera el límite de seguridad de 50.000 registros por consulta. Ajusta el periodo o solicita un informe consolidado.");
 }
 async function load(){
  const c=auth(),x=snap();if(!db()||!c?.user||!x?.activeInstitutionId)throw new Error("Inicia sesión y selecciona una institución.");
  state.institutionId=x.activeInstitutionId;
  const iid=state.institutionId;
  const [groups,years,enrollments,attendance,assessments,results]=await Promise.all([
   fetchAll(()=>db().from("ania_academic_groups").select("id,name,academic_year_id").eq("institution_id",iid).eq("status","active")),
   fetchAll(()=>db().from("ania_academic_years").select("id,name,is_current").eq("institution_id",iid)),
   fetchAll(()=>db().from("ania_enrollments").select("id,student_id,academic_group_id,academic_year_id").eq("institution_id",iid).eq("enrollment_status","active")),
   fetchAll(()=>db().from("ania_attendance_records").select("id,enrollment_id,academic_group_id,academic_year_id,attendance_status").eq("institution_id",iid)),
   fetchAll(()=>db().from("ania_assessments").select("id,academic_group_id,academic_year_id,max_score,weight,assessment_status").eq("institution_id",iid).in("assessment_status",["published","closed"])),
   fetchAll(()=>db().from("ania_assessment_results").select("id,assessment_id,enrollment_id,academic_group_id,academic_year_id,score").eq("institution_id",iid))
  ]);
  state.groups=groups;state.years=years.sort((a,b)=>String(b.name).localeCompare(String(a.name)));
  state.enrollments=enrollments;state.attendance=attendance;state.assessments=assessments;state.results=results;
  if(!state.yearId)state.yearId=state.years.find(y=>y.is_current)?.id||state.years[0]?.id||"";
 }
 function aggregate(){
  const groups=state.groups.filter(g=>g.academic_year_id===state.yearId);
  return groups.map(g=>{
   const enrolled=state.enrollments.filter(e=>e.academic_group_id===g.id&&e.academic_year_id===state.yearId);
   let attendanceCases=0,absenceCases=0,studentsWithAttendance=0,lowAttendance=0,studentsWithGrades=0,lowPerformance=0;
   const assessmentMap=new Map(state.assessments.filter(a=>a.academic_group_id===g.id&&a.academic_year_id===state.yearId).map(a=>[a.id,a]));
   for(const e of enrolled){
    const records=state.attendance.filter(a=>a.enrollment_id===e.id&&a.academic_group_id===g.id&&a.academic_year_id===state.yearId);
    attendanceCases+=records.length;const absent=records.filter(a=>a.attendance_status==="absent").length;absenceCases+=absent;
    if(records.length){studentsWithAttendance++;if(absent/records.length*100>=state.absenceThreshold)lowAttendance++;}
    const grades=state.results.filter(r=>r.enrollment_id===e.id&&r.academic_group_id===g.id&&r.academic_year_id===state.yearId).map(r=>({r,a:assessmentMap.get(r.assessment_id)})).filter(x=>x.a&&Number(x.a.max_score)>0);
    if(grades.length){studentsWithGrades++;const totalWeight=grades.reduce((s,x)=>s+Number(x.a.weight||0),0);const avg=totalWeight?grades.reduce((s,x)=>s+(Number(x.r.score)/Number(x.a.max_score))*100*Number(x.a.weight||0),0)/totalWeight:0;if(avg<state.gradeThreshold)lowPerformance++;}
   }
   return {group:g.name,enrolled:enrolled.length,attendanceCases,absenceCases,absenceRate:attendanceCases?absenceCases/attendanceCases*100:null,studentsWithAttendance,lowAttendance,studentsWithGrades,lowPerformance,flagged:Math.max(lowAttendance,lowPerformance)};
  });
 }
 function render(){
  const rows=aggregate(),years=state.years.map(y=>'<option value="'+esc(y.id)+'" '+(y.id===state.yearId?"selected":"")+'>'+esc(y.name)+'</option>').join("");
  const flaggedGroups=rows.filter(r=>r.lowAttendance>0||r.lowPerformance>0).length,absence=rows.reduce((s,r)=>s+r.absenceCases,0),records=rows.reduce((s,r)=>s+r.attendanceCases,0);
  host.innerHTML='<div class="sectionhead" style="margin-top:25px"><h3>Alertas tempranas y acompañamiento</h3><span>Indicadores agregados para orientar apoyos</span></div><section class="panel" style="padding:20px"><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px"><label class="ania-field">Año lectivo<select id="ania-alert-year">'+years+'</select></label><label class="ania-field">Umbral de ausencias (%)<input id="ania-alert-absence" type="number" min="1" max="100" step="1" value="'+state.absenceThreshold+'"></label><label class="ania-field">Umbral de desempeño (%)<input id="ania-alert-grade" type="number" min="1" max="100" step="1" value="'+state.gradeThreshold+'"></label></div><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(135px,1fr));gap:10px;margin:18px 0"><div class="stat" style="padding:13px"><small>Grupos analizados</small><strong style="display:block;font-size:23px">'+rows.length+'</strong></div><div class="stat" style="padding:13px"><small>Casos de ausencia</small><strong style="display:block;font-size:23px">>'+absence+'</strong><small>De '+records+' registros</small></div><div class="stat" style="padding:13px"><small>Señales por grupo</small><strong style="display:block;font-size:23px"'+flaggedGroups+'</strong><small>Con al menos una señal</small></div></div><div style="overflow:auto"><table style="width:100%;border-collapse:collapse;min-width:680px;font-size:12px"><thead><tr style="text-align:left;border-bottom:1px solid #e4eaf0;color:#68798a"><th style="padding:9px">Grupo</th><th>Estudiantes activos</th><th>Ausencias</th><th>Estudiantes con asistencia bajo umbral</th><th>Estudiantes con promedio bajo umbral</th></tr></thead><tbody>'+(rows.length?rows.map(r=>'<tr style="border-bottom:1px solid #edf1f4"><td style="padding:10px 9px">'+esc(r.group)+'</td><td>'+r.enrolled+'</td><td>'+r.absenceCases+(r.absenceRate===null?"":' <span style="color:#68798a">('+r.absenceRate.toFixed(1)+'%)</span>')+'</td><td>'+r.lowAttendance+' / '+r.studentsWithAttendance+'</td><td>'+r.lowPerformance+' / '+r.studentsWithGrades+'</td></tr>').join(""):'<tr><td colspan="5" style="padding:15px;color:#68798a">No hay datos disponibles para el año seleccionado.</td></tr>')+'</tbody></table></div><p style="font-size:11px;color:#68798a;margin-top:12px">Los indicadores se calculan solo con registros visibles según las políticas RLS. Los promedios comparan cada nota con el máximo de su evaluación; no sustituyen el sistema de calificación institucional.</p></section><p class="notice">Estas señales son criterios configurables de apoyo, no diagnósticos, sanciones ni decisiones automáticas. Un grupo puede tener estudiantes que aparecen en ambas categorías; por eso los conteos no se suman como personas únicas. Los datos personales no se muestran en este informe.</p>';
  host.querySelector("#ania-alert-year")?.addEventListener("change",e=>{state.yearId=e.target.value;render();});
  host.querySelector("#ania-alert-absence")?.addEventListener("change",e=>{const n=Number(e.target.value);if(Number.isFinite(n)&&n>=1&&n<=100){state.absenceThreshold=n;render();}});
  host.querySelector("#ania-alert-grade")?.addEventListener("change",e=>{const n=Number(e.target.value);if(Number.isFinite(n)&&n>=1&&n<=100){state.gradeThreshold=n;render();}});
 }
 async function draw(){
  const c=auth(),x=snap();if(!c?.ready){host.innerHTML='<div class="notice">Validando sesión…</div>';return;}
  if(!c.user){host.innerHTML='<div class="notice">Inicia sesión para consultar alertas.</div>';return;}
  if(c.error){host.innerHTML='<div class="notice">No se pudieron validar los permisos.</div>';return;}
  if(!allowed()){host.innerHTML='<div class="notice">Tu rol no tiene acceso a este módulo.</div>';return;}
  if(!x?.activeInstitutionId){host.innerHTML='<div class="notice">Selecciona una institución.</div>';return;}
  try{await load();render();}catch(e){host.innerHTML='<div class="notice">'+esc(e.message||"No se pudieron calcular las alertas.")+'</div>';}
 }
 window.addEventListener("ania:view",e=>{if(e.detail?.view==="alertas")draw();});
 window.addEventListener("ania:authorization",()=>{if(document.querySelector('.navitem.active[data-view="alertas"]'))draw();});
 window.addEventListener("ania:core:institution-context",()=>{if(document.querySelector('.navitem.active[data-view="alertas"]'))draw();});
 if(document.querySelector('.navitem.active[data-view="alertas"]'))draw();
})();
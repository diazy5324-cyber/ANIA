/* ANIA · progreso académico por asignatura y periodo. */
(() => {
 "use strict";
 const host=document.getElementById("ania-workspace");if(!host)return;
 const db=()=>window.ANIA_SUPABASE,auth=()=>window.ANIA_AUTH_CONTEXT,snap=()=>window.ANIA_CORE?.context.getSnapshot(),roles=()=>auth()?.roles||[];
 const state={institutionId:null,enrollments:[],students:[],subjects:[],periods:[],selected:null,results:[],attendance:[],assessments:[],busy:false};
 const staff=()=>roles().some(r=>["platform_admin","institution_admin","academic_coordinator","teacher","administrative_staff"].includes(r));
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const message=(s,bad=false)=>{const n=host.querySelector("#ania-progress-message");if(n)n.innerHTML='<p role="status" style="color:'+(bad?"#a33b35":"#24745b")+';font-size:12px">'+esc(s)+'</p>';};
 const name=id=>{const x=state.students.find(s=>s.id===id);return x?[x.first_names,x.last_names].filter(Boolean).join(" "):"Estudiante";};
 async function loadBase(){
  const c=auth(),x=snap();if(!db()||!c?.user||!x?.activeInstitutionId)throw new Error("Inicia sesión y selecciona una institución.");
  state.institutionId=x.activeInstitutionId;
  const [e,s,y]=await Promise.all([
   db().from("ania_enrollments").select("id,student_id,academic_group_id,academic_year_id,enrollment_status,enrolled_on").eq("institution_id",state.institutionId).eq("enrollment_status","active").order("enrolled_on",{ascending:false}),
   db().from("ania_students").select("id,first_names,last_names,student_code").eq("institution_id",state.institutionId).order("last_names"),
   db().from("ania_academic_years").select("id").eq("institution_id",state.institutionId)
  ]);
  for(const q of [e,s,y])if(q.error)throw q.error;
  state.enrollments=e.data||[];state.students=s.data||[];
  const yearIds=[...new Set((y.data||[]).map(x=>x.id))];
  if(yearIds.length){const p=await db().from("ania_grading_periods").select("id,name,sequence_no,academic_year_id").in("academic_year_id",yearIds).order("sequence_no");if(p.error)throw p.error;state.periods=p.data||[];}else state.periods=[];
  if(!state.enrollments.length)throw new Error("No hay vinculaciones académicas activas visibles para esta cuenta.");
  if(!state.selected||!state.enrollments.some(e=>e.id===state.selected))state.selected=state.enrollments[0].id;
 }
 async function loadProgress(){
  const id=state.selected,iid=state.institutionId;
  const [r,a]=await Promise.all([
   db().from("ania_assessment_results").select("id,assessment_id,academic_year_id,academic_group_id,enrollment_id,score,feedback,graded_at").eq("institution_id",iid).eq("enrollment_id",id).order("graded_at",{ascending:true}),
   db().from("ania_attendance_records").select("id,attendance_status,created_at,enrollment_id").eq("institution_id",iid).eq("enrollment_id",id).order("created_at",{ascending:false}).limit(1000)
  ]);
  if(r.error)throw r.error;if(a.error)throw a.error;
  state.results=r.data||[];state.attendance=a.data||[];
  const ids=[...new Set(state.results.map(x=>x.assessment_id).filter(Boolean))];
  if(ids.length){
   const q=await db().from("ania_assessments").select("id,title,subject_id,grading_period_id,max_score,weight,assessment_type").eq("institution_id",iid).in("id",ids);
   if(q.error)throw q.error;state.assessments=q.data||[];
   const sids=[...new Set(state.assessments.map(x=>x.subject_id).filter(Boolean))];
   if(sids.length){const z=await db().from("ania_subjects").select("id,name").eq("institution_id",iid).in("id",sids);if(z.error)throw z.error;state.subjects=z.data||[];}
  }else{state.assessments=[];state.subjects=[];}
 }
 function render(){
  const subjectMap=new Map(state.subjects.map(x=>[x.id,x.name]));
  const assessMap=new Map(state.assessments.map(x=>[x.id,x]));
  const rows=state.results.map(r=>{const a=assessMap.get(r.assessment_id);const max=Number(a?.max_score);const score=Number(r.score);return {...r,subject:subjectMap.get(a?.subject_id)||"Asignatura sin nombre",title:a?.title||"Evaluación",period:a?.grading_period_id||"",percent:Number.isFinite(max)&&max>0?Math.max(0,Math.min(100,score/max*100)):null};});
  const period=document.getElementById("ania-progress-period")?.value||"all";
  const filtered=rows.filter(r=>period==="all"||r.period===period);
  const groups=new Map();
  for(const r of filtered){if(!groups.has(r.subject))groups.set(r.subject,[]);groups.get(r.subject).push(r);}
  const summaries=[...groups.entries()].map(([subject,list])=>{const valid=list.filter(x=>x.percent!==null);return {subject,count:list.length,avg:valid.length?valid.reduce((s,x)=>s+x.percent,0)/valid.length:null,last:list[list.length-1]};}).sort((a,b)=>a.subject.localeCompare(b.subject));
  const present=state.attendance.filter(x=>["present","late"].includes(x.attendance_status)).length;
  const abs=state.attendance.filter(x=>["absent","excused"].includes(x.attendance_status)).length;
  const total=state.attendance.length,rate=total?present/total*100:null;
  const average=filtered.filter(x=>x.percent!==null);
  const overall=average.length?average.reduce((s,x)=>s+x.percent,0)/average.length:null;
  const enrollmentOptions=state.enrollments.map(e=>'<option value="'+esc(e.id)+'" '+(e.id===state.selected?"selected":"")+'>'+esc(name(e.student_id))+' · '+esc(e.enrolled_on||"Vinculación activa")+'</option>').join("");
  const periodOptions='<option value="all">Todos los periodos</option>'+state.periods.map(p=>'<option value="'+esc(p.id)+'">'+esc(p.name)+'</option>').join("");
  host.innerHTML='<div class="sectionhead" style="margin-top:25px"><h3>Progreso académico</h3><span>Resultados por asignatura y asistencia</span></div><section class="panel" style="padding:20px"><div id="ania-progress-message" aria-live="polite"></div><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:12px"><label style="font-size:12px;color:#53697b">Estudiante<select id="ania-progress-enrollment" style="display:block;width:100%;padding:10px;border:1px solid #dce5ec;border-radius:8px" '+(state.enrollments.length>1?"":"disabled")+'>'+enrollmentOptions+'</select></label><label style="font-size:12px;color:#53697b">Periodo académico<select id="ania-progress-period" style="display:block;width:100%;padding:10px;border:1px solid #dce5ec;border-radius:8px">'+periodOptions+'</select></label></div><div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(145px,1fr))"><div class="stat"><div class="stathead">Promedio de resultados</div><strong>'+(overall===null?"—":overall.toFixed(1)+"%")+'</strong><small>Normalizado respecto al puntaje máximo</small></div><div class="stat"><div class="stathead">Registros de asistencia</div><strong>'+total+'</strong><small>'+present+' asistencias o llegadas tarde</small></div><div class="stat"><div class="stathead">Inasistencias</div><strong>'+abs+'</strong><small>Incluye ausencias justificadas</small></div><div class="stat"><div class="stathead">Asistencia registrada</div><strong>'+(rate===null?"—":rate.toFixed(1)+"%")+'</strong><small>Sobre los registros disponibles</small></div></div><div class="sectionhead"><h3>Desempeño por asignatura</h3><span>'+filtered.length+' resultados</span></div>'+(summaries.length?summaries.map(s=>'<article style="border:1px solid #e4eaf0;border-radius:10px;padding:14px;margin:9px 0"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><strong>'+esc(s.subject)+'</strong><strong>'+(s.avg===null?"Sin escala disponible":s.avg.toFixed(1)+"%")+'</strong></div><div style="height:8px;background:#edf1f4;border-radius:9px;margin:9px 0;overflow:hidden"><div style="height:100%;width:'+(s.avg===null?0:s.avg)+'%;background:#398f9b;border-radius:9px"></div></div><small style="color:#68798a">'+s.count+' evaluaciones · Último resultado: '+esc(s.last?.title||"—")+'</small></article>').join(""):'<p style="font-size:13px;color:#68798a">No hay resultados de evaluación disponibles para los filtros seleccionados.</p>')+'<p class="notice">Indicador descriptivo calculado como puntaje obtenido / puntaje máximo. No reemplaza la escala de valoración, ponderación, promoción ni boletín definido por la institución. La asistencia se calcula únicamente con los registros visibles en ANIA.</p></section>';
  host.querySelector("#ania-progress-period").value=period;
  host.querySelector("#ania-progress-period").addEventListener("change",()=>render());
  host.querySelector("#ania-progress-enrollment").addEventListener("change",async e=>{state.selected=e.target.value;await refresh();});
 }
 async function refresh(){if(state.busy)return;state.busy=true;try{await loadProgress();render();}catch(e){message(e.message||"No fue posible consultar el progreso.",true);}finally{state.busy=false;}}
 async function draw(){host.innerHTML='<div class="notice">Consultando progreso académico…</div>';try{await loadBase();await refresh();}catch(e){host.innerHTML='<div class="notice">'+esc(e.message||"No fue posible abrir el módulo.")+'</div>';}}
 window.addEventListener("ania:view",e=>{if(e.detail?.view==="progreso")draw();});
 window.addEventListener("ania:authorization",()=>{if(document.querySelector('.navitem.active[data-view="progreso"]'))draw();});
 window.addEventListener("ania:core:institution-context",()=>{if(document.querySelector('.navitem.active[data-view="progreso"]'))draw();});
 if(document.querySelector('.navitem.active[data-view="progreso"]'))draw();
})();

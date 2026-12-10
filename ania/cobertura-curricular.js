/* ANIA · seguimiento de cobertura curricular derivado de planes y clases registradas. */
(() => {
 "use strict";
 const host=document.getElementById("ania-workspace");if(!host)return;
 const state={institutionId:null,years:[],groups:[],subjects:[],plans:[],units:[],lessons:[],yearId:"",groupId:""};
 const db=()=>window.ANIA_SUPABASE,auth=()=>window.ANIA_AUTH_CONTEXT,snap=()=>window.ANIA_CORE?.context.getSnapshot();
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 async function load(){
  const c=auth(),x=snap();if(!db()||!c?.user||!x?.activeInstitutionId)throw new Error("Inicia sesión y selecciona una institución.");
  state.institutionId=x.activeInstitutionId;
  const queries=await Promise.all([
   db().from("ania_academic_years").select("id,name,is_current").eq("institution_id",state.institutionId).order("starts_on",{ascending:false}),
   db().from("ania_academic_groups").select("id,name,academic_year_id").eq("institution_id",state.institutionId).order("name"),
   db().from("ania_subjects").select("id,name").eq("institution_id",state.institutionId).order("name"),
   db().from("ania_area_plans").select("id,academic_year_id,academic_group_id,subject_id,title,workflow_status").eq("institution_id",state.institutionId),
   db().from("ania_area_plan_units").select("id,plan_id,academic_year_id,grading_period_id,sequence_no,title,estimated_hours,starts_on,ends_on").eq("institution_id",state.institutionId).order("sequence_no"),
   db().from("ania_lesson_plans").select("id,area_plan_unit_id,academic_year_id,academic_group_id,subject_id,lesson_status,scheduled_on").eq("institution_id",state.institutionId)
  ]);
  for(const q of queries)if(q.error)throw q.error;
  [state.years,state.groups,state.subjects,state.plans,state.units,state.lessons]=queries.map(q=>q.data||[]);
  if(!state.yearId)state.yearId=state.years.find(y=>y.is_current)?.id||state.years[0]?.id||"";
  if(state.groupId&&!state.groups.some(g=>g.id===state.groupId))state.groupId="";
 }
 function rows(){
  const plans=state.plans.filter(p=>p.academic_year_id===state.yearId&&(!state.groupId||p.academic_group_id===state.groupId));
  return plans.map(p=>{
   const units=state.units.filter(u=>u.plan_id===p.id),completed=units.filter(u=>state.lessons.some(l=>l.area_plan_unit_id===u.id&&l.lesson_status==="completed"));
   const lessons=state.lessons.filter(l=>l.academic_year_id===p.academic_year_id&&l.academic_group_id===p.academic_group_id&&l.subject_id===p.subject_id);
   return {plan:p,units,completed,lessons};
  });
 }
 function render(){
  const data=rows(),allUnits=data.reduce((n,r)=>n+r.units.length,0),covered=data.reduce((n,r)=>n+r.completed.length,0),pct=allUnits?Math.round(covered/allUnits*100):0;
  const yearOptions=state.years.map(y=>'<option value="'+esc(y.id)+'" '+(y.id===state.yearId?"selected":"")+'>'+esc(y.name)+'</option>').join("");
  const groupOptions=state.groups.filter(g=>g.academic_year_id===state.yearId).map(g=>'<option value="'+esc(g.id)+'" '+(g.id===state.groupId?"selected":"")+'>'+esc(g.name)+'</option>').join("");
  const subject=id=>state.subjects.find(s=>s.id===id)?.name||"Asignatura",group=id=>state.groups.find(g=>g.id===id)?.name||"Grupo";
  const cards=data.map(r=>{
   const rate=r.units.length?Math.round(r.completed.length/r.units.length*100):0;
   return '<article style="border:1px solid #e4eaf0;border-radius:11px;padding:15px"><div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap"><div><strong>'+esc(r.plan.title)+'</strong><div style="font-size:12px;color:#68798a">'+esc(group(r.plan.academic_group_id))+' · '+esc(subject(r.plan.subject_id))+'</div></div><span class="status">'+esc(r.plan.workflow_status)+'</span></div><div style="height:8px;background:#edf1f4;border-radius:8px;overflow:hidden;margin:13px 0 7px"><div style="height:100%;width:'+rate+'%;background:#328c87"></div></div><div style="display:flex;justify-content:space-between;font-size:12px;color:#53697b"><span>'+r.completed.length+' de '+r.units.length+' unidades con clase completada</span><strong>'+rate+'%</strong></div><div style="font-size:11px;color:#68798a;margin-top:7px">'+r.lessons.filter(l=>l.lesson_status==="completed").length+' clases completadas · '+r.lessons.filter(l=>l.lesson_status==="planned").length+' planeadas</div>'+(r.units.length?'<details style="margin-top:10px"><summary style="cursor:pointer;font-size:12px">Ver unidades</summary><ul style="font-size:12px;color:#53697b;padding-left:19px">'+r.units.map(u=>'<li>'+esc(u.sequence_no)+'. '+esc(u.title)+' — '+(r.completed.some(c=>c.id===u.id)?"Con clase completada":"Sin clase completada")+'</li>').join("")+'</ul></details>':'<p style="font-size:12px;color:#68798a">Este plan aún no tiene unidades registradas.</p>')+'</article>';
  }).join("");
  host.innerHTML='<div class="sectionhead" style="margin-top:25px"><h3>Cobertura curricular</h3><span>Seguimiento derivado de planes de área y planeaciones</span></div><section class="panel" style="padding:20px"><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px"><label class="ania-field">Año lectivo<select id="ania-coverage-year">'+yearOptions+'</select></label><label class="ania-field">Grupo<select id="ania-coverage-group"><option value="">Todos los grupos</option>'+groupOptions+'</select></label></div><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px;margin:16px 0"><div class="stat" style="padding:14px"><small>Planes visibles</small><strong style="display:block;font-size:24px">'+data.length+'</strong></div><div class="stat" style="padding:14px"><small>Unidades curriculares</small><strong style="display:block;font-size:24px">'+allUnits+'</strong></div><div class="stat" style="padding:14px"><small>Unidades con clase completada</small><strong style="display:block;font-size:24px">'+covered+'</strong></div><div class="stat" style="padding:14px"><small>Indicador de avance</small><strong style="display:block;font-size:24px">'+pct+'%</strong></div></div><div style="display:grid;gap:10px">'+(cards||'<p style="font-size:13px;color:#68798a">No hay planes de área visibles para este periodo y filtro.</p>')+'</div></section><p class="notice">Este indicador mide unidades del plan de área que tienen al menos una planeación de clase marcada como completada. No equivale por sí solo a una certificación de cobertura ni evalúa la calidad o profundidad del aprendizaje.</p>';
  host.querySelector("#ania-coverage-year")?.addEventListener("change",e=>{state.yearId=e.target.value;state.groupId="";render();});
  host.querySelector("#ania-coverage-group")?.addEventListener("change",e=>{state.groupId=e.target.value;render();});
 }
 async function draw(){
  const c=auth(),x=snap();if(!c?.ready){host.innerHTML='<div class="notice">Validando sesión…</div>';return;}
  if(!c.user){host.innerHTML='<div class="notice">Inicia sesión para consultar la cobertura curricular.</div>';return;}
  if(c.error){host.innerHTML='<div class="notice">No se pudieron validar tus permisos.</div>';return;}
  if(!["platform_admin","institution_admin","academic_coordinator","teacher"].some(r=>(c.roles||[]).includes(r))){host.innerHTML='<div class="notice">Tu rol no tiene acceso a este informe.</div>';return;}
  if(!x?.activeInstitutionId){host.innerHTML='<div class="notice">Selecciona una institución activa.</div>';return;}
  try{await load();render();}catch(e){host.innerHTML='<div class="notice">'+esc(e.message||"No se pudo cargar la cobertura curricular.")+'</div>';}
 }
 window.addEventListener("ania:view",e=>{if(e.detail?.view==="cobertura")draw();});
 window.addEventListener("ania:authorization",()=>{if(document.querySelector('.navitem.active[data-view="cobertura"]'))draw();});
 window.addEventListener("ania:core:institution-context",()=>{if(document.querySelector('.navitem.active[data-view="cobertura"]'))draw();});
 if(document.querySelector('.navitem.active[data-view="cobertura"]'))draw();
})();
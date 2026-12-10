/* ANIA · planeación de clases persistente, limitada por asignación y RLS. */
(() => {
 const host=document.getElementById("ania-workspace"); if(!host)return;
 const state={institutionId:null,groups:[],subjects:[],years:[],periods:[],assignments:[],lessons:[],areaUnits:[],areaPlans:[],learningResources:[],membershipId:null,busy:false};
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const roles=()=>window.ANIA_AUTH_CONTEXT?.roles||[];
 const isTeacher=()=>roles().includes("teacher");
 const snap=()=>window.ANIA_CORE?.context.getSnapshot();
 const reviewer=()=>roles().some(r=>["institution_admin","academic_coordinator","platform_admin"].includes(r));
 const msg=(s,ok=false)=>{const el=host.querySelector("#ania-lesson-message");if(el)el.innerHTML='<p role="status" style="font-size:12px;color:'+(ok?"#24745b":"#a33b35")+'">'+esc(s)+'</p>';};
 async function load(){
  const db=window.ANIA_SUPABASE,ctx=window.ANIA_AUTH_CONTEXT,x=snap();
  if(!db||!ctx?.user||!x?.activeInstitutionId)throw new Error("Inicia sesión y selecciona una institución.");
  state.institutionId=x.activeInstitutionId;const iid=state.institutionId;
  const own=(x.memberships||[]).find(m=>m.institution_id===iid&&m.user_id===ctx.user.id);state.membershipId=own?.id||null;
  const offline=window.ANIA_OFFLINE,cacheKey="planning:"+iid;
  const useCache=async()=>{const cached=await offline?.cacheGet(ctx.user.id,cacheKey);if(!cached)throw new Error("No hay planeaciones guardadas en este dispositivo. Conéctate y abre el módulo antes de trabajar sin internet.");state.groups=cached.groups||[];state.subjects=cached.subjects||[];state.years=cached.years||[];state.assignments=cached.assignments||[];state.lessons=cached.lessons||[];state.periods=cached.periods||[];state.areaUnits=cached.areaUnits||[];state.areaPlans=cached.areaPlans||[];state.learningResources=cached.learningResources||[];};
  if(!navigator.onLine){await useCache();return;}
  try{
   const [g,s,y,a,l]=await Promise.all([
    db.from("ania_academic_groups").select("id,name,academic_year_id").eq("institution_id",iid).eq("status","active").order("name"),
    db.from("ania_subjects").select("id,name").eq("institution_id",iid).eq("status","active").order("name"),
    db.from("ania_academic_years").select("id,name").eq("institution_id",iid).order("starts_on",{ascending:false}),
    db.from("ania_teacher_assignments").select("id,teacher_membership_id,academic_group_id,subject_id,assignment_status").eq("institution_id",iid).eq("assignment_status","active"),
    db.from("ania_lesson_plans").select("id,institution_id,academic_year_id,academic_group_id,subject_id,teacher_membership_id,assignment_id,grading_period_id,title,learning_objective,lesson_sequence,activities,resources,assessment_evidence,scheduled_on,starts_at,ends_at,lesson_status,completion_notes,created_by,created_at,updated_at").eq("institution_id",iid).order("scheduled_on",{ascending:true})
   ]);
   for(const r of [g,s,y,a,l])if(r.error)throw r.error;
   state.groups=g.data||[];state.subjects=s.data||[];state.years=y.data||[];state.assignments=a.data||[];state.lessons=l.data||[];
   const [units,plans]=await Promise.all([db.from("ania_area_plan_units").select("id,plan_id,title,sequence_no,grading_period_id").eq("institution_id",iid).order("sequence_no"),db.from("ania_area_plans").select("id,academic_year_id,academic_group_id,subject_id,title").eq("institution_id",iid)]);
   if(units.error)throw units.error;if(plans.error)throw plans.error;state.areaUnits=units.data||[];state.areaPlans=plans.data||[];
   const resourceAssignments=state.assignments.map(v=>v.id);state.learningResources=[];
   if(resourceAssignments.length){const rr=await db.from("ania_learning_resources").select("id,assignment_id,title,description,resource_type,resource_status,topic,curriculum_unit_id").eq("institution_id",iid).eq("resource_status","published").in("assignment_id",resourceAssignments);if(!rr.error)state.learningResources=rr.data||[];}
   const ids=state.years.map(z=>z.id);
   const p=ids.length?await db.from("ania_grading_periods").select("id,academic_year_id,name,sequence_no").in("academic_year_id",ids).order("sequence_no"):{data:[],error:null};
   if(p.error)throw p.error;state.periods=p.data||[];
   try{await offline?.cachePut(ctx.user.id,cacheKey,{groups:state.groups,subjects:state.subjects,years:state.years,assignments:state.assignments,lessons:state.lessons,periods:state.periods,areaUnits:state.areaUnits,areaPlans:state.areaPlans,learningResources:state.learningResources});}catch(cacheError){console.warn("ANIA: no se pudo guardar la planeación offline",cacheError);}
  }catch(error){
   if(error?.name==="TypeError"||/failed to fetch|network|load failed/i.test(String(error?.message||""))){await useCache();return;}
   throw error;
  }
 }
 const group=id=>state.groups.find(x=>x.id===id);
 const subject=id=>state.subjects.find(x=>x.id===id);
 const year=id=>state.years.find(x=>x.id===id);
 const assigned=()=>state.assignments.filter(a=>a.teacher_membership_id===state.membershipId);
 function institutionPicker(){
  const x=snap(),opts=(x?.memberships||[]).map(m=>({id:m.institution_id,name:m.ania_institutions?.display_name||m.ania_institutions?.legal_name||"Institución"}));
  return '<label style="display:grid;gap:6px;max-width:520px;font-size:12px">Institución activa<select id="ania-lesson-institution"><option value="">Selecciona…</option>'+opts.map(o=>'<option value="'+esc(o.id)+'" '+(o.id===state.institutionId?"selected":"")+'>'+esc(o.name)+'</option>').join("")+'</select></label>';
 }
 function render(){
  const ownAssignments=assigned();
  const assignmentOptions=ownAssignments.map(a=>{const g=group(a.academic_group_id),s=subject(a.subject_id),y=g&&year(g.academic_year_id);return g&&s&&y?'<option value="'+esc(a.id)+'" data-year="'+esc(y.id)+'">'+esc(s.name+" · "+g.name+" · "+y.name)+'</option>':""}).join("");
  const periods=state.periods.map(p=>'<option value="'+esc(p.id)+'" data-year="'+esc(p.academic_year_id)+'">'+esc(p.name)+'</option>').join("");
  const unitOptions=state.areaUnits.map(u=>{const plan=state.areaPlans.find(x=>x.id===u.plan_id);return plan?'<option value="'+esc(u.id)+'" data-group="'+esc(plan.academic_group_id)+'" data-subject="'+esc(plan.subject_id)+'" data-year="'+esc(plan.academic_year_id)+'">'+esc((u.sequence_no?u.sequence_no+". ":"")+u.title)+'</option>':""}).join("");
  const resourceOptions=state.learningResources.map(x=>'<option value="'+esc(x.id)+'">'+esc(x.title+(x.topic?" · "+x.topic:""))+'</option>').join("");
  host.innerHTML='<div class="sectionhead" style="margin-top:25px"><h3>Planeación de clases</h3><span>Programación pedagógica conectada a Supabase</span></div><section class="panel" style="padding:20px">'+institutionPicker()+'<div id="ania-lesson-message" aria-live="polite"></div>'+
   (isTeacher()&&ownAssignments.length?'<h3 style="margin:20px 0 8px">Preparador guiado de clases</h3><p class="notice">Organiza cada sesión con una estructura didáctica editable, una unidad curricular y recursos publicados. La IA generativa se habilitará cuando exista un proveedor configurado de forma segura; este flujo no simula IA.</p><form id="ania-lesson-form" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px">'+
   '<label class="ania-field">Grupo y asignatura<select name="assignment_id" required><option value="">Selecciona asignación</option>'+assignmentOptions+'</select></label>'+
   '<label class="ania-field">Periodo<select name="grading_period_id" required><option value="">Selecciona periodo</option>'+periods+'</select></label>'+
   '<label class="ania-field">Unidad curricular<select name="area_plan_unit_id"><option value="">Sin unidad asociada</option>'+unitOptions+'</select></label>'+
   '<label class="ania-field" style="grid-column:1/-1">Título de la clase<input name="title" maxlength="180" required placeholder="Tema o propósito de la sesión"></label>'+
   '<label class="ania-field">Fecha<input name="scheduled_on" type="date"></label><label class="ania-field">Hora inicial<input name="starts_at" type="time"></label><label class="ania-field">Hora final<input name="ends_at" type="time"></label>'+
   '<label class="ania-field" style="grid-column:1/-1">Objetivo de aprendizaje<textarea name="learning_objective" rows="2" maxlength="8000"></textarea></label>'+
   '<label class="ania-field" style="grid-column:1/-1">Secuencia didáctica<textarea name="lesson_sequence" rows="3" maxlength="16000" placeholder="Inicio, desarrollo y cierre"></textarea></label>'+
   '<div style="grid-column:1/-1;display:flex;gap:8px;flex-wrap:wrap"><button type="button" id="ania-lesson-scaffold" style="border:1px solid #dce5ec;background:#fff;border-radius:8px;padding:8px 11px">Insertar estructura didáctica base</button><label class="ania-field" style="min-width:220px;flex:1">Recurso publicado<select id="ania-lesson-resource"><option value="">Seleccionar recurso de biblioteca</option>'+resourceOptions+'</select></label><button type="button" id="ania-lesson-add-resource" style="align-self:end;border:1px solid #dce5ec;background:#fff;border-radius:8px;padding:8px 11px">Agregar a materiales</button></div>'+
   '<label class="ania-field" style="grid-column:1/-1">Actividades<textarea name="activities" rows="2" maxlength="16000"></textarea></label>'+
   '<label class="ania-field" style="grid-column:1/-1">Recursos y materiales<textarea name="resources" rows="2" maxlength="8000"></textarea></label>'+
   '<label class="ania-field" style="grid-column:1/-1">Evidencias y evaluación<textarea name="assessment_evidence" rows="2" maxlength="8000"></textarea></label>'+
   '<button type="submit" style="grid-column:1/-1;border:0;border-radius:8px;background:#153a5b;color:#fff;padding:11px;font-weight:700">Guardar planeación</button></form>':(isTeacher()?'<p class="notice">Tu cuenta aún no tiene asignaciones docentes activas para esta institución.</p>':'') )+
   '<h3 style="margin:24px 0 10px">Clases programadas</h3><div style="display:grid;gap:10px">'+(state.lessons.length?state.lessons.map(l=>{const g=group(l.academic_group_id),s=subject(l.subject_id),mine=l.teacher_membership_id===state.membershipId,editable=mine&&isTeacher()&&navigator.onLine&&["draft","planned"].includes(l.lesson_status);return '<article style="border:1px solid #e4eaf0;border-radius:10px;padding:14px"><div style="display:flex;justify-content:space-between;gap:8px"><strong>'+esc(l.title)+'</strong><span class="status">'+esc(l.lesson_status)+'</span></div><small style="color:#68798a">'+esc((s?.name||"Asignatura")+" · "+(g?.name||"Grupo")+" · "+(l.scheduled_on||"Sin fecha")+(l.area_plan_unit_id?" · "+(state.areaUnits.find(u=>u.id===l.area_plan_unit_id)?.title||"Unidad curricular"):""))+'</small><details style="margin-top:9px"><summary>Ver planeación</summary><div style="white-space:pre-wrap;font-size:12px;color:#53697b;margin-top:8px">'+esc("Objetivo: "+(l.learning_objective||"—")+"\nSecuencia: "+(l.lesson_sequence||"—")+"\nActividades: "+(l.activities||"—")+"\nRecursos: "+(l.resources||"—")+"\nEvidencias: "+(l.assessment_evidence||"—"))+'</div></details>'+(editable&&l.lesson_status==="draft"?'<button type="button" data-plan="'+esc(l.id)+'" style="margin-top:10px;border:1px solid #dce5ec;background:#fff;border-radius:7px;padding:7px 10px">Marcar como programada</button>':'')+'</article>'}).join(""):'<p style="font-size:13px;color:#68798a">No hay planeaciones registradas. No se cargan ejemplos ficticios.</p>')+'</div></section><p class="notice">Cada clase queda limitada a la asignación docente activa. La base de datos valida institución, grupo, asignatura y permisos mediante RLS.</p>';
  host.querySelector("#ania-lesson-institution")?.addEventListener("change",e=>{if(e.target.value){window.ANIA_CORE.context.select(e.target.value);draw();}});
  host.querySelector("#ania-lesson-form")?.addEventListener("submit",create);
  host.querySelector("#ania-lesson-scaffold")?.addEventListener("click",()=>{const f=host.querySelector("#ania-lesson-form");if(!f)return;const templates={lesson_sequence:"INICIO (10 min): activar saberes previos y presentar el propósito.\\nDESARROLLO (25 min): modelar el concepto, explorar ejemplos y resolver dudas.\\nAPLICACIÓN (15 min): resolver un reto o actividad contextualizada.\\nCIERRE (10 min): socializar hallazgos, verificar comprensión y acordar próximos pasos.",activities:"1. Pregunta orientadora y exploración inicial.\\n2. Explicación breve con ejemplo guiado.\\n3. Trabajo individual o colaborativo.\\n4. Puesta en común y retroalimentación.",assessment_evidence:"Evidencia: producto o desempeño observable de la actividad.\\nCriterios: comprensión del concepto, aplicación, argumentación y comunicación."};for(const [k,v] of Object.entries(templates))if(!f.elements[k].value.trim())f.elements[k].value=v;msg("Se insertó una estructura editable. Ajusta tiempos y actividades al grupo.",true);});
  host.querySelector("#ania-lesson-add-resource")?.addEventListener("click",()=>{const f=host.querySelector("#ania-lesson-form"),id=host.querySelector("#ania-lesson-resource")?.value,r=state.learningResources.find(x=>x.id===id);if(!r||!f)return;const field=f.elements.resources,line="• "+r.title+(r.topic?" — "+r.topic:"")+(r.description?" — "+r.description:"");field.value=[field.value.trim(),line].filter(Boolean).join("\\n");msg("Recurso agregado a la planeación.",true);});
  host.querySelectorAll("[data-plan]").forEach(b=>b.addEventListener("click",()=>markPlanned(b.dataset.plan,b)));
  const form=host.querySelector("#ania-lesson-form");
  if(form){const assignment=form.elements.assignment_id,period=form.elements.grading_period_id,unit=form.elements.area_plan_unit_id;assignment.addEventListener("change",()=>{const aid=assignment.value,a=state.assignments.find(x=>x.id===aid),g=a&&group(a.academic_group_id),yr=g?.academic_year_id;[...period.options].forEach(o=>{if(o.value)o.hidden=o.dataset.year!==yr;});period.value="";[...unit.options].forEach(o=>{if(o.value)o.hidden=!(o.dataset.group===a?.academic_group_id&&o.dataset.subject===a?.subject_id&&o.dataset.year===yr);});unit.value="";});}
 }
 async function create(e){
  e.preventDefault();if(state.busy)return;state.busy=true;const f=e.currentTarget,b=f.querySelector("button");b.disabled=true;b.textContent="Guardando…";
  try{
   const fd=new FormData(f),a=state.assignments.find(x=>x.id===String(fd.get("assignment_id")));
   if(!a||a.teacher_membership_id!==state.membershipId)throw new Error("Selecciona una asignación docente propia y activa.");
   const g=group(a.academic_group_id);if(!g)throw new Error("El grupo no está disponible.");
   const start=String(fd.get("starts_at")||"")||null,end=String(fd.get("ends_at")||"")||null;if(start&&end&&start>=end)throw new Error("La hora inicial debe ser anterior a la final.");
   const user=window.ANIA_AUTH_CONTEXT.user;
   const payload={id:crypto.randomUUID(),institution_id:state.institutionId,academic_year_id:g.academic_year_id,academic_group_id:g.id,subject_id:a.subject_id,teacher_membership_id:state.membershipId,assignment_id:a.id,grading_period_id:String(fd.get("grading_period_id")),area_plan_unit_id:String(fd.get("area_plan_unit_id")||"")||null,title:String(fd.get("title")||"").trim(),scheduled_on:String(fd.get("scheduled_on")||"")||null,starts_at:start,ends_at:end,learning_objective:String(fd.get("learning_objective")||"").trim(),lesson_sequence:String(fd.get("lesson_sequence")||"").trim(),activities:String(fd.get("activities")||"").trim(),resources:String(fd.get("resources")||"").trim(),assessment_evidence:String(fd.get("assessment_evidence")||"").trim(),lesson_status:"draft",created_by:user.id};
   if(!navigator.onLine){
    const offline=window.ANIA_OFFLINE;if(!offline)throw new Error("El almacenamiento offline no está disponible.");
    await offline.enqueueLessonPlan(user.id,payload);state.lessons=[...state.lessons,payload];
    await offline.cachePut(user.id,"planning:"+state.institutionId,{groups:state.groups,subjects:state.subjects,years:state.years,assignments:state.assignments,lessons:state.lessons,periods:state.periods,areaUnits:state.areaUnits,areaPlans:state.areaPlans,learningResources:state.learningResources});
    render();msg("Planeación guardada en este dispositivo. Quedó pendiente de sincronización y validación del servidor.",true);
   }else{
    const {error}=await window.ANIA_SUPABASE.from("ania_lesson_plans").insert(payload);if(error)throw error;
    await load();render();msg("Planeación guardada.",true);
   }
  }catch(err){msg(err.message||"No se pudo guardar la planeación.");}
  finally{state.busy=false;if(b.isConnected){b.disabled=false;b.textContent="Guardar planeación";}}
 }
 async function markPlanned(id,b){
  if(!navigator.onLine){msg("Cambiar el estado de una planeación requiere conexión. La nueva planeación sí puede quedar en cola offline.");return;}
  if(state.busy)return;state.busy=true;b.disabled=true;
  try{const {error}=await window.ANIA_SUPABASE.from("ania_lesson_plans").update({lesson_status:"planned"}).eq("id",id);if(error)throw error;await load();render();msg("Clase marcada como programada.",true);}
  catch(err){msg(err.message||"No se pudo actualizar la clase.");}finally{state.busy=false;}
 }
 async function draw(){
  const c=window.ANIA_AUTH_CONTEXT,x=snap();
  if(!c?.ready){host.innerHTML='<section class="panel" style="padding:20px">Validando sesión…</section>';return;}
  if(!c.user){host.innerHTML='<section class="panel" style="padding:20px">Inicia sesión para consultar la planeación de clases.</section>';return;}
  if(c.error){host.innerHTML='<div class="notice">No se pudieron validar los permisos. El módulo permanece bloqueado.</div>';return;}
  if(!isTeacher()&&!reviewer()){host.innerHTML='<div class="notice">Tu rol no tiene acceso a este módulo.</div>';return;}
  if(!x?.activeInstitutionId){host.innerHTML='<section class="panel" style="padding:20px">'+institutionPicker()+'</section>';host.querySelector("#ania-lesson-institution")?.addEventListener("change",e=>{if(e.target.value){window.ANIA_CORE.context.select(e.target.value);draw();}});return;}
  try{await load();render();}catch(err){host.innerHTML='<div class="notice">No se pudo cargar la planeación: '+esc(err.message||"Error de conexión")+'</div>';}
 }
 window.addEventListener("ania:view",e=>{if(e.detail?.view==="planeacion")draw();});
 window.addEventListener("ania:authorization",()=>{if(document.querySelector('.navitem.active[data-view="planeacion"]'))draw();});
 window.addEventListener("ania:core:institution-context",()=>{if(document.querySelector('.navitem.active[data-view="planeacion"]'))draw();});
 if(document.querySelector('.navitem.active[data-view="planeacion"]'))draw();
})();
/* ANIA · planeación curricular persistente y revisión institucional. */
(() => {
 const host=document.getElementById("ania-workspace");if(!host)return;
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const state={institutionId:null,groups:[],subjects:[],years:[],periods:[],assignments:[],plans:[],units:[],teacherMembershipId:null,busy:false};
 const roleNames={institution_admin:"Rectoría",academic_coordinator:"Coordinación académica",teacher:"Docente"};
 const statusNames={draft:"Borrador",submitted:"En revisión",approved:"Aprobada",returned:"Devuelta"};
 const roles=()=>window.ANIA_AUTH_CONTEXT?.roles||[];
 const isReviewer=()=>roles().some(r=>["institution_admin","academic_coordinator","platform_admin"].includes(r));
 const isTeacher=()=>roles().includes("teacher");
 const snap=()=>window.ANIA_CORE?.context.getSnapshot();
 function institutionPicker(){
  const x=snap(),opts=[...(x?.memberships||[]).map(m=>({id:m.institution_id,name:m.ania_institutions?.display_name||m.ania_institutions?.legal_name||"Institución"}))];
  if(x?.isPlatformAdmin)for(const i of x.institutions||[])if(!opts.some(o=>o.id===i.id))opts.push({id:i.id,name:i.display_name||i.legal_name});
  return '<label style="display:grid;gap:6px;max-width:520px;font-size:12px;color:#53697b">Institución activa<select id="ania-plan-institution" style="padding:10px;border:1px solid #dce5ec;border-radius:8px"><option value="">Selecciona…</option>'+opts.map(o=>'<option value="'+esc(o.id)+'" '+(o.id===state.institutionId?"selected":"")+'>'+esc(o.name)+'</option>').join("")+'</select></label>';
 }
 async function load(){
  const db=window.ANIA_SUPABASE,ctx=window.ANIA_AUTH_CONTEXT,x=snap();
  if(!db||!ctx?.user||!x?.activeInstitutionId)throw new Error("Inicia sesión y selecciona una institución.");
  state.institutionId=x.activeInstitutionId;
  const iid=state.institutionId;
  const [groups,subjects,years,assignments,plans]=await Promise.all([
   db.from("ania_academic_groups").select("id,name,academic_year_id,grade_level_id,status").eq("institution_id",iid).eq("status","active").order("name"),
   db.from("ania_subjects").select("id,name,area_name,status").eq("institution_id",iid).eq("status","active").order("name"),
   db.from("ania_academic_years").select("id,name,is_current,status").eq("institution_id",iid).order("starts_on",{ascending:false}),
   db.from("ania_teacher_assignments").select("id,teacher_membership_id,academic_group_id,subject_id,weekly_hours").eq("institution_id",iid).eq("assignment_status","active"),
   db.from("ania_area_plans").select("id,institution_id,academic_year_id,academic_group_id,subject_id,teacher_membership_id,title,learning_goals,competencies,standards,content_outline,methodology,assessment_strategy,resources,workflow_status,submitted_at,reviewed_at,reviewed_by,review_notes,created_at,updated_at").eq("institution_id",iid).order("updated_at",{ascending:false})
  ]);
  for(const q of [groups,subjects,years,assignments,plans])if(q.error)throw q.error;
  state.groups=groups.data||[];state.subjects=subjects.data||[];state.years=years.data||[];state.assignments=assignments.data||[];state.plans=plans.data||[];
  const yearIds=state.years.map(y=>y.id);
  const [periods,units]=await Promise.all([
   yearIds.length?db.from("ania_grading_periods").select("id,academic_year_id,name,sequence_no,starts_on,ends_on").in("academic_year_id",yearIds).order("sequence_no"):Promise.resolve({data:[],error:null}),
   db.from("ania_area_plan_units").select("id,institution_id,plan_id,academic_year_id,grading_period_id,sequence_no,title,learning_objectives,key_contents,learning_activities,assessment_evidence,estimated_hours,starts_on,ends_on").eq("institution_id",iid).order("sequence_no")
  ]);
  for(const q of [periods,units])if(q.error)throw q.error;
  state.periods=periods.data||[];state.units=units.data||[];
  const own=(x?.memberships||[]).find(m=>m.institution_id===iid&&m.user_id===ctx.user.id);
  state.teacherMembershipId=own?.id||null;
 }
 const group=id=>state.groups.find(x=>x.id===id);
 const subject=id=>state.subjects.find(x=>x.id===id);
 const year=id=>state.years.find(x=>x.id===id);
 const assigned=()=>state.assignments.filter(a=>a.teacher_membership_id===state.teacherMembershipId);
 const canCreate=()=>isTeacher()&&Boolean(state.teacherMembershipId)&&assigned().length>0;
 const fields=[
  ["learning_goals","Propósitos y objetivos de aprendizaje",12000],
  ["competencies","Competencias a desarrollar",12000],
  ["standards","Estándares y derechos básicos de aprendizaje",12000],
  ["content_outline","Contenidos y secuencia temática",20000],
  ["methodology","Metodología y estrategias didácticas",12000],
  ["assessment_strategy","Evaluación y evidencias de aprendizaje",12000],
  ["resources","Recursos y materiales",8000]
 ];
 function textFields(plan){
  return fields.map(([key,label,max])=>'<label class="ania-field" style="grid-column:1/-1">'+label+'<textarea name="'+key+'" maxlength="'+max+'" rows="'+(key==="content_outline"?4:3)+'" style="width:100%;resize:vertical">'+esc(plan?.[key]||"")+'</textarea></label>').join("");
 }
 function render(){
  const createAssignments=canCreate()?assigned():[];
  const createOptions=createAssignments.map(a=>{
   const g=group(a.academic_group_id),s=subject(a.subject_id),y=g&&year(g.academic_year_id);
   return g&&s&&y?'<option value="'+esc(a.id)+'">'+esc(s.name+' · '+g.name+' · '+y.name)+'</option>':"";
  }).join("");
  host.innerHTML='<div class="sectionhead" style="margin-top:25px"><h3>Planeación curricular</h3><span>Planes de área conectados a Supabase</span></div>'+
   '<section class="panel" style="padding:20px">'+institutionPicker()+
   '<div id="ania-plan-message" aria-live="polite"></div>'+
   (canCreate()?'<h3 style="margin:20px 0 8px">Crear plan de área</h3><p style="font-size:13px;color:#68798a">El plan se asocia a un grupo, asignatura, año lectivo y asignación docente activa. Se guarda inicialmente como borrador.</p>'+
    '<form id="ania-plan-create" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:10px">'+
    '<label class="ania-field">Asignación docente<select name="assignment_id" required><option value="">Selecciona grupo y asignatura</option>'+createOptions+'</select></label>'+
    '<label class="ania-field">Título del plan<input name="title" required maxlength="180" placeholder="Plan de área anual"></label>'+
    textFields(null)+
    '<button type="submit" style="grid-column:1/-1;border:0;border-radius:8px;background:#153a5b;color:#fff;padding:11px 14px;font-weight:700">Guardar borrador</button></form>':'')+
   '<h3 style="margin:24px 0 10px">Planes registrados</h3>'+
   '<p style="font-size:12px;color:#68798a">Los docentes consultan sus asignaciones. Coordinación y rectoría pueden revisar los planes enviados, según sus permisos institucionales.</p>'+
   '<div style="display:grid;gap:10px">'+(state.plans.length?state.plans.map(p=>{
    const g=group(p.academic_group_id),s=subject(p.subject_id),y=year(p.academic_year_id);
    const mine=p.teacher_membership_id===state.teacherMembershipId;
    const editable=mine&&isTeacher()&&["draft","returned"].includes(p.workflow_status);
    const review=isReviewer()&&p.workflow_status==="submitted";
    return '<article style="border:1px solid #e4eaf0;border-radius:10px;padding:14px">'+
     '<div style="display:flex;justify-content:space-between;gap:10px;align-items:flex-start"><div><strong>'+esc(p.title)+'</strong><div style="font-size:11px;color:#68798a;margin-top:4px">'+esc((s?.area_name?s.area_name+" · ":"")+(s?.name||"Asignatura")+" · "+(g?.name||"Grupo")+" · "+(y?.name||"Año lectivo"))+'</div></div><span class="status">'+esc(statusNames[p.workflow_status]||p.workflow_status)+'</span></div>'+
     (p.review_notes?'<div class="notice" style="margin-top:10px"><strong>Observaciones:</strong> '+esc(p.review_notes)+'</div>':'')+
     '<details style="margin-top:10px"><summary style="cursor:pointer;color:#245b88;font-size:12px;font-weight:700">Ver contenido curricular</summary><div style="display:grid;gap:9px;margin-top:10px">'+fields.map(([k,l])=>'<div><strong style="font-size:11px">'+esc(l)+'</strong><p style="white-space:pre-wrap;font-size:12px;color:#53697b;margin:4px 0">'+esc(p[k]||"Sin registrar")+'</p></div>').join("")+'</div></details>'+
     '<details style="margin-top:10px"><summary style="cursor:pointer;color:#245b88;font-size:12px;font-weight:700">Unidades y periodos ('+state.units.filter(u=>u.plan_id===p.id).length+')</summary><div style="display:grid;gap:8px;margin-top:10px">'+
      (state.units.filter(u=>u.plan_id===p.id).map(u=>'<article style="border:1px solid #edf1f4;border-radius:8px;padding:10px"><div style="display:flex;justify-content:space-between;gap:8px"><strong style="font-size:12px">'+esc(u.sequence_no+'. '+u.title)+'</strong>'+(editable?'<button type="button" data-remove-unit="'+esc(u.id)+'" style="border:1px solid #e4eaf0;background:#fff;border-radius:6px;padding:4px 7px;font-size:10px">Eliminar</button>':'')+'</div><small style="color:#68798a">'+esc(state.periods.find(t=>t.id===u.grading_period_id)?.name||"Periodo")+' · '+esc(u.estimated_hours)+' horas'+(u.starts_on?' · '+esc(u.starts_on):'')+(u.ends_on?' a '+esc(u.ends_on):'')+'</small><p style="font-size:11px;white-space:pre-wrap;color:#53697b">'+esc(u.learning_objectives||u.key_contents||"Sin objetivos o contenidos registrados")+'</p></article>').join("")||'<p style="font-size:12px;color:#68798a">Todavía no hay unidades para este plan.</p>')+
      (editable?'<form data-add-unit="'+esc(p.id)+'" data-year="'+esc(p.academic_year_id)+'" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:8px;border-top:1px solid #edf1f4;padding-top:10px"><label class="ania-field">Periodo<select name="grading_period_id" required><option value="">Selecciona periodo</option>'+state.periods.filter(t=>t.academic_year_id===p.academic_year_id).map(t=>'<option value="'+esc(t.id)+'">'+esc(t.name)+'</option>').join("")+'</select></label><label class="ania-field">Número de unidad<input name="sequence_no" type="number" min="1" max="99" required></label><label class="ania-field">Horas estimadas<input name="estimated_hours" type="number" min="0.5" max="200" step="0.5" value="1" required></label><label class="ania-field" style="grid-column:1/-1">Nombre de la unidad<input name="title" maxlength="180" required placeholder="Ej. Números racionales"></label><label class="ania-field">Fecha inicial<input name="starts_on" type="date"></label><label class="ania-field">Fecha final<input name="ends_on" type="date"></label><label class="ania-field" style="grid-column:1/-1">Objetivos de aprendizaje<textarea name="learning_objectives" rows="2" maxlength="8000"></textarea></label><label class="ania-field" style="grid-column:1/-1">Contenidos clave<textarea name="key_contents" rows="2" maxlength="10000"></textarea></label><label class="ania-field" style="grid-column:1/-1">Actividades de aprendizaje<textarea name="learning_activities" rows="2" maxlength="12000"></textarea></label><label class="ania-field" style="grid-column:1/-1">Evidencias y evaluación<textarea name="assessment_evidence" rows="2" maxlength="8000"></textarea></label><button type="submit" style="grid-column:1/-1;border:1px solid #dce5ec;background:#fff;border-radius:8px;padding:9px">Añadir unidad al plan</button></form>':'')+
     '</div></details>'+
     (editable?'<details style="margin-top:10px"><summary style="cursor:pointer;color:#245b88;font-size:12px;font-weight:700">Editar borrador</summary><form data-edit-plan="'+esc(p.id)+'" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:10px;margin-top:10px"><label class="ania-field" style="grid-column:1/-1">Título<input name="title" maxlength="180" required value="'+esc(p.title)+'"></label>'+textFields(p)+'<button type="submit" style="grid-column:1/-1;border:1px solid #dce5ec;background:#fff;border-radius:8px;padding:9px">Guardar cambios</button></form></details><button type="button" data-submit-plan="'+esc(p.id)+'" style="margin-top:10px;border:0;border-radius:8px;background:#153a5b;color:#fff;padding:9px 12px;font-size:12px;font-weight:700">Enviar a revisión</button>':'')+
     (review?'<form data-review-plan="'+esc(p.id)+'" style="display:grid;gap:8px;margin-top:12px;border-top:1px solid #edf1f4;padding-top:12px"><strong style="font-size:12px">Revisión académica</strong><label class="ania-field">Decisión<select name="decision"><option value="approved">Aprobar</option><option value="returned">Devolver para ajustes</option></select></label><label class="ania-field">Observaciones<textarea name="notes" rows="3" maxlength="6000" placeholder="Explica los ajustes requeridos si se devuelve el plan."></textarea></label><button type="submit" style="border:0;border-radius:8px;background:#153a5b;color:#fff;padding:9px 12px;font-size:12px;font-weight:700">Registrar revisión</button></form>':'')+
    '</article>';
   }).join(""):'<p style="font-size:13px;color:#68798a">Todavía no hay planes de área. No se muestran registros de ejemplo.</p>')+'</div></section>'+
   '<p class="notice">El docente solo puede crear o editar planes de grupos y asignaturas donde tiene una asignación activa. La aprobación y devolución se ejecutan en el servidor y quedan en el registro de auditoría.</p>';
  host.querySelector("#ania-plan-institution")?.addEventListener("change",e=>{if(e.target.value){window.ANIA_CORE.context.select(e.target.value);draw();}});
  host.querySelector("#ania-plan-create")?.addEventListener("submit",createPlan);
  host.querySelectorAll("[data-edit-plan]").forEach(f=>f.addEventListener("submit",savePlan));
  host.querySelectorAll("[data-submit-plan]").forEach(b=>b.addEventListener("click",()=>submitPlan(b.dataset.submitPlan,b)));
  host.querySelectorAll("[data-add-unit]").forEach(f=>f.addEventListener("submit",createUnit));
  host.querySelectorAll("[data-remove-unit]").forEach(b=>b.addEventListener("click",()=>removeUnit(b.dataset.removeUnit,b)));
  host.querySelectorAll("[data-review-plan]").forEach(f=>f.addEventListener("submit",reviewPlan));
 }
 function collect(form){
  const fd=new FormData(form),data={};
  data.title=String(fd.get("title")||"").trim();
  for(const [key] of fields)data[key]=String(fd.get(key)||"").trim();
  if(data.title.length<3)throw new Error("El título debe tener al menos 3 caracteres.");
  return data;
 }
 async function createPlan(e){
  e.preventDefault();if(state.busy)return;state.busy=true;
  const form=e.currentTarget,button=form.querySelector("button");button.disabled=true;button.textContent="Guardando…";
  try{
   const fd=new FormData(form),assignment=state.assignments.find(a=>a.id===String(fd.get("assignment_id")));
   if(!assignment||assignment.teacher_membership_id!==state.teacherMembershipId)throw new Error("Selecciona una asignación docente activa propia.");
   const g=group(assignment.academic_group_id);if(!g)throw new Error("El grupo ya no está disponible.");
   const payload={institution_id:state.institutionId,academic_year_id:g.academic_year_id,academic_group_id:g.id,subject_id:assignment.subject_id,teacher_membership_id:state.teacherMembershipId,...collect(form)};
   const {error}=await window.ANIA_SUPABASE.from("ania_area_plans").insert(payload);
   if(error)throw error;
   await load();render();host.querySelector("#ania-plan-message").innerHTML='<p role="status" style="color:#24745b;font-size:12px">Borrador guardado correctamente.</p>';
  }catch(err){host.querySelector("#ania-plan-message").innerHTML='<p role="status" style="color:#a33b35;font-size:12px">'+esc(err.message||"No se pudo guardar el borrador.")+'</p>';}
  finally{state.busy=false;if(button.isConnected){button.disabled=false;button.textContent="Guardar borrador";}}
 }
 async function createUnit(e){
  e.preventDefault();if(state.busy)return;state.busy=true;
  const form=e.currentTarget,button=form.querySelector("button");button.disabled=true;button.textContent="Guardando…";
  try{
   const fd=new FormData(form),planId=form.dataset.addUnit,plan=state.plans.find(p=>p.id===planId);
   if(!plan)throw new Error("No se encontró el plan asociado.");
   const start=String(fd.get("starts_on")||"")||null,end=String(fd.get("ends_on")||"")||null;
   if(start&&end&&start>end)throw new Error("La fecha inicial debe ser anterior a la final.");
   const payload={institution_id:state.institutionId,plan_id:plan.id,academic_year_id:plan.academic_year_id,grading_period_id:String(fd.get("grading_period_id")),sequence_no:Number(fd.get("sequence_no")),title:String(fd.get("title")||"").trim(),estimated_hours:Number(fd.get("estimated_hours")),starts_on:start,ends_on:end,learning_objectives:String(fd.get("learning_objectives")||"").trim(),key_contents:String(fd.get("key_contents")||"").trim(),learning_activities:String(fd.get("learning_activities")||"").trim(),assessment_evidence:String(fd.get("assessment_evidence")||"").trim()};
   const {error}=await window.ANIA_SUPABASE.from("ania_area_plan_units").insert(payload);
   if(error)throw error;await load();render();
   host.querySelector("#ania-plan-message").innerHTML='<p role="status" style="color:#24745b;font-size:12px">Unidad agregada al plan.</p>';
  }catch(err){host.querySelector("#ania-plan-message").innerHTML='<p role="status" style="color:#a33b35;font-size:12px">'+esc(err.message||"No se pudo guardar la unidad.")+'</p>';}
  finally{state.busy=false;if(button.isConnected){button.disabled=false;button.textContent="Añadir unidad al plan";}}
 }
 async function removeUnit(id,button){
  if(state.busy)return;
  if(!window.confirm("¿Retirar esta unidad del borrador?"))return;
  state.busy=true;button.disabled=true;
  try{
   const {error}=await window.ANIA_SUPABASE.from("ania_area_plan_units").delete().eq("id",id);
   if(error)throw error;await load();render();
   host.querySelector("#ania-plan-message").innerHTML='<p role="status" style="color:#24745b;font-size:12px">Unidad retirada.</p>';
  }catch(err){host.querySelector("#ania-plan-message").innerHTML='<p role="status" style="color:#a33b35;font-size:12px">'+esc(err.message||"No se pudo retirar la unidad.")+'</p>';}
  finally{state.busy=false;}
 }
 async function savePlan(e){
  e.preventDefault();if(state.busy)return;state.busy=true;
  const form=e.currentTarget,button=form.querySelector("button");button.disabled=true;button.textContent="Guardando…";
  try{
   const {error}=await window.ANIA_SUPABASE.from("ania_area_plans").update(collect(form)).eq("id",form.dataset.editPlan);
   if(error)throw error;await load();render();
   host.querySelector("#ania-plan-message").innerHTML='<p role="status" style="color:#24745b;font-size:12px">Cambios guardados.</p>';
  }catch(err){host.querySelector("#ania-plan-message").innerHTML='<p role="status" style="color:#a33b35;font-size:12px">'+esc(err.message||"No se pudieron guardar los cambios.")+'</p>';}
  finally{state.busy=false;if(button.isConnected){button.disabled=false;button.textContent="Guardar cambios";}}
 }
 async function workflow(body,button,successText){
  if(state.busy)return;state.busy=true;const original=button.textContent;button.disabled=true;button.textContent="Procesando…";
  try{
   const {data,error}=await window.ANIA_SUPABASE.functions.invoke("ania-academic-workflows",{body});
   if(error||!data?.ok)throw new Error(data?.error||error?.message||"No se pudo completar la operación.");
   await load();render();host.querySelector("#ania-plan-message").innerHTML='<p role="status" style="color:#24745b;font-size:12px">'+esc(data.message||successText)+'</p>';
  }catch(err){host.querySelector("#ania-plan-message").innerHTML='<p role="status" style="color:#a33b35;font-size:12px">'+esc(err.message||"No se pudo completar la operación.")+'</p>';}
  finally{state.busy=false;if(button.isConnected){button.disabled=false;button.textContent=original;}}
 }
 function submitPlan(id,button){return workflow({action:"submit",plan_id:id},button,"Planeación enviada a revisión.");}
 function reviewPlan(e){
  e.preventDefault();const form=e.currentTarget,fd=new FormData(form),button=form.querySelector("button");
  return workflow({action:"review",plan_id:form.dataset.reviewPlan,decision:String(fd.get("decision")),notes:String(fd.get("notes")||"").trim()},button,"Revisión registrada.");
 }
 async function draw(){
  const ctx=window.ANIA_AUTH_CONTEXT,x=snap();
  if(!ctx?.ready){host.innerHTML='<section class="panel" style="padding:20px">Validando sesión…</section>';return;}
  if(!ctx.user){host.innerHTML='<section class="panel" style="padding:20px">Inicia sesión para consultar la planeación curricular.</section>';return;}
  if(ctx.error){host.innerHTML='<div class="notice">No fue posible validar tus permisos. El módulo permanece bloqueado.</div>';return;}
  if(!isReviewer()&&!isTeacher()){host.innerHTML='<div class="notice">Tu rol no tiene acceso a la planeación curricular.</div>';return;}
  if(!x?.activeInstitutionId){host.innerHTML='<section class="panel" style="padding:20px">'+institutionPicker()+'</section>';host.querySelector("#ania-plan-institution")?.addEventListener("change",e=>{if(e.target.value){window.ANIA_CORE.context.select(e.target.value);draw();}});return;}
  try{await load();render();}catch(err){host.innerHTML='<div class="notice">No se pudo cargar la planeación: '+esc(err.message||"Error de conexión")+'</div>';}
 }
 window.addEventListener("ania:view",e=>{if(e.detail?.view==="academico")draw();});
 window.addEventListener("ania:authorization",()=>{if(document.querySelector('.navitem.active[data-view="academico"]'))draw();});
 window.addEventListener("ania:core:institution-context",()=>{if(document.querySelector('.navitem.active[data-view="academico"]'))draw();});
 if(document.querySelector('.navitem.active[data-view="academico"]'))draw();
})();
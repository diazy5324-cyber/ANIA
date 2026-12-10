/* ANIA · observador y seguimiento formativo con visibilidad familiar controlada. */
(() => {
 "use strict";
 const host=document.getElementById("ania-workspace");if(!host)return;
 const state={institutionId:null,assignments:[],groups:[],subjects:[],enrollments:[],students:[],observations:[],busy:false,filter:"all"};
 const db=()=>window.ANIA_SUPABASE,auth=()=>window.ANIA_AUTH_CONTEXT,snap=()=>window.ANIA_CORE?.context.getSnapshot(),roles=()=>auth()?.roles||[];
 const teacher=()=>roles().includes("teacher"),manager=()=>roles().some(r=>["platform_admin","institution_admin","academic_coordinator"].includes(r));
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const note=(s,bad=false)=>{const n=host.querySelector("#ania-observation-message");if(n)n.innerHTML='<p role="status" style="font-size:12px;color:'+(bad?"#a33b35":"#24745b")+'">'+esc(s)+'</p>';};
 async function load(){
  const c=auth(),x=snap();if(!db()||!c?.user||!x?.activeInstitutionId)throw new Error("Inicia sesión y selecciona una institución.");
  state.institutionId=x.activeInstitutionId;
  const [a,g,s,e,st,o]=await Promise.all([
   db().from("ania_teacher_assignments").select("id,teacher_membership_id,academic_group_id,subject_id,assignment_status").eq("institution_id",state.institutionId).eq("assignment_status","active"),
   db().from("ania_academic_groups").select("id,name,academic_year_id").eq("institution_id",state.institutionId),
   db().from("ania_subjects").select("id,name").eq("institution_id",state.institutionId),
   db().from("ania_enrollments").select("id,student_id,academic_group_id,academic_year_id,enrollment_status").eq("institution_id",state.institutionId).eq("enrollment_status","active"),
   db().from("ania_students").select("id,first_names,last_names,student_code,student_status").eq("institution_id",state.institutionId).eq("student_status","active").order("last_names"),
   db().from("ania_student_observations").select("id,student_id,enrollment_id,academic_group_id,academic_year_id,subject_id,assignment_id,observation_type,title,details,severity,guardian_visible,follow_up_due,follow_up_status,recorded_by,created_at").eq("institution_id",state.institutionId).order("created_at",{ascending:false}).limit(200)
  ]);
  for(const q of [a,g,s,e,st,o])if(q.error)throw q.error;
  state.assignments=a.data||[];state.groups=g.data||[];state.subjects=s.data||[];state.enrollments=e.data||[];state.students=st.data||[];state.observations=o.data||[];
 }
 const group=id=>state.groups.find(x=>x.id===id),subject=id=>state.subjects.find(x=>x.id===id),studentName=id=>{const s=state.students.find(x=>x.id===id);return s?s.last_names+", "+s.first_names:"Estudiante";};
 const assignmentLabel=a=>(subject(a.subject_id)?.name||"Asignatura")+" · "+(group(a.academic_group_id)?.name||"Grupo");
 function render(){
  const own=state.assignments.filter(a=>manager()||a.teacher_membership_id===snap()?.memberships?.find(m=>m.institution_id===state.institutionId&&m.user_id===auth()?.user?.id)?.id);
  const options=own.map(a=>'<option value="'+esc(a.id)+'" data-group="'+esc(a.academic_group_id)+'">'+esc(assignmentLabel(a))+'</option>').join("");
  const observations=state.observations.filter(o=>state.filter==="all"||o.follow_up_status===state.filter);
  host.innerHTML='<div class="sectionhead" style="margin-top:25px"><h3>Observador y seguimiento estudiantil</h3><span>Registro de acompañamiento con control de acceso</span></div><section class="panel" style="padding:20px"><div id="ania-observation-message"></div>'+
   (own.length?'<h3 style="margin:3px 0 12px">Registrar observación</h3><form id="ania-observation-form" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px"><label class="ania-field">Grupo y asignatura<select name="assignment_id" required><option value="">Selecciona asignación</option>'+options+'</select></label><label class="ania-field">Estudiante<select name="enrollment_id" required><option value="">Selecciona estudiante</option>'+state.enrollments.map(e=>{const s=state.students.find(x=>x.id===e.student_id),g=group(e.academic_group_id);return '<option value="'+esc(e.id)+'" data-group="'+esc(e.academic_group_id)+'">'+esc((s?s.last_names+", "+s.first_names:"Estudiante")+" · "+(g?.name||"Grupo"))+'</option>';}).join("")+'</select></label><label class="ania-field">Tipo<select name="observation_type"><option value="academic">Académica</option><option value="behavior">Convivencia</option><option value="achievement">Logro</option><option value="wellbeing">Bienestar</option><option value="follow_up">Seguimiento</option><option value="other">Otra</option></select></label><label class="ania-field">Nivel de atención<select name="severity"><option value="low">Bajo</option><option value="medium">Medio</option><option value="high">Alto</option></select></label><label class="ania-field">Título<input name="title" maxlength="180" required></label><label class="ania-field">Fecha de seguimiento<input name="follow_up_due" type="date"></label><label class="ania-field" style="grid-column:1/-1">Descripción<textarea name="details" rows="3" maxlength="12000" required></textarea></label><label style="display:flex;gap:8px;align-items:center;font-size:12px"><input name="guardian_visible" type="checkbox"> Compartir con el acudiente vinculado</label><button type="submit" style="grid-column:1/-1;border:0;border-radius:8px;background:#153a5b;color:#fff;padding:11px;font-weight:700">Guardar observación</button></form>':'<p class="notice">No tienes asignaciones activas para registrar observaciones.</p>')+
   '<div class="sectionhead" style="margin:22px 0 10px"><h3>Registros de seguimiento</h3><span>'+observations.length+' observaciones visibles</span></div><label class="ania-field" style="max-width:230px">Estado<select id="ania-observation-filter"><option value="all">Todos</option><option value="open" '+(state.filter==="open"?"selected":"")+' >Abiertos</option><option value="in_progress" '+(state.filter==="in_progress"?"selected":"")+' >En seguimiento</option><option value="closed" '+(state.filter==="closed"?"selected":"")+' >Cerrados</option></select></label><div style="display:grid;gap:9px;margin-top:12px">'+(observations.length?observations.map(o=>'<article style="border:1px solid #e4eaf0;border-radius:9px;padding:12px"><div style="display:flex;justify-content:space-between;gap:8px"><strong>'+esc(studentName(o.student_id))+' · '+esc(o.title)+'</strong><span class="status">'+esc(({low:"Bajo",medium:"Medio",high:"Alto"})[o.severity]||o.severity)+'</span></div><div style="font-size:11px;color:#68798a;margin:4px 0">'+esc(({academic:"Académica",behavior:"Convivencia",achievement:"Logro",wellbeing:"Bienestar",follow_up:"Seguimiento",other:"Otra"})[o.observation_type]||o.observation_type)+' · '+esc(group(o.academic_group_id)?.name||"Grupo")+' · '+esc(new Date(o.created_at).toLocaleDateString("es-CO"))+'</div><p style="font-size:12px;color:#53697b;white-space:pre-wrap;margin:7px 0">'+esc(o.details)+'</p><div style="font-size:11px;color:#68798a">Acudiente: '+(o.guardian_visible?"Visible para acudiente vinculado":"Uso interno")+(o.follow_up_due?" · Seguimiento: "+esc(o.follow_up_due):"")+' · Estado: '+esc(({open:"Abierto",in_progress:"En seguimiento",closed:"Cerrado"})[o.follow_up_status]||o.follow_up_status)+'</div>'+(manager()||o.recorded_by===auth()?.user?.id?'<div style="display:flex;gap:7px;margin-top:9px">'+(o.follow_up_status!=="closed"?'<button type="button" data-close="'+esc(o.id)+'" style="border:1px solid #dce5ec;background:#fff;border-radius:7px;padding:6px 9px;font-size:11px">Cerrar seguimiento</button>':'<button type="button" data-reopen="'+esc(o.id)+'" style="border:1px solid #dce5ec;background:#fff;border-radius:7px;padding:6px 9px;font-size:11px">Reabrir</button>')+'</div>':'')+'</article>').join(""):'<p style="font-size:13px;color:#68798a">No hay observaciones visibles para este filtro.</p>')+'</div></section><p class="notice">Los registros de convivencia y bienestar son sensibles. Solo el personal autorizado puede consultarlos; el acudiente ve exclusivamente las observaciones que la institución comparte con un vínculo familiar verificado.</p>';
  const form=host.querySelector("#ania-observation-form");
  if(form){const as=form.elements.assignment_id,st=form.elements.enrollment_id;as.addEventListener("change",()=>{const g=as.selectedOptions[0]?.dataset.group||"";[...st.options].forEach(o=>{if(o.value)o.hidden=o.dataset.group!==g;});st.value="";});form.addEventListener("submit",create);}
  host.querySelector("#ania-observation-filter")?.addEventListener("change",e=>{state.filter=e.target.value;render();});
  host.querySelectorAll("[data-close]").forEach(b=>b.addEventListener("click",()=>setFollowUp(b.dataset.close,"closed")));
  host.querySelectorAll("[data-reopen]").forEach(b=>b.addEventListener("click",()=>setFollowUp(b.dataset.reopen,"open")));
 }
 async function create(e){
  e.preventDefault();if(state.busy)return;state.busy=true;const form=e.currentTarget,b=form.querySelector("button");b.disabled=true;b.textContent="Guardando…";
  try{
   const fd=new FormData(form),a=state.assignments.find(x=>x.id===String(fd.get("assignment_id"))),en=state.enrollments.find(x=>x.id===String(fd.get("enrollment_id")));
   if(!a||!en||en.academic_group_id!==a.academic_group_id)throw new Error("El estudiante no pertenece al grupo de la asignación.");
   const payload={institution_id:state.institutionId,student_id:en.student_id,enrollment_id:en.id,academic_group_id:en.academic_group_id,academic_year_id:en.academic_year_id,subject_id:a.subject_id,assignment_id:a.id,observation_type:String(fd.get("observation_type")),title:String(fd.get("title")).trim(),details:String(fd.get("details")).trim(),severity:String(fd.get("severity")),guardian_visible:fd.get("guardian_visible")==="on",follow_up_due:String(fd.get("follow_up_due")||"")||null,follow_up_status:"open"};
   const {error}=await db().from("ania_student_observations").insert(payload);if(error)throw error;await load();render();note("Observación registrada.");
  }catch(err){note(err.message||"No se pudo guardar la observación.",true);}finally{state.busy=false;}
 }
 async function setFollowUp(id,status){
  const {error}=await db().from("ania_student_observations").update({follow_up_status:status}).eq("id",id);
  if(error){note(error.message,true);return;}await load();render();note(status==="closed"?"Seguimiento cerrado.":"Seguimiento reabierto.");
 }
 async function draw(){
  const c=auth(),x=snap();if(!c?.ready){host.innerHTML='<div class="notice">Validando sesión…</div>';return;}
  if(!c.user){host.innerHTML='<div class="notice">Inicia sesión para acceder al seguimiento.</div>';return;}
  if(c.error){host.innerHTML='<div class="notice">No se pudieron validar tus permisos.</div>';return;}
  if(!roles().some(r=>["platform_admin","institution_admin","academic_coordinator","teacher"].includes(r))){host.innerHTML='<div class="notice">Tu rol no tiene acceso al observador estudiantil.</div>';return;}
  if(!x?.activeInstitutionId){host.innerHTML='<div class="notice">Selecciona una institución.</div>';return;}
  try{await load();render();}catch(e){host.innerHTML='<div class="notice">'+esc(e.message||"No se pudo cargar el seguimiento.")+'</div>';}
 }
 window.addEventListener("ania:view",e=>{if(e.detail?.view==="seguimiento")draw();});
 window.addEventListener("ania:authorization",()=>{if(document.querySelector('.navitem.active[data-view="seguimiento"]'))draw();});
 window.addEventListener("ania:core:institution-context",()=>{if(document.querySelector('.navitem.active[data-view="seguimiento"]'))draw();});
 if(document.querySelector('.navitem.active[data-view="seguimiento"]'))draw();
})();
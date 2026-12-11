/* ANIA · asistencia por sesión, asignación docente y vinculación académica activa. */
(() => {
 const host=document.getElementById("ania-workspace");if(!host)return;
 const state={lessons:[],enrollments:[],students:[],records:[],selected:null,busy:false,institutionId:null};
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const roles=()=>window.ANIA_AUTH_CONTEXT?.roles||[];
 const allRoles=()=>[...new Set([...roles(),...(window.ANIA_AUTH_CONTEXT?.globalRoles||[])])];
 const isTeacher=()=>roles().includes("teacher");
 const canReview=()=>allRoles().some(r=>["academic_coordinator","institution_admin","platform_admin"].includes(r));
 const snap=()=>window.ANIA_CORE?.context.getSnapshot();
 const msg=(s,bad=false)=>{const n=host.querySelector("#ania-attendance-message");if(n)n.innerHTML='<p role="status" style="font-size:12px;color:'+(bad?"#a33b35":"#24745b")+'">'+esc(s)+'</p>';};
 async function load(){
  const db=window.ANIA_SUPABASE,ctx=window.ANIA_AUTH_CONTEXT,x=snap();
  if(!db||!ctx?.user||!x?.activeInstitutionId)throw new Error("Inicia sesión y selecciona una institución.");
  state.institutionId=x.activeInstitutionId;
  if(!navigator.onLine){
   state.lessons=await window.ANIA_OFFLINE?.cacheGet(ctx.user.id,"attendance:lessons:"+state.institutionId)||[];
   if(!state.lessons.length)throw new Error("No hay clases guardadas en este dispositivo. Conéctate y abre el módulo antes de trabajar sin internet.");
  }else{
   let query=db.from("ania_lesson_plans").select("id,title,academic_year_id,academic_group_id,subject_id,assignment_id,teacher_membership_id,scheduled_on,lesson_status").eq("institution_id",state.institutionId).in("lesson_status",["planned","completed"]).order("scheduled_on",{ascending:false});
   if(isTeacher()){const m=(x.memberships||[]).find(m=>m.institution_id===state.institutionId&&m.user_id===ctx.user.id);if(!m)throw new Error("No se encontró tu membresía activa.");query=query.eq("teacher_membership_id",m.id);}
   const lr=await query;if(lr.error)throw lr.error;state.lessons=lr.data||[];
   try{await window.ANIA_OFFLINE?.cachePut(ctx.user.id,"attendance:lessons:"+state.institutionId,state.lessons);}catch(cacheError){console.warn("ANIA: no se pudo guardar la lista de clases",cacheError);}
  }
  if(state.selected&&!state.lessons.some(l=>l.id===state.selected))state.selected=null;
  if(state.selected)await loadRoster();
 }
 async function loadRoster(){
  const db=window.ANIA_SUPABASE,l=state.lessons.find(x=>x.id===state.selected);if(!l)return;
  const owner=window.ANIA_AUTH_CONTEXT?.user?.id;
  if(!navigator.onLine){
   const cached=await window.ANIA_OFFLINE?.cacheGet(owner,"attendance:roster:"+state.institutionId+":"+l.id);
   if(!cached)throw new Error("No hay una lista de estudiantes guardada para esta clase. Conéctate para cargarla primero.");
   state.enrollments=cached.enrollments||[];state.students=cached.students||[];state.records=cached.records||[];return;
  }
  const [er,sr,ar]=await Promise.all([
   db.from("ania_enrollments").select("id,student_id,enrollment_status").eq("institution_id",state.institutionId).eq("academic_group_id",l.academic_group_id).eq("academic_year_id",l.academic_year_id).eq("enrollment_status","active"),
   db.from("ania_students").select("id,first_names,last_names,student_code").eq("institution_id",state.institutionId).eq("student_status","active").order("last_names"),
   db.from("ania_attendance_records").select("id,enrollment_id,attendance_status,arrival_time,notes").eq("institution_id",state.institutionId).eq("lesson_plan_id",l.id)
  ]);
  for(const r of [er,sr,ar])if(r.error)throw r.error;
  state.enrollments=er.data||[];state.students=sr.data||[];state.records=ar.data||[];
  try{await window.ANIA_OFFLINE?.cachePut(owner,"attendance:roster:"+state.institutionId+":"+l.id,{enrollments:state.enrollments,students:state.students,records:state.records});}catch(cacheError){console.warn("ANIA: no se pudo guardar la lista offline",cacheError);}
 }
 function render(){
  const l=state.lessons.find(x=>x.id===state.selected);
  const opts=state.lessons.map(x=>'<option value="'+esc(x.id)+'" '+(x.id===state.selected?"selected":"")+'>'+esc((x.scheduled_on||"Sin fecha")+" · "+x.title)+'</option>').join("");
  const roster=l?state.enrollments.map(e=>{const s=state.students.find(x=>x.id===e.student_id),r=state.records.find(x=>x.enrollment_id===e.id);return '<div class="ania-att-row" data-enrollment="'+esc(e.id)+'" style="display:grid;grid-template-columns:minmax(130px,1fr) minmax(125px,155px) minmax(90px,115px) minmax(150px,1.2fr);gap:9px;align-items:center;padding:10px 0;border-bottom:1px solid #e9eef2"><div><strong style="font-size:13px">'+esc(s?s.last_names+", "+s.first_names:"Estudiante")+'</strong><small style="display:block;color:#68798a">'+esc(s?.student_code||"")+'</small></div><select class="ania-att-status" aria-label="Estado de asistencia" '+(isTeacher()?"":"disabled")+' style="padding:8px;border:1px solid #dce5ec;border-radius:7px"><option value="">Sin registrar</option>'+["present","absent","late","excused"].map(v=>'<option value="'+v+'" '+(r?.attendance_status===v?"selected":"")+'>'+({present:"Presente",absent:"Ausente",late:"Tarde",excused:"Excusa"}[v])+'</option>').join("")+'</select><input class="ania-att-time" type="time" aria-label="Hora de llegada" '+(isTeacher()?"":"disabled")+' value="'+esc(r?.arrival_time||"")+'" style="padding:8px;border:1px solid #dce5ec;border-radius:7px"><input class="ania-att-notes" type="text" maxlength="500" aria-label="Observación de asistencia" placeholder="Observación breve" '+(isTeacher()?"":"readonly")+' value="'+esc(r?.notes||"")+'" style="min-width:0;padding:8px;border:1px solid #dce5ec;border-radius:7px"></div>'}).join(""):'<p style="font-size:12px;color:#68798a">Selecciona una clase programada para cargar su lista de estudiantes.</p>';
  host.innerHTML='<div class="sectionhead" style="margin-top:25px"><h3>Asistencia</h3><span>Registro por sesión de clase</span></div><section class="panel" style="padding:20px"><div id="ania-attendance-message"></div><label style="display:grid;gap:6px;max-width:650px;font-size:12px;color:#53697b">Clase programada<select id="ania-attendance-lesson" style="padding:10px;border:1px solid #dce5ec;border-radius:8px"><option value="">Selecciona una clase…</option>'+opts+'</select></label>'+(l?'<div style="margin:16px 0"><strong>'+esc(l.title)+'</strong><small style="display:block;color:#68798a">'+esc(l.scheduled_on||"Sin fecha")+'</small></div><div style="display:grid;grid-template-columns:minmax(130px,1fr) minmax(125px,155px) minmax(90px,115px) minmax(150px,1.2fr);gap:9px;color:#68798a;font-size:10px;font-weight:700;padding-bottom:7px"><span>ESTUDIANTE</span><span>ASISTENCIA</span><span>HORA</span><span>OBSERVACIÓN</span></div>'+roster+(roles().includes("teacher")?'<button id="ania-attendance-save" style="margin-top:18px;border:0;border-radius:8px;background:#153a5b;color:white;padding:11px 16px;font-weight:700">Guardar asistencia</button>':''):'')+'</section><p class="notice">Solo aparecen clases programadas o completadas y estudiantes con vinculación académica activa del grupo. Cada estudiante puede tener un único registro por clase.</p>';
  host.querySelector("#ania-attendance-lesson")?.addEventListener("change",async e=>{state.selected=e.target.value||null;try{await loadRoster();render();}catch(err){msg(err.message,true);}});
  host.querySelector("#ania-attendance-save")?.addEventListener("click",save);
 }
 async function save(){
  if(state.busy)return;state.busy=true;const b=host.querySelector("#ania-attendance-save");b.disabled=true;b.textContent="Guardando…";
  try{
   const l=state.lessons.find(x=>x.id===state.selected),ctx=window.ANIA_AUTH_CONTEXT;if(!l)throw new Error("Selecciona una clase.");
   const rows=[...host.querySelectorAll("[data-enrollment]")],db=window.ANIA_SUPABASE;
   if(!navigator.onLine){
    const offline=window.ANIA_OFFLINE;if(!offline)throw new Error("El almacenamiento offline no está disponible.");
    for(const row of rows){
     const status=row.querySelector(".ania-att-status").value;if(!status)continue;
     const enrollmentId=row.dataset.enrollment,arrival=row.querySelector(".ania-att-time").value||null,notes=row.querySelector(".ania-att-notes").value.trim();
     const payload={institution_id:state.institutionId,lesson_plan_id:l.id,enrollment_id:enrollmentId,academic_group_id:l.academic_group_id,academic_year_id:l.academic_year_id,subject_id:l.subject_id,assignment_id:l.assignment_id,attendance_status:status,arrival_time:arrival,notes,recorded_by:ctx.user.id};
     await offline.enqueueAttendance(ctx.user.id,payload);
     const existing=state.records.find(x=>x.enrollment_id===enrollmentId);
     if(existing){existing.attendance_status=status;existing.arrival_time=arrival;existing.notes=notes;}else state.records.push({enrollment_id:enrollmentId,attendance_status:status,arrival_time:arrival,notes});
    }
    try{await offline.cachePut(ctx.user.id,"attendance:roster:"+state.institutionId+":"+l.id,{enrollments:state.enrollments,students:state.students,records:state.records});}catch(_){}
    render();msg("Registros guardados cifrados en este dispositivo. Se sincronizarán y volverán a validar cuando regrese la conexión.");return;
   }
   for(const row of rows){
    const status=row.querySelector(".ania-att-status").value;if(!status)continue;
    const enrollmentId=row.dataset.enrollment,arrival=row.querySelector(".ania-att-time").value||null,notes=row.querySelector(".ania-att-notes").value.trim();
    const {error}=await db.from("ania_attendance_records").upsert({institution_id:state.institutionId,lesson_plan_id:l.id,enrollment_id:enrollmentId,academic_group_id:l.academic_group_id,academic_year_id:l.academic_year_id,subject_id:l.subject_id,assignment_id:l.assignment_id,attendance_status:status,arrival_time:arrival,notes,recorded_by:ctx.user.id},{onConflict:"lesson_plan_id,enrollment_id"});
    if(error)throw error;
   }
   await loadRoster();render();msg("Asistencia guardada correctamente.");
  }catch(e){msg(e.message||"No se pudo guardar la asistencia.",true);}
  finally{state.busy=false;}
 }
 async function draw(){
  const c=window.ANIA_AUTH_CONTEXT,x=snap();if(!c?.ready){host.innerHTML="Validando sesión…";return;}if(!c.user){host.innerHTML="Inicia sesión para registrar asistencia.";return;}
  if(c.error){host.innerHTML='<div class="notice">'+esc(c.error)+'</div>';return;}
  if(!isTeacher()&&!canReview()){host.innerHTML='<div class="notice">Tu rol no tiene acceso a este módulo.</div>';return;}
  if(!x?.activeInstitutionId){host.innerHTML='<div class="notice">Selecciona una institución activa para continuar.</div>';return;}
  try{await load();render();}catch(e){host.innerHTML='<div class="notice">'+esc(e.message||"No se pudo cargar asistencia.")+'</div>';}
 }
 window.addEventListener("ania:view",e=>{if(e.detail?.view==="asistencia")draw();});
 window.addEventListener("ania:authorization",()=>{if(document.querySelector('.navitem.active[data-view="asistencia"]'))draw();});
 window.addEventListener("ania:core:institution-context",()=>{if(document.querySelector('.navitem.active[data-view="asistencia"]'))draw();});
 window.addEventListener("online",async()=>{const user=window.ANIA_AUTH_CONTEXT?.user;if(user&&window.ANIA_SUPABASE){try{const result=await window.ANIA_OFFLINE?.flushAttendance(window.ANIA_SUPABASE,user.id);if(document.querySelector('.navitem.active[data-view="asistencia"]')){await draw();if(result?.synced)msg("Se sincronizaron "+result.synced+" registro(s); pendientes: "+result.pending+".");}}catch(e){console.warn("ANIA: sincronización pendiente",e);}}});
 if(document.querySelector('.navitem.active[data-view="asistencia"]'))draw();
})();
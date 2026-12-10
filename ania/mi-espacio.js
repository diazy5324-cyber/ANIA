/* ANIA · espacio personal del estudiante; las consultas quedan limitadas a su vínculo verificado. */
(() => {
 "use strict";
 const host=document.getElementById("ania-workspace");if(!host)return;
 const state={institutionId:null,student:null,enrollments:[],groups:[],years:[],results:[],assessments:[],attendance:[],lessons:[]};
 const db=()=>window.ANIA_SUPABASE,auth=()=>window.ANIA_AUTH_CONTEXT,snap=()=>window.ANIA_CORE?.context.getSnapshot();
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const date=v=>v?new Date(v+"T00:00:00").toLocaleDateString("es-CO",{day:"2-digit",month:"short",year:"numeric"}):"Sin fecha";
 async function load(){
  const c=auth(),x=snap();if(!c?.user||!x?.activeInstitutionId)throw new Error("Inicia sesión y selecciona una institución.");
  state.institutionId=x.activeInstitutionId;
  const link=await db().from("ania_student_membership_links").select("student_id,link_status,verified_at").eq("institution_id",state.institutionId).eq("link_status","active").not("verified_at","is",null).maybeSingle();
  if(link.error)throw link.error;if(!link.data){state.student=null;return;}
  const sr=await db().from("ania_students").select("id,first_names,last_names,student_code,student_status").eq("institution_id",state.institutionId).eq("id",link.data.student_id).maybeSingle();
  if(sr.error)throw sr.error;state.student=sr.data;
  const er=await db().from("ania_enrollments").select("id,academic_year_id,academic_group_id,enrollment_status,enrolled_on").eq("institution_id",state.institutionId).eq("student_id",state.student.id).order("enrolled_on",{ascending:false});
  if(er.error)throw er.error;state.enrollments=er.data||[];
  const groupIds=[...new Set(state.enrollments.map(e=>e.academic_group_id))],yearIds=[...new Set(state.enrollments.map(e=>e.academic_year_id))],enrollmentIds=state.enrollments.map(e=>e.id);
  const [gr,yr,rr,ar,att,lp]=await Promise.all([
   groupIds.length?db().from("ania_academic_groups").select("id,name,academic_year_id").eq("institution_id",state.institutionId).in("id",groupIds):Promise.resolve({data:[],error:null}),
   yearIds.length?db().from("ania_academic_years").select("id,name,is_current").eq("institution_id",state.institutionId).in("id",yearIds):Promise.resolve({data:[],error:null}),
   enrollmentIds.length?db().from("ania_assessment_results").select("id,assessment_id,enrollment_id,score,feedback,graded_at").eq("institution_id",state.institutionId).in("enrollment_id",enrollmentIds).order("graded_at",{ascending:false}):Promise.resolve({data:[],error:null}),
   db().from("ania_assessments").select("id,title,subject_id,grading_period_id,due_date,assessment_status").eq("institution_id",state.institutionId).in("assessment_status",["published","closed"]),
   enrollmentIds.length?db().from("ania_attendance_records").select("id,lesson_plan_id,enrollment_id,attendance_status,arrival_time,created_at").eq("institution_id",state.institutionId).in("enrollment_id",enrollmentIds):Promise.resolve({data:[],error:null}),
   groupIds.length?db().from("ania_lesson_plans").select("id,title,scheduled_on,lesson_status,academic_group_id,academic_year_id").eq("institution_id",state.institutionId).in("academic_group_id",groupIds).in("lesson_status",["planned","completed"]).order("scheduled_on",{ascending:false}).limit(20):Promise.resolve({data:[],error:null})
  ]);
  for(const q of [gr,yr,rr,ar,att,lp])if(q.error)throw q.error;
  state.groups=gr.data||[];state.years=yr.data||[];state.results=rr.data||[];state.assessments=ar.data||[];state.attendance=att.data||[];state.lessons=lp.data||[];
 }
 function render(){
  if(!state.student){host.innerHTML='<div class="sectionhead" style="margin-top:25px"><h3>Mi espacio</h3></div><div class="notice">Tu cuenta tiene rol de estudiante, pero todavía no está vinculada a una ficha escolar verificada. Solicita al administrador institucional que complete la vinculación.</div>';return;}
  const active=state.enrollments.find(e=>e.enrollment_status==="active"),g=state.groups.find(x=>x.id===active?.academic_group_id),y=state.years.find(x=>x.id===active?.academic_year_id);
  const present=state.attendance.filter(x=>x.attendance_status==="present"||x.attendance_status==="late").length,absent=state.attendance.filter(x=>x.attendance_status==="absent").length;
  const gradeRows=state.results.map(r=>{const a=state.assessments.find(x=>x.id===r.assessment_id);return '<article style="border-bottom:1px solid #edf1f4;padding:10px 0"><div style="display:flex;justify-content:space-between;gap:10px"><strong style="font-size:13px">'+esc(a?.title||"Evaluación")+'</strong><span class="status">'+Number(r.score).toFixed(2)+'</span></div>'+(r.feedback?'<p style="font-size:12px;color:#53697b;margin:5px 0">'+esc(r.feedback)+'</p>':'')+'<small style="color:#68798a">'+esc(r.graded_at?new Date(r.graded_at).toLocaleDateString("es-CO"):"")+'</small></article>';}).join("");
  const lessons=state.lessons.map(l=>'<article style="border-bottom:1px solid #edf1f4;padding:10px 0"><strong style="font-size:13px">'+esc(l.title)+'</strong><div style="font-size:11px;color:#68798a">'+esc(date(l.scheduled_on))+' · '+esc(l.lesson_status==="completed"?"Realizada":"Programada")+'</div></article>').join("");
  host.innerHTML='<div class="sectionhead" style="margin-top:25px"><h3>Mi espacio de estudiante</h3><span>Información de tu trayectoria escolar</span></div><section class="panel" style="padding:20px"><div class="eyebrow">Perfil escolar</div><h2 style="margin:7px 0 3px;font-size:22px">'+esc(state.student.first_names+" "+state.student.last_names)+'</h2><p style="margin:0;color:#68798a;font-size:12px">Código: '+esc(state.student.student_code||"No asignado")+' · '+esc(y?.name||"Sin año activo")+' · '+esc(g?.name||"Sin grupo activo")+'</p><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px;margin:18px 0"><div class="stat" style="padding:12px"><small>Registros de asistencia</small><strong style="display:block;font-size:23px">'+state.attendance.length+'</strong></div><div class="stat" style="padding:12px"><small>Presente / tarde</small><strong style="display:block;font-size:23px">'+present+'</strong></div><div class="stat" style="padding:12px"><small>Ausencias</small><strong style="display:block;font-size:23px">'+absent+'</strong></div><div class="stat" style="padding:12px"><small>Calificaciones</small><strong style="display:block;font-size:23px">'+state.results.length+'</strong></div></div><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:22px"><section><h3 style="font-size:15px">Mis calificaciones</h3>'+(gradeRows||'<p style="font-size:12px;color:#68798a">Todavía no hay calificaciones publicadas.</p>')+'</section><section><h3 style="font-size:15px">Mis clases</h3>'+(lessons||'<p style="font-size:12px;color:#68798a">No hay clases programadas disponibles.</p>')+'</section></div></section><p class="notice">Esta información se obtiene de tu ficha vinculada y de los registros que la institución ha autorizado para tu cuenta. Los datos personales privados no se muestran en este espacio.</p>';
 }
 async function draw(){
  const c=auth(),x=snap();if(!c?.ready){host.innerHTML="Validando sesión…";return;}
  if(!c.user){host.innerHTML='<div class="notice">Inicia sesión para acceder a tu espacio.</div>';return;}
  if(c.error){host.innerHTML='<div class="notice">'+esc(c.error)+'</div>';return;}
  if(!c.roles?.includes("student")){host.innerHTML='<div class="notice">Este espacio está disponible para cuentas con rol estudiante.</div>';return;}
  if(!x?.activeInstitutionId){host.innerHTML='<div class="notice">Selecciona tu institución.</div>';return;}
  try{await load();render();}catch(e){host.innerHTML='<div class="notice">'+esc(e.message||"No se pudo cargar tu espacio.")+'</div>';}
 }
 window.addEventListener("ania:view",e=>{if(e.detail?.view==="mi-espacio")draw();});
 window.addEventListener("ania:authorization",()=>{if(document.querySelector('.navitem.active[data-view="mi-espacio"]'))draw();});
 window.addEventListener("ania:core:institution-context",()=>{if(document.querySelector('.navitem.active[data-view="mi-espacio"]'))draw();});
 if(document.querySelector('.navitem.active[data-view="mi-espacio"]'))draw();
})();
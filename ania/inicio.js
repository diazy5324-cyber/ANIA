/* ANIA · tablero dinámico por rol, institución y datos autorizados. */
(() => {
 "use strict";
 const host=document.getElementById("ania-workspace");if(!host)return;
 const db=()=>window.ANIA_SUPABASE,auth=()=>window.ANIA_AUTH_CONTEXT,snap=()=>window.ANIA_CORE?.context.getSnapshot(),roles=()=>auth()?.roles||[];
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const staff=()=>roles().some(r=>["platform_admin","institution_admin","academic_coordinator","administrative_staff"].includes(r));
 const teacher=()=>roles().includes("teacher"),student=()=>roles().includes("student"),guardian=()=>roles().includes("guardian");
 async function count(table,filters=[]){
  let q=db().from(table).select("id",{count:"exact",head:true});
  for(const [method,args] of filters)q=q[method](...args);
  const r=await q;if(r.error){console.warn("ANIA dashboard:",table,r.error.message);return null;}return r.count??0;
 }
 function card(label,value,description){return '<article class="stat" style="padding:14px"><small>'+esc(label)+'</small><strong style="display:block;font-size:25px;margin:5px 0">'+(value===null?"—":Number(value).toLocaleString("es-CO"))+'</strong><span style="font-size:11px;color:#68798a">'+esc(description)+'</span></article>';}
 function action(label,view){return '<button type="button" data-go="'+esc(view)+'" style="border:1px solid #dce5ec;border-radius:8px;background:#fff;padding:9px 12px;color:#245b88;font-size:12px">'+esc(label)+'</button>';}
 async function draw(){
  const c=auth(),x=snap();if(!c?.ready){host.innerHTML='<div class="notice">Validando sesión…</div>';return;}
  if(!c.user){host.innerHTML='<div class="notice">Inicia sesión para consultar el tablero de ANIA.</div>';return;}
  if(c.error){host.innerHTML='<div class="notice">No se pudo validar tu sesión.</div>';return;}
  if(!x?.activeInstitutionId){host.innerHTML='<div class="notice">Selecciona una institución para consultar su tablero.</div>';return;}
  const iid=x.activeInstitutionId,inst=x.activeInstitutionName||"Institución activa";
  host.innerHTML='<section class="dashboard-welcome"><div><span class="dashboard-kicker">TU ESPACIO DE TRABAJO</span><h2>Una comunidad. Un propósito: aprender mejor.</h2><p>Consulta tus herramientas académicas y continúa donde tu labor educativa lo necesita.</p></div><div class="dashboard-orbit" aria-hidden="true"><span>✦</span><i></i></div></section><div class="sectionhead dashboard-section-title"><h3>Resumen institucional</h3><span>'+esc(inst)+'</span></div><section class="panel dashboard-panel"><div class="dashboard-live"><span class="live-dot"></span><div id="ania-dashboard-message">Consultando únicamente los datos autorizados para tu cuenta…</div></div><div id="ania-dashboard-stats" class="dashboard-stats"></div><div class="sectionhead dashboard-actions-title"><h3>Accesos directos</h3><span>Herramientas disponibles según tu rol</span></div><div id="ania-dashboard-actions" class="dashboard-actions"></div><div class="notice dashboard-notice">Los indicadores respetan la institución activa y las políticas de acceso de la base de datos. Los valores «—» indican que no fue posible consultar ese indicador con los permisos actuales.</div></section>';
  const filters=[["eq",["institution_id",iid]]];
  const jobs=[
   ["Estudiantes","ania_students",filters,"Directorio visible"],
   ["Vinculaciones académicas activas","ania_enrollments",[...filters,["eq",["enrollment_status","active"]]],"Año y grupo autorizados"],
   ["Grupos","ania_academic_groups",filters,"Estructura académica"],
   ["Docentes asignados","ania_teacher_assignments",[...filters,["eq",["assignment_status","active"]]],"Asignaciones activas"],
   ["Clases programadas","ania_lesson_plans",[...filters,["in",["lesson_status",["planned","completed"]]]],"Planeación de clases"],
   ["Actividades publicadas","ania_learning_activities",[...filters,["eq",["activity_status","published"]]],"Tareas y talleres"],
   ["Entregas pendientes","ania_activity_submissions",[...filters,["eq",["submission_status","submitted"]]],"Entregas por revisar"],
   ["Evaluaciones","ania_assessments",filters,"Evaluaciones visibles"],
   ["Asistencias registradas","ania_attendance_records",filters,"Registros accesibles"],
   ["Comunicados","ania_announcements",[...filters,["eq",["announcement_status","published"]]],"Comunicados visibles"],
   ["Eventos","ania_calendar_events",[...filters,["eq",["event_status","published"]]],"Calendario visible"]
  ];
  const chosen=student()?["Estudiantes","Vinculaciones académicas activas","Actividades publicadas","Evaluaciones"]:guardian()?["Estudiantes","Vinculaciones académicas activas","Comunicados","Eventos"]:teacher()?["Estudiantes","Vinculaciones académicas activas","Clases programadas","Actividades publicadas","Entregas pendientes","Asistencias registradas"]:staff()?["Estudiantes","Vinculaciones académicas activas","Grupos","Docentes asignados","Clases programadas","Evaluaciones","Asistencias registradas","Comunicados","Eventos"]:["Estudiantes","Vinculaciones académicas activas"];
  const values=await Promise.all(jobs.filter(j=>chosen.includes(j[0])).map(async j=>({label:j[0],value:await count(j[1],j[2]),desc:j[3]})));
  const stats=host.querySelector("#ania-dashboard-stats");if(stats)stats.innerHTML=values.map(v=>card(v.label,v.value,v.desc)).join("");
  const actions=student()?[["Mi espacio","mi-espacio"],["Progreso académico","progreso"],["Portafolio","portafolio"],["Actividades","actividades"],["Recursos","recursos"],["Boletín","boletines"],["Documentos","documentos"],["Comunicados","comunicados"],["Calendario","calendario"]]:guardian()?[["Familia","acudientes"],["Progreso académico","progreso"],["Portafolio","portafolio"],["Boletín","boletines"],["Documentos","documentos"],["Comunicados","comunicados"],["Calendario","calendario"]]:teacher()?[["Mis grupos","docentes"],["Planeación","planeacion"],["Asistencia","asistencia"],["Evaluaciones","evaluacion"],["Progreso académico","progreso"],["Portafolio","portafolio"],["Actividades","actividades"],["Recursos","recursos"],["Seguimiento","seguimiento"],["Boletín","boletines"]]:[["Estructura académica","estructura"],["Docentes y asignaciones","docentes"],["Estudiantes","estudiantes"],["Horarios","horarios"],["Progreso académico","progreso"],["Portafolio","portafolio"],["Informes","informes"],["Boletines","boletines"],["Documentos","documentos"],["Comunicados","comunicados"],["Calendario","calendario"]];
  const actionsEl=host.querySelector("#ania-dashboard-actions");if(actionsEl)actionsEl.innerHTML=actions.map(a=>action(a[0],a[1])).join("");
  host.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>document.querySelector('.navitem[data-view="'+b.dataset.go+'"]')?.click()));
  const msg=host.querySelector("#ania-dashboard-message");if(msg)msg.textContent=(navigator.onLine?"Conectado":"Sin conexión")+" · Actualizado "+new Date().toLocaleString("es-CO");
 }
 window.addEventListener("ania:view",e=>{if(e.detail?.view==="inicio")draw();});
 window.addEventListener("ania:authorization",()=>{if(document.querySelector('.navitem.active[data-view="inicio"]'))draw();});
 window.addEventListener("ania:core:institution-context",()=>{if(document.querySelector('.navitem.active[data-view="inicio"]'))draw();});
 if(document.querySelector('.navitem.active[data-view="inicio"]'))draw();
})();
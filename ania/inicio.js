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
 function card(label,value,description){const icons={"Estudiantes":"♧","Vinculaciones académicas activas":"✓","Grupos":"▦","Docentes asignados":"♙","Clases programadas":"▣","Actividades publicadas":"▤","Entregas pendientes":"✉","Evaluaciones":"◈","Asistencias registradas":"◷","Comunicados":"✧","Eventos":"▦"};return '<article class="stat" style="padding:14px"><div class="stathead"><span>'+esc(label)+'</span><span class="staticon">'+(icons[label]||"✦")+'</span></div><strong style="display:block;font-size:25px;margin:5px 0">'+(value===null?"—":Number(value).toLocaleString("es-CO"))+'</strong><span style="font-size:11px;color:#68798a">'+esc(description)+'</span></article>';}
 function action(label,view){return '<button type="button" data-go="'+esc(view)+'" style="border:1px solid #dce5ec;border-radius:8px;background:#fff;padding:9px 12px;color:#245b88;font-size:12px">'+esc(label)+'</button>';}
 function drawShowcase(){
  const profiles=[
   {name:"Directivos",tag:"Visión institucional",desc:"Un centro de control para acompañar la gestión académica, revisar indicadores autorizados y orientar decisiones.",icon:"⌂",links:[["Estructura académica","estructura"],["Informes académicos","informes"],["Alertas tempranas","alertas"],["Secretaría académica","secretaria"]]},
   {name:"Secretaría académica",tag:"Gestión escolar",desc:"Un espacio organizado para consultar estudiantes, vinculaciones académicas, documentos y calendario institucional.",icon:"▤",links:[["Estudiantes","estudiantes"],["Vinculaciones","vinculos"],["Documentos","documentos"],["Boletines","boletines"]]},
   {name:"Docentes",tag:"Enseñanza y seguimiento",desc:"Herramientas para planear clases, registrar asistencia, evaluar y acompañar el progreso de los estudiantes.",icon:"✎",links:[["Planeación de clases","planeacion"],["Asistencia","asistencia"],["Evaluaciones","evaluacion"],["Actividades","actividades"]]},
   {name:"Estudiantes",tag:"Mi aprendizaje",desc:"Un entorno personal para consultar actividades, recursos, resultados, calendario y trayectoria académica.",icon:"◇",links:[["Mi espacio","mi-espacio"],["Actividades","actividades"],["Progreso académico","progreso"],["Portafolio","portafolio"]]}
  ];
  host.innerHTML='<section class="ania-profile-showcase"><div class="ania-showcase-head"><div><span class="ania-showcase-kicker">EXPERIENCIA ANIA</span><h2>Cuatro espacios. Una comunidad educativa.</h2><p>Una experiencia clara y especializada para cada integrante de la institución.</p></div><span class="ania-preview-pill">Vista de presentación</span></div><div class="ania-profile-grid">'+profiles.map(p=>'<article class="ania-profile-card"><div class="ania-profile-top"><span class="ania-profile-icon">'+p.icon+'</span><span class="ania-profile-tag">'+p.tag+'</span></div><h3>'+p.name+'</h3><p class="ania-profile-desc">'+p.desc+'</p><div class="ania-mini-screen"><div class="ania-mini-sidebar"><span class="ania-mini-brand">A</span><i></i><i></i><i></i><i></i><i></i></div><div class="ania-mini-main"><div class="ania-mini-line wide"></div><div class="ania-mini-line"></div><div class="ania-mini-stats"><span></span><span></span><span></span></div><div class="ania-mini-content"><span></span><span></span></div></div></div><div class="ania-profile-links">'+p.links.map(l=>'<button type="button" data-go="'+l[1]+'">'+l[0]+' <span>→</span></button>').join("")+'</div><div class="ania-profile-foot">Los datos y funciones se habilitan con tu sesión y permisos.</div></article>').join("")+'</div><div class="ania-showcase-note"><span>✦</span><div><strong>Diseño institucional ANIA</strong><p>Azul profundo, turquesa y acentos dorados; navegación adaptable y módulos conectados. No se muestran datos de ejemplo.</p></div></div></section>';
  host.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>document.querySelector('.navitem[data-view="'+b.dataset.go+'"]')?.click()));
 }

 async function platformCount(table,filters=[]){
  let q=db().from(table).select("id",{count:"exact",head:true});
  for(const [method,args] of filters)q=q[method](...args);
  const r=await q;
  if(r.error){console.warn("ANIA platform dashboard:",table,r.error.message);return {value:null,error:r.error.message};}
  return {value:r.count??0,error:null};
 }
 function platformCard(label,value,detail,icon){
  return '<article class="stat" style="padding:17px;min-width:0"><div class="stathead"><span>'+esc(label)+'</span><span class="staticon">'+icon+'</span></div><strong style="display:block;font-size:29px;margin:9px 0 2px">'+(value===null?"—":Number(value).toLocaleString("es-CO"))+'</strong><small>'+esc(detail)+'</small></article>';
 }
 function platformAction(title,description,view,icon){
  return '<button type="button" data-go="'+esc(view)+'" class="module" style="width:100%;text-align:left;background:#fff"><span class="moduleicon">'+icon+'</span><span style="display:block;min-width:0"><strong style="display:block;font-size:13px;color:#1d3d55">'+esc(title)+'</strong><small style="display:block;color:#68798a;font-size:11px;line-height:1.5;margin-top:4px">'+esc(description)+'</small></span></button>';
 }
 async function drawPlatformAdmin(){
  host.innerHTML='<section class="dashboard-welcome"><div><span class="dashboard-kicker">GOBIERNO NACIONAL DE ANIA</span><h2>Centro de administración de la plataforma</h2><p>Supervisa las instituciones, valida solicitudes de acceso y consulta el estado general de la comunidad educativa desde un único entorno.</p></div><div class="dashboard-orbit" aria-hidden="true"><span style="font-size:48px">✦</span></div></section><div class="sectionhead"><h3>Indicadores de la plataforma</h3><span>Alcance nacional · datos sujetos a permisos del servidor</span></div><section class="panel" style="padding:18px"><div id="ania-platform-status" style="font-size:12px;color:#68798a;margin-bottom:14px">Consultando indicadores nacionales…</div><div id="ania-platform-stats" class="dashboard-stats"></div></section><div class="sectionhead"><h3>Centro de operaciones</h3><span>Accesos administrativos</span></div><section class="modules" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,245px),1fr))">'+
   platformAction("Instituciones educativas","Consultar el directorio y el estado de las instituciones registradas.","instituciones","⌂")+
   platformAction("Solicitudes de registro","Revisar solicitudes de rectoría y vinculaciones institucionales.","solicitudes-institucionales","✓")+
   platformAction("Registro territorial de rectoría","Consultar y gestionar el flujo territorial de rectoría.","registro-rector","＋")+
   platformAction("Usuarios y permisos","Administrar accesos y roles con el alcance autorizado por ANIA.","usuarios","♙")+
   platformAction("Solicitudes docentes","Revisar solicitudes de vinculación docente según las reglas de autorización.","docentes","▤")+
   platformAction("Informes generales","Consultar indicadores académicos disponibles por institución.","informes","▥")+
   platformAction("Alertas tempranas","Identificar señales académicas agregadas que requieren seguimiento.","alertas","◇")+
   platformAction("Cierre académico","Supervisar procesos de cierre y transición académica.","cierre-academico","▣")+
   '</section><div class="notice" style="margin-top:18px">La administración general no reemplaza al rector ni modifica las planeaciones, evaluaciones o asistencias de los docentes. Las operaciones de cada módulo se ejecutan únicamente cuando las políticas de Supabase autorizan la acción.</div>';
  host.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>document.querySelector('.navitem[data-view="'+b.dataset.go+'"]')?.click()));
  const jobs=[
   ["Instituciones registradas",()=>platformCount("ania_institutions"),"Directorio institucional","⌂"],
   ["Instituciones activas",()=>platformCount("ania_institutions",[["eq",["status","active"]]]),"Estado activo","✓"],
   ["Solicitudes de rectoría pendientes",()=>platformCount("ania_institution_requests",[["eq",["status","pending"]]]),"Por revisar","＋"],
   ["Solicitudes de roles pendientes",()=>platformCount("ania_role_requests",[["eq",["status","pending"]]]),"Vinculaciones por validar","♙"]
  ];
  const results=await Promise.all(jobs.map(async j=>({label:j[0],...(await j[1]()),detail:j[2],icon:j[3]})));
  const stats=host.querySelector("#ania-platform-stats");
  if(stats)stats.innerHTML=results.map(x=>platformCard(x.label,x.value,x.detail,x.icon)).join("");
  const status=host.querySelector("#ania-platform-status");
  const failures=results.filter(x=>x.error);
  if(status)status.textContent=(navigator.onLine?"Conectado":"Sin conexión")+" · Actualizado "+new Date().toLocaleString("es-CO")+(failures.length?" · "+failures.length+" indicadores no disponibles por permisos o conexión.":" · Consultas completadas.");
 }
 async function draw(){
  const c=auth(),x=snap();if(!c?.ready){host.innerHTML='<div class="notice">Validando sesión…</div>';return;}
  if([...(c.roles||[]),...(c.globalRoles||[])].includes("platform_admin")){await drawPlatformAdmin();return;}
  if(!c.user){drawShowcase();return;}
  if(c.error){host.innerHTML='<div class="notice">No se pudo validar tu sesión.</div>';return;}
  if(!x?.activeInstitutionId){drawShowcase();return;}
  const iid=x.activeInstitutionId,inst=x.activeInstitutionName||"Institución activa";
  host.innerHTML='<section class="dashboard-welcome"><div><span class="dashboard-kicker">RESUMEN INSTITUCIONAL</span><h2>Una comunidad. Un propósito: aprender mejor.</h2><p>Aprender, enseñar y avanzar juntos, con toda la gestión académica en un solo lugar.</p></div><div class="dashboard-orbit" aria-hidden="true"><svg viewBox="0 0 180 130" role="img"><defs><linearGradient id="aniaBook" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff8dc"/><stop offset="1" stop-color="#c8e7ee"/></linearGradient><linearGradient id="aniaCap" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#ffd978"/><stop offset="1" stop-color="#e5a93f"/></linearGradient></defs><path d="M17 77Q48 54 88 75Q126 53 163 75V112Q124 93 90 116Q54 94 17 112Z" fill="url(#aniaBook)" stroke="#d4e9ed" stroke-width="2"/><path d="M90 76V115M26 84Q55 72 82 88M98 88Q128 71 154 84" fill="none" stroke="#80b8c6" stroke-width="2"/><path d="m33 43 57-27 58 27-58 28Z" fill="url(#aniaCap)" stroke="#f8df9a" stroke-width="2"/><path d="M58 55v20q31 21 64 0V55L90 70Z" fill="#f2c56a"/><path d="M146 45v28" stroke="#f7d47e" stroke-width="4" stroke-linecap="round"/><circle cx="146" cy="77" r="5" fill="#f7d47e"/><path d="m126 12 5-10 5 10 10 5-10 5-5 10-5-10-10-5Z" fill="#f7d47e"/></svg></div></section><div class="sectionhead dashboard-section-title"><h3>Resumen institucional</h3><span>'+esc(inst)+'</span></div><section class="panel dashboard-panel"><div class="dashboard-live"><span class="live-dot"></span><div id="ania-dashboard-message">Consultando únicamente los datos autorizados para tu cuenta…</div></div><div id="ania-dashboard-stats" class="dashboard-stats"></div><div class="sectionhead dashboard-actions-title"><h3>Accesos directos</h3><span>Herramientas disponibles según tu rol</span></div><div id="ania-dashboard-actions" class="dashboard-actions"></div><div class="notice dashboard-notice">Los indicadores respetan la institución activa y las políticas de acceso de la base de datos. Los valores «—» indican que no fue posible consultar ese indicador con los permisos actuales.</div></section>';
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
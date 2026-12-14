/* ANIA · navegación de la plataforma académica. */
(() => {
 const views={
  inicio:{title:"Aprendizaje y seguimiento académico.",sub:"Conecta currículo, docentes, estudiantes y evaluación en un solo entorno académico.",eyebrow:"Panel académico",intro:"Bienvenido a ANIA"},
  instituciones:{title:"Directorio institucional",sub:"Consulta el directorio de instituciones educativas.",eyebrow:"Instituciones",intro:"Encuentra tu institución"},
  "registro-rector":{title:"Registro territorial de rectoría",sub:"Consulta el catálogo territorial de instituciones educativas y verifica su vinculación con ANIA.",eyebrow:"Control territorial",intro:"Instituciones educativas y vinculación de rectoría"},
  "solicitudes-institucionales":{title:"Solicitudes de rectoría",sub:"Revisa las solicitudes de registro de rectoría, coordinación, docencia, secretaría y estudiantes.",eyebrow:"Administración general",intro:"Validación de solicitudes institucionales"},
  secretaria:{title:"Secretaría académica",sub:"Acompaña los registros escolares, las vinculaciones y la documentación académica de la institución.",eyebrow:"Gestión académica",intro:"La operación escolar organizada y trazable"},
  configuracion:{title:"Configuración académica",sub:"Prepara los periodos, niveles y parámetros académicos de tu institución.",eyebrow:"Configuración académica",intro:"Prepara el entorno de aprendizaje"},
  usuarios:{title:"Cuentas y permisos académicos",sub:"Invita docentes y estudiantes y administra sus permisos académicos.",eyebrow:"Comunidad educativa",intro:"Cada integrante con el acceso que necesita"},
  estructura:{title:"Estructura académica",sub:"Organiza sedes, niveles, grados, jornadas, grupos y periodos.",eyebrow:"Organización académica",intro:"La estructura de tu institución"},
  academico:{title:"Gestión académica",sub:"Currículo, planeación y seguimiento pedagógico en un flujo coherente.",eyebrow:"Dominio académico",intro:"Del currículo a la práctica de aula"},
  planeacion:{title:"Planeación de clases",sub:"Prepara sesiones con unidades curriculares, secuencias didácticas y recursos de aprendizaje.",eyebrow:"Trabajo docente",intro:"De la planeación curricular a cada sesión"},
  horarios:{title:"Horarios académicos",sub:"Organiza horarios manualmente o genera propuestas inteligentes según las cargas semanales de grupos y docentes.",eyebrow:"Organización académica",intro:"La jornada escolar organizada"},
  "clases-virtuales":{title:"Clases virtuales y reuniones",sub:"Programa sesiones virtuales por asignación docente y comparte enlaces de acceso privados.",eyebrow:"Aula conectada",intro:"Encuentros virtuales de aprendizaje"},
  cobertura:{title:"Cobertura curricular",sub:"Sigue el avance de unidades curriculares a partir de las planeaciones de clase completadas.",eyebrow:"Seguimiento pedagógico",intro:"Del plan de área al desarrollo de aula"},
  "acompanamiento-docente":{title:"Acompañamiento a la práctica docente",sub:"Orienta conversaciones pedagógicas a partir de planeaciones y planes de área, sin calificar ni clasificar docentes.",eyebrow:"Desarrollo profesional docente",intro:"Acompañamiento formativo basado en evidencias"},
  mejoramiento:{title:"Planes de mejoramiento",sub:"Define metas, estrategias y fechas de revisión para acompañar el progreso de cada estudiante.",eyebrow:"Acompañamiento académico",intro:"Acciones concretas para avanzar"},
  tutorias:{title:"Tutorías y acompañamiento académico",sub:"Programa sesiones de refuerzo vinculadas a estudiantes, grupos y asignaciones docentes.",eyebrow:"Acompañamiento pedagógico",intro:"Acompañamiento individual con seguimiento"},
  guias:{title:"Constructor de guías y talleres",sub:"Diseña materiales de aprendizaje alineados con asignaturas, grupos y competencias.",eyebrow:"Diseño pedagógico",intro:"Materiales de aprendizaje listos para revisar y compartir"},
  asistencia:{title:"Asistencia",sub:"Registra y consulta la asistencia por sesión, grupo y asignatura.",eyebrow:"Seguimiento de aula",intro:"Acompañamiento y permanencia escolar"},
  evaluacion:{title:"Centro integral de evaluación",sub:"Organiza diagnósticos, evaluaciones por periodo, talleres, recuperaciones y resultados.",eyebrow:"Dominio evaluativo",intro:"Evaluar para orientar el aprendizaje"},
  competencias:{title:"Rúbricas y evaluación por competencias",sub:"Define competencias, criterios, niveles de desempeño y evidencias de aprendizaje.",eyebrow:"Evaluación formativa",intro:"Valorar el aprendizaje con criterios observables"},
  preguntas:{title:"Banco de preguntas",sub:"Construye y organiza preguntas por asignatura, grupo y asignación docente.",eyebrow:"Evaluación y medición",intro:"Preguntas con trazabilidad pedagógica"},
  simulacros:{title:"Simulacros",sub:"Construye pruebas a partir de preguntas publicadas y configura su disponibilidad.",eyebrow:"Evaluación aplicada",intro:"Instrumentos listos para la práctica evaluativa"},
  instrumentos:{title:"Instrumentos imprimibles",sub:"Prepara cuadernillos y hojas de respuesta para pruebas y simulacros publicados.",eyebrow:"Evaluación en papel",intro:"Pruebas listas para imprimir y aplicar"},
  "revision-hojas":{title:"Revisión de hojas de respuesta",sub:"Recibe fotografías o escaneos y registra la revisión manual docente.",eyebrow:"Evaluación en papel",intro:"De la hoja física al seguimiento docente"},
  "solicitudes-docentes":{title:"Solicitudes docentes",sub:"Revisa y autoriza las solicitudes de vinculación que envían los docentes a tu institución.",eyebrow:"Supervisión académica",intro:"Revisión y autorización de docentes"},
  docentes:{title:"Docentes y grupos",sub:"Organiza asignaciones, cursos y procesos de acompañamiento pedagógico.",eyebrow:"Comunidad docente",intro:"Equipos de enseñanza conectados"},
  estudiantes:{title:"Estudiantes",sub:"Consulta y acompaña la trayectoria de aprendizaje de cada estudiante.",eyebrow:"Comunidad estudiantil",intro:"Cada estudiante, una trayectoria"},
  vinculos:{title:"Vinculación académica de cuentas",sub:"Verifica qué cuenta autenticada corresponde a cada ficha escolar.",eyebrow:"Identidad estudiantil",intro:"Una identidad digital vinculada a cada ficha escolar"},
  "mi-espacio":{title:"Mi espacio de estudiante",sub:"Consulta tu trayectoria, asistencia, clases y resultados autorizados.",eyebrow:"Espacio personal",intro:"Tu aprendizaje y progreso escolar"},
  "plan-estudio":{title:"Mi plan personal de estudio",sub:"Define metas de aprendizaje, organiza tus acciones y registra tus avances.",eyebrow:"Autonomía y hábitos",intro:"Tu aprendizaje con metas claras"},
  portafolio:{title:"Portafolio académico",sub:"Reúne resultados, evidencias de competencias, rúbricas y acompañamiento académico.",eyebrow:"Trayectoria del estudiante",intro:"Evidencias del proceso de aprendizaje"},
  progreso:{title:"Progreso académico",sub:"Consulta resultados normalizados por asignatura y periodo, junto con los registros de asistencia.",eyebrow:"Analítica del aprendizaje",intro:"Una lectura clara del avance académico"},
  documentos:{title:"Documentos académicos",sub:"Emite y consulta constancias de estudio y documentos de trayectoria académica.",eyebrow:"Documentación académica",intro:"Registros académicos con trazabilidad"},
  reconocimientos:{title:"Reconocimientos y menciones",sub:"Crea, emite, consulta e imprime menciones internas por logros y progreso académico.",eyebrow:"Trayectoria y mérito académico",intro:"Reconocer el esfuerzo y los logros de aprendizaje"},
  carnes:{title:"Identificación estudiantil",sub:"Prepara e imprime identificaciones internas de estudiantes vinculados.",eyebrow:"Comunidad estudiantil",intro:"Identificación para la vida escolar"},
  boletines:{title:"Boletín académico",sub:"Consulta el promedio ponderado de evaluaciones calificadas y la asistencia acumulada.",eyebrow:"Seguimiento académico",intro:"Una visión del progreso del estudiante"},
  calendario:{title:"Calendario académico",sub:"Consulta y organiza eventos académicos, reuniones, evaluaciones y fechas importantes.",eyebrow:"Calendario escolar",intro:"La vida académica organizada"},
  mensajeria:{title:"Mensajería privada",sub:"Comunicación directa y segura entre integrantes de la comunidad educativa.",eyebrow:"Comunidad educativa",intro:"Conversaciones académicas dentro de tu institución"},
  "cierre-academico":{title:"Cierre y transición del año académico",sub:"Prepara el cierre, revisa decisiones de promoción y conserva el historial académico.",eyebrow:"Continuidad académica",intro:"Cierre y transición con trazabilidad institucional"},
  comunicados:{title:"Comunicados escolares",sub:"Comparte avisos académicos por institución o grupo y confirma su lectura.",eyebrow:"Comunicación escolar",intro:"La comunidad educativa informada"},
  novedades:{title:"Centro de novedades académicas",sub:"Consulta comunicados publicados y eventos del calendario según tu vinculación y permisos institucionales.",eyebrow:"Comunidad educativa",intro:"Lo importante de tu vida académica, en un solo lugar"},
  seguimiento:{title:"Observador y seguimiento",sub:"Registra acompañamiento formativo y evidencias vinculadas a competencias.",eyebrow:"Acompañamiento escolar",intro:"Seguimiento del desarrollo del estudiante"},
  actividades:{title:"Actividades y entregas",sub:"Asigna tareas, talleres y proyectos; recibe y califica entregas.",eyebrow:"Aula y aprendizaje",intro:"Actividades que conectan enseñanza y práctica"},
  recursos:{title:"Recursos de aprendizaje",sub:"Organiza materiales, guías y recursos para enseñar y aprender.",eyebrow:"Enseñanza y aprendizaje",intro:"Recursos disponibles para aprender y enseñar"},
  laboratorios:{title:"Laboratorios virtuales",sub:"Realiza prácticas interactivas por grado con instrumentos, materiales, procedimientos y mediciones simuladas.",eyebrow:"Ciencia experimental y tecnología",intro:"Experimentar, observar y aprender en un laboratorio virtual"},
  "espacios-academicos":{title:"Centro de experiencias académicas",sub:"Explora laboratorios, estudios creativos, observatorios y salas inmersivas para todas las asignaturas.",eyebrow:"Aprendizaje experiencial",intro:"Aprender haciendo en cada área del conocimiento"},
  "aula-ingles":{title:"Aula virtual de inglés",sub:"Conecta docentes y hasta 50 estudiantes en clases de inglés en directo con audio, video, escucha y pronunciación.",eyebrow:"English live classroom",intro:"Escuchar, hablar y aprender inglés en tiempo real"},
  informes:{title:"Informes académicos",sub:"Consulta indicadores autorizados de aprendizaje, asistencia y seguimiento.",eyebrow:"Analítica educativa",intro:"Información clara para orientar el aprendizaje"},
  alertas:{title:"Alertas tempranas",sub:"Identifica señales agregadas de asistencia y desempeño para orientar el acompañamiento escolar.",eyebrow:"Prevención y acompañamiento",intro:"Señales pedagógicas para actuar a tiempo"}
 };
 const connected=new Set(["solicitudes-docentes","inicio","secretaria","informes","alertas","carnes","instituciones","configuracion","usuarios","estructura","academico","planeacion","horarios","clases-virtuales","cobertura","acompanamiento-docente","mejoramiento","tutorias","guias","asistencia","evaluacion","competencias","preguntas","simulacros","instrumentos","revision-hojas","docentes","estudiantes","vinculos","mi-espacio","plan-estudio","recursos","laboratorios","espacios-academicos","actividades","seguimiento","comunicados","novedades","calendario","mensajeria","boletines","documentos","reconocimientos","portafolio","progreso","cierre-academico","solicitudes-institucionales","registro-rector"]);
 const labels={platform_admin:"Administrador de plataforma",institution_admin:"Responsable institucional",rector:"Rector",academic_coordinator:"Coordinación académica",administrative_staff:"Secretaría / administrativo",teacher:"Docente",student:"Estudiante"};
 const content=document.querySelector(".content"),hero=document.querySelector(".hero");if(!content||!hero)return;
 let activeView="inicio";
 const workspace=document.createElement("section");workspace.id="ania-workspace";workspace.setAttribute("aria-live","polite");hero.insertAdjacentElement("afterend",workspace);

 const screenGroups={
  inicio:{label:"Centro institucional",links:[["Secretaría","secretaria"],["Estructura","estructura"],["Informes","informes"],["Alertas","alertas"]]},
  instituciones:{label:"Directorio institucional",links:[["Configuración","configuracion"],["Usuarios","usuarios"],["Estructura","estructura"],["Secretaría","secretaria"]]},
  configuracion:{label:"Administración institucional",links:[["Estructura","estructura"],["Usuarios","usuarios"],["Secretaría","secretaria"],["Cierre académico","cierre-academico"]]},
  usuarios:{label:"Comunidad y accesos",links:[["Docentes","docentes"],["Estudiantes","estudiantes"],["Vinculaciones","vinculos"]]},
  estructura:{label:"Organización académica",links:[["Gestión académica","academico"],["Docentes","docentes"],["Horarios","horarios"],["Calendario","calendario"]]},
  horarios:{label:"Organización de jornadas",links:[["Estructura","estructura"],["Docentes","docentes"],["Planeación","planeacion"],["Clases virtuales","clases-virtuales"]]},
  "clases-virtuales":{label:"Aula conectada",links:[["Planeación","planeacion"],["Horarios","horarios"],["Actividades","actividades"],["Recursos","recursos"]]},
  "aula-ingles":{label:"Idiomas y comunicación",links:[["Clases virtuales","clases-virtuales"],["Planeación","planeacion"],["Actividades","actividades"],["Recursos","recursos"]]},
  cobertura:{label:"Seguimiento curricular",links:[["Planes de área","academico"],["Planeación","planeacion"],["Acompañamiento","acompanamiento-docente"],["Informes","informes"]]},
  "acompanamiento-docente":{label:"Desarrollo profesional",links:[["Docentes","docentes"],["Planeación","planeacion"],["Cobertura","cobertura"],["Planes de área","academico"]]},
  mejoramiento:{label:"Acompañamiento académico",links:[["Estudiantes","estudiantes"],["Tutorías","tutorias"],["Seguimiento","seguimiento"],["Progreso","progreso"]]},
  tutorias:{label:"Refuerzo y acompañamiento",links:[["Estudiantes","estudiantes"],["Planes de mejoramiento","mejoramiento"],["Actividades","actividades"],["Calendario","calendario"]]},
  guias:{label:"Diseño de aprendizaje",links:[["Recursos","recursos"],["Actividades","actividades"],["Competencias","competencias"],["Planeación","planeacion"]]},
  competencias:{label:"Evaluación por competencias",links:[["Evaluaciones","evaluacion"],["Rúbricas","competencias"],["Seguimiento","seguimiento"],["Portafolio","portafolio"]]},
  preguntas:{label:"Banco de evaluación",links:[["Evaluaciones","evaluacion"],["Simulacros","simulacros"],["Instrumentos","instrumentos"],["Revisión de hojas","revision-hojas"]]},
  simulacros:{label:"Evaluación aplicada",links:[["Preguntas","preguntas"],["Instrumentos","instrumentos"],["Revisión de hojas","revision-hojas"],["Boletines","boletines"]]},
  instrumentos:{label:"Evaluación en papel",links:[["Simulacros","simulacros"],["Preguntas","preguntas"],["Revisión de hojas","revision-hojas"],["Evaluaciones","evaluacion"]]},
  "revision-hojas":{label:"Revisión de respuestas",links:[["Instrumentos","instrumentos"],["Simulacros","simulacros"],["Evaluaciones","evaluacion"],["Boletines","boletines"]]},
  vinculos:{label:"Identidad estudiantil",links:[["Estudiantes","estudiantes"],["Usuarios","usuarios"],["Boletines","boletines"]]},
  "plan-estudio":{label:"Autonomía del aprendizaje",links:[["Mi espacio","mi-espacio"],["Actividades","actividades"],["Recursos","recursos"],["Progreso","progreso"]]},
  portafolio:{label:"Evidencias y trayectoria",links:[["Progreso","progreso"],["Competencias","competencias"],["Reconocimientos","reconocimientos"],["Boletines","boletines"]]},
  progreso:{label:"Analítica del aprendizaje",links:[["Boletines","boletines"],["Portafolio","portafolio"],["Asistencia","asistencia"],["Alertas","alertas"]]},
  documentos:{label:"Gestión documental académica",links:[["Secretaría","secretaria"],["Estudiantes","estudiantes"],["Boletines","boletines"],["Carnés","carnes"]]},
  reconocimientos:{label:"Logros y menciones",links:[["Estudiantes","estudiantes"],["Portafolio","portafolio"],["Progreso","progreso"],["Documentos","documentos"]]},
  carnes:{label:"Identificación escolar",links:[["Estudiantes","estudiantes"],["Vinculaciones","vinculos"],["Secretaría","secretaria"],["Documentos","documentos"]]},
  boletines:{label:"Resultados académicos",links:[["Evaluaciones","evaluacion"],["Asistencia","asistencia"],["Progreso","progreso"],["Portafolio","portafolio"]]},
  mensajeria:{label:"Comunicación privada",links:[["Comunicados","comunicados"],["Novedades","novedades"],["Calendario","calendario"],["Secretaría","secretaria"]]},
  "cierre-academico":{label:"Continuidad académica",links:[["Secretaría","secretaria"],["Estudiantes","estudiantes"],["Boletines","boletines"],["Informes","informes"]]},
  comunicados:{label:"Comunicación escolar",links:[["Novedades","novedades"],["Mensajería","mensajeria"],["Calendario","calendario"],["Grupos","docentes"]]},
  novedades:{label:"Actualidad académica",links:[["Comunicados","comunicados"],["Calendario","calendario"],["Mensajería","mensajeria"],["Mi espacio","mi-espacio"]]},
  seguimiento:{label:"Observación y acompañamiento",links:[["Estudiantes","estudiantes"],["Competencias","competencias"],["Tutorías","tutorias"],["Mejoramiento","mejoramiento"]]},
  laboratorios:{label:"Ciencia y experimentación",links:[["Centro de experiencias","espacios-academicos"],["Recursos","recursos"],["Actividades","actividades"],["Planeación","planeacion"]]},
  "espacios-academicos":{label:"Campus de experiencias",links:[["Laboratorios virtuales","laboratorios"],["Clases virtuales","clases-virtuales"],["Recursos","recursos"],["Actividades","actividades"]]},
  recursos:{label:"Biblioteca de aprendizaje",links:[["Guías","guias"],["Actividades","actividades"],["Planeación","planeacion"],["Mi espacio","mi-espacio"]]},
  alertas:{label:"Prevención y permanencia",links:[["Informes","informes"],["Asistencia","asistencia"],["Progreso","progreso"],["Seguimiento","seguimiento"]]},
  secretaria:{label:"Gestión escolar",links:[["Estudiantes","estudiantes"],["Vinculaciones","vinculos"],["Documentos","documentos"],["Boletines","boletines"]]},
  academico:{label:"Gestión pedagógica",links:[["Estructura","estructura"],["Planes de área","academico"],["Planeación","planeacion"],["Cobertura","cobertura"]]},
  planeacion:{label:"Trabajo docente",links:[["Planes de área","academico"],["Horarios","horarios"],["Recursos","recursos"],["Actividades","actividades"]]},
  asistencia:{label:"Seguimiento de aula",links:[["Grupos","docentes"],["Asistencia","asistencia"],["Alertas","alertas"],["Informes","informes"]]},
  evaluacion:{label:"Evaluación del aprendizaje",links:[["Preguntas","preguntas"],["Simulacros","simulacros"],["Competencias","competencias"],["Boletines","boletines"]]},
  docentes:{label:"Equipo docente",links:[["Asignaciones","docentes"],["Planeación","planeacion"],["Acompañamiento","acompanamiento-docente"],["Tutorías","tutorias"]]},
  estudiantes:{label:"Trayectoria estudiantil",links:[["Vinculaciones","vinculos"],["Boletines","boletines"],["Seguimiento","seguimiento"],["Portafolio","portafolio"]]},
  "mi-espacio":{label:"Portal del estudiante",links:[["Mi plan","plan-estudio"],["Actividades","actividades"],["Recursos","recursos"],["Progreso","progreso"]]},
  informes:{label:"Analítica académica",links:[["Progreso","progreso"],["Boletines","boletines"],["Asistencia","asistencia"],["Alertas","alertas"]]},
  calendario:{label:"Agenda escolar",links:[["Comunicados","comunicados"],["Novedades","novedades"],["Horarios","horarios"],["Tutorías","tutorias"]]},
  actividades:{label:"Aula y aprendizaje",links:[["Guías","guias"],["Recursos","recursos"],["Evaluaciones","evaluacion"],["Seguimiento","seguimiento"]]}
 };
 const frame=document.createElement("section");frame.id="ania-screen-frame";frame.setAttribute("aria-label","Presentación del módulo activo");workspace.insertAdjacentElement("beforebegin",frame);
 function renderScreenFrame(v){
  /* Los módulos operativos no deben mostrar el marco decorativo ni accesos genéricos. */
  if(connected.has(activeView)){frame.innerHTML="";frame.hidden=true;return;}
  frame.hidden=false;
  const group=screenGroups[activeView]||{label:v.eyebrow||"Espacio académico",links:[["Resumen","inicio"],["Calendario","calendario"],["Comunicados","comunicados"],["Mensajería","mensajeria"]]};
  const activeLabel=document.querySelector('[data-view="'+activeView+'"]')?.textContent.trim()||v.title;
  frame.innerHTML='<div class="ania-module-banner"><div class="ania-module-banner-copy"><span class="ania-module-kicker">ANIA / '+esc(group.label)+'</span><h2>'+esc(activeLabel)+'</h2><p>'+esc(v.sub||"Gestiona y consulta la información académica autorizada.")+'</p><div class="ania-module-meta"><span><i></i> Entorno académico</span><span>Acceso según rol y permisos</span></div></div><div class="ania-module-emblem" aria-hidden="true"><div class="ania-emblem-orbit"></div><div class="ania-emblem-core">A</div><span>APRENDER<br>AVANZAR</span></div></div><div class="ania-module-shortcuts"><div class="ania-shortcut-heading"><div><span>ACCESOS RELACIONADOS</span><strong>'+esc(group.label)+'</strong></div><small>Explora las herramientas de este espacio</small></div><div class="ania-shortcut-list">'+group.links.map((l,i)=>'<button type="button" data-screen-go="'+l[1]+'" '+(l[1]===activeView?'aria-current="page"':'')+'><span class="ania-shortcut-index">0'+(i+1)+'</span><span>'+esc(l[0])+'</span><b>↗</b></button>').join("")+'</div></div>';
  frame.querySelectorAll("[data-screen-go]").forEach(b=>b.addEventListener("click",()=>document.querySelector('.navitem[data-view="'+b.dataset.screenGo+'"]')?.click()));
 }

 function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
 function roleLabel(){const c=window.ANIA_AUTH_CONTEXT;if(!c?.user)return "Sin sesión";if(c.error)return "Autorización no validada";const rs=c.roles||[];return rs.length?rs.map(r=>labels[r]||r).join(" · "):"Sin rol institucional activo";}
 function render(){
  const v=views[activeView]||views.inicio;
  const crumb=document.getElementById("crumb"),title=document.getElementById("pageTitle"),sub=document.getElementById("pageSub");
  const userLabel=document.getElementById("ania-user-label"),userRole=document.getElementById("ania-user-role");
  const auth=window.ANIA_AUTH_CONTEXT;
  if(userLabel)userLabel.textContent=auth?.user?.email?auth.user.email.split("@")[0]:"Comunidad ANIA";
  if(userRole)userRole.textContent=roleLabel();
  if(crumb)crumb.textContent=document.querySelector('[data-view="'+activeView+'"]')?.textContent.trim()||"Resumen académico";
  if(title)title.textContent=v.title;if(sub)sub.textContent=v.sub;
  if(hero){
   hero.innerHTML='<div class="eyebrow">'+esc(v.eyebrow||"Plataforma académica ANIA")+'</div><h2>'+esc(v.intro||v.title)+'</h2><p>'+esc(v.sub||"Organiza la enseñanza y el aprendizaje en un solo entorno.")+'</p>';
   hero.setAttribute("aria-label",v.title||"Módulo académico");
  }
  workspace.dataset.activeView=activeView;
  renderScreenFrame(v);
  if(connected.has(activeView)){
   /* Los módulos conectados dibujan su propia pantalla funcional. */
   workspace.innerHTML="";
  }else{
   workspace.innerHTML='<div class="sectionhead" style="margin-top:25px"><h3>'+esc(v.intro)+'</h3><span>'+esc(roleLabel())+'</span></div>'+
    '<div class="panel" style="padding:20px"><div class="eyebrow">'+esc(v.eyebrow)+'</div><p style="margin:8px 0;color:#53697b;font-size:13px">'+esc(v.sub)+'</p><span class="status">En desarrollo</span></div>';
  }
  /* Avisar después de actualizar sesión y contexto para que el módulo se pinte. */
  window.dispatchEvent(new CustomEvent("ania:view",{detail:{view:activeView}}));
  /* Respaldo visible: una falla al iniciar un módulo conectado nunca debe dejar
     el espacio de trabajo completamente en blanco. */
  if(activeView==="solicitudes-docentes"&&!workspace.querySelector("#ania-teacher-requests-message")){
   workspace.innerHTML='<section class="panel" style="padding:22px;margin-top:20px"><h3 style="margin:0 0 8px;color:#173b55">Gestión de solicitudes docentes</h3><p style="margin:0 0 14px;color:#53697b">El apartado no pudo iniciar su consulta automática. No se han eliminado solicitudes ni se ha cambiado ninguna autorización.</p><div role="status" style="padding:12px;border:1px solid #ead8b5;border-radius:10px;background:#fff9ec;color:#76531b;font-size:13px">El módulo de solicitudes no terminó de cargar. Mientras se restablece, puedes consultar los docentes vinculados desde «Docentes y grupos».</div><button type="button" id="ania-open-teachers-fallback" style="margin-top:14px;padding:10px 15px;border:0;border-radius:9px;background:#176b70;color:#fff;font-weight:700;cursor:pointer">Abrir Docentes y grupos</button></section>';
   workspace.querySelector("#ania-open-teachers-fallback")?.addEventListener("click",()=>document.querySelector('.navitem[data-view="docentes"]')?.click());
  }
 }
 document.querySelectorAll(".navitem").forEach(btn=>btn.addEventListener("click",()=>{
  document.querySelectorAll(".navitem").forEach(x=>x.classList.toggle("active",x===btn));
  activeView=btn.dataset.view||"inicio";render();
 }));
 window.addEventListener("ania:authorization",render);
 window.addEventListener("ania:core:institution-context",render);
 render();
})();

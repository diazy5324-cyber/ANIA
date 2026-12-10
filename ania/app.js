/* ANIA · navegación institucional. Las vistas conectadas delegan su contenido a módulos reales. */
(() => {
 const views={
  inicio:{title:"Una institución, una visión integral.",sub:"Organiza la gestión escolar y conecta el trabajo de toda la comunidad educativa.",eyebrow:"Panel institucional",intro:"Bienvenido al espacio de gestión de ANIA"},
  instituciones:{title:"Directorio institucional",sub:"Consulta el directorio público de instituciones educativas.",eyebrow:"Directorio público",intro:"Encuentra una institución"},
  configuracion:{title:"Configuración institucional",sub:"Prepara la identidad, la estructura académica y los periodos de tu institución.",eyebrow:"Administración institucional",intro:"Configura tu espacio educativo"},
  usuarios:{title:"Usuarios y permisos",sub:"Invita integrantes y administra las membresías de tu institución.",eyebrow:"Administración de acceso",intro:"Cada persona con su rol y alcance"},
  estructura:{title:"Estructura académica",sub:"Organiza sedes, niveles, grados, jornadas, grupos y periodos.",eyebrow:"Organización escolar",intro:"La estructura de tu institución"},
  academico:{title:"Gestión académica",sub:"Currículo, planeación y seguimiento pedagógico en un flujo coherente.",eyebrow:"Dominio académico",intro:"Del currículo a la práctica de aula"},
  planeacion:{title:"Planeación de clases",sub:"Programa sesiones vinculadas a grupos, asignaturas y periodos académicos.",eyebrow:"Trabajo docente",intro:"De la planeación curricular a cada sesión"},
  horarios:{title:"Horarios institucionales",sub:"Organiza las franjas de clase por grupo, asignatura y docente.",eyebrow:"Organización académica",intro:"La jornada escolar organizada"},
  "clases-virtuales":{title:"Clases virtuales y reuniones",sub:"Programa sesiones virtuales por asignación docente y comparte enlaces de acceso privados.",eyebrow:"Aula conectada",intro:"Encuentros virtuales de aprendizaje"},
  cobertura:{title:"Cobertura curricular",sub:"Sigue el avance de unidades curriculares a partir de las planeaciones de clase completadas.",eyebrow:"Seguimiento pedagógico",intro:"Del plan de área al desarrollo de aula"},
  mejoramiento:{title:"Planes de mejoramiento",sub:"Define metas, estrategias y fechas de revisión para acompañar el progreso de cada estudiante.",eyebrow:"Acompañamiento académico",intro:"Acciones concretas para avanzar"},
  asistencia:{title:"Asistencia",sub:"Registra y consulta la asistencia por sesión, grupo y asignatura.",eyebrow:"Seguimiento de aula",intro:"Acompañamiento y permanencia escolar"},
  evaluacion:{title:"Evaluación y resultados",sub:"Diseña instrumentos y analiza el aprendizaje con trazabilidad.",eyebrow:"Dominio evaluativo",intro:"Evaluar para orientar el aprendizaje"},
  preguntas:{title:"Banco de preguntas",sub:"Construye y organiza preguntas por asignatura, grupo y asignación docente.",eyebrow:"Evaluación y medición",intro:"Preguntas con trazabilidad pedagógica"},
  simulacros:{title:"Simulacros",sub:"Construye pruebas a partir de preguntas publicadas y configura su disponibilidad.",eyebrow:"Evaluación aplicada",intro:"Instrumentos listos para la práctica evaluativa"},
  instrumentos:{title:"Instrumentos imprimibles",sub:"Prepara cuadernillos y hojas de respuesta para pruebas y simulacros publicados.",eyebrow:"Evaluación en papel",intro:"Pruebas listas para imprimir y aplicar"},\n  "revision-hojas":{title:"Revisión de hojas de respuesta",sub:"Recibe fotografías o escaneos y registra la revisión manual docente.",eyebrow:"Evaluación en papel",intro:"De la hoja física al seguimiento docente"},
  docentes:{title:"Docentes y grupos",sub:"Organiza asignaciones, cursos y procesos de acompañamiento.",eyebrow:"Comunidad docente",intro:"Equipos de trabajo conectados"},
  estudiantes:{title:"Estudiantes",sub:"Consulta y acompaña la trayectoria de aprendizaje de cada estudiante.",eyebrow:"Comunidad estudiantil",intro:"Cada estudiante, una trayectoria"},
  vinculos:{title:"Vinculación de cuentas de estudiantes",sub:"Verifica qué cuenta autenticada corresponde a cada ficha oficial.",eyebrow:"Identidad estudiantil",intro:"Una identidad digital vinculada a cada ficha escolar"},
  "mi-espacio":{title:"Mi espacio de estudiante",sub:"Consulta tu trayectoria, asistencia, clases y resultados autorizados.",eyebrow:"Espacio personal",intro:"Tu aprendizaje y progreso escolar"},\n  "plan-estudio":{title:"Mi plan personal de estudio",sub:"Define metas de aprendizaje, organiza tus acciones y registra tus avances.",eyebrow:"Autonomía y hábitos",intro:"Tu aprendizaje con metas claras"},
  acudientes:{title:"Acudientes y familia",sub:"Administra los vínculos familiares y consulta la información autorizada de los estudiantes.",eyebrow:"Comunidad familiar",intro:"Familia e institución conectadas"},
  documentos:{title:"Documentos y constancias",sub:"Emite, consulta y revoca constancias de matrícula y certificados de estudio.",eyebrow:"Gestión documental",intro:"Documentos académicos con trazabilidad"},
  carnes:{title:"Carnés estudiantiles",sub:"Prepara e imprime carnés de estudiantes matriculados en la institución.",eyebrow:"Identificación escolar",intro:"Carnés listos para imprimir"}
  boletines:{title:"Boletín académico",sub:"Consulta el promedio ponderado de evaluaciones calificadas y la asistencia acumulada.",eyebrow:"Seguimiento académico",intro:"Una visión del progreso del estudiante"},
  calendario:{title:"Calendario académico",sub:"Consulta y organiza eventos institucionales, reuniones, evaluaciones y fechas importantes.",eyebrow:"Calendario escolar",intro:"La vida institucional organizada"},
  comunicados:{title:"Comunicados institucionales",sub:"Comparte avisos por institución o grupo y confirma su lectura.",eyebrow:"Comunicación escolar",intro:"La comunidad educativa informada"},
  seguimiento:{title:"Observador y seguimiento",sub:"Registra observaciones académicas, convivencia, logros y planes de acompañamiento.",eyebrow:"Acompañamiento escolar",intro:"Seguimiento integral del estudiante"},
  actividades:{title:"Actividades y entregas",sub:"Asigna tareas, talleres y proyectos; recibe y califica entregas.",eyebrow:"Aula y aprendizaje",intro:"Actividades que conectan enseñanza y práctica"},
  recursos:{title:"Recursos y aula virtual",sub:"Conecta materiales, actividades, entregas y comunicación.",eyebrow:"Enseñanza y aprendizaje",intro:"Recursos disponibles para aprender y enseñar"},
  informes:{title:"Informes institucionales",sub:"Convierte la información autorizada en seguimiento y decisiones.",eyebrow:"Analítica educativa",intro:"Información clara para decidir mejor"},
  alertas:{title:"Alertas tempranas",sub:"Identifica señales agregadas de asistencia y desempeño para orientar el acompañamiento escolar.",eyebrow:"Prevención y acompañamiento",intro:"Señales pedagógicas para actuar a tiempo"}
 };
 const connected=new Set(["inicio","informes","alertas","carnes","instituciones","configuracion","usuarios","estructura","academico","planeacion","horarios","clases-virtuales","cobertura","mejoramiento","asistencia","evaluacion","preguntas","simulacros","instrumentos","revision-hojas","docentes","estudiantes","vinculos","mi-espacio","plan-estudio","acudientes","recursos","actividades","seguimiento","comunicados","calendario","boletines","documentos","reconocimientos"]);
 const labels={platform_admin:"Administrador de plataforma",institution_admin:"Administrador institucional",academic_coordinator:"Coordinación académica",administrative_staff:"Personal administrativo",teacher:"Docente",student:"Estudiante",guardian:"Acudiente"};
 const content=document.querySelector(".content"),hero=document.querySelector(".hero");if(!content||!hero)return;
 let activeView="inicio";
 const workspace=document.createElement("section");workspace.id="ania-workspace";workspace.setAttribute("aria-live","polite");hero.insertAdjacentElement("afterend",workspace);
 function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
 function roleLabel(){const c=window.ANIA_AUTH_CONTEXT;if(!c?.user)return "Sin sesión";if(c.error)return "Autorización no validada";const rs=c.roles||[];return rs.length?rs.map(r=>labels[r]||r).join(" · "):"Sin rol institucional activo";}
 function render(){
  const v=views[activeView]||views.inicio;
  const crumb=document.getElementById("crumb"),title=document.getElementById("pageTitle"),sub=document.getElementById("pageSub");
  if(crumb)crumb.textContent=document.querySelector('[data-view="'+activeView+'"]')?.textContent.trim()||"Resumen general";
  if(title)title.textContent=v.title;if(sub)sub.textContent=v.sub;
  workspace.innerHTML='<div class="sectionhead" style="margin-top:25px"><h3>'+esc(v.intro)+'</h3><span>'+esc(roleLabel())+'</span></div>'+
   (connected.has(activeView)?'<div class="panel" style="padding:17px 20px;margin-bottom:14px"><div class="eyebrow">'+esc(v.eyebrow)+'</div><p style="margin:7px 0 0;color:#53697b;font-size:13px">Este espacio utiliza los módulos conectados de ANIA. La información visible y las operaciones disponibles dependen de tu sesión, institución activa y permisos validados por el servidor.</p></div>':
   '<div class="panel" style="padding:20px"><div class="eyebrow">'+esc(v.eyebrow)+'</div><p style="margin:8px 0;color:#53697b;font-size:13px">'+esc(v.sub)+'</p><span class="status">En desarrollo</span></div>');
 }
 document.querySelectorAll(".navitem").forEach(btn=>btn.addEventListener("click",()=>{
  document.querySelectorAll(".navitem").forEach(x=>x.classList.toggle("active",x===btn));
  activeView=btn.dataset.view||"inicio";render();window.dispatchEvent(new CustomEvent("ania:view",{detail:{view:activeView}}));
 }));
 window.addEventListener("ania:authorization",render);
 window.addEventListener("ania:core:institution-context",render);
 render();window.dispatchEvent(new CustomEvent("ania:view",{detail:{view:activeView}}));
})();
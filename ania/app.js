/* ANIA · shell funcional de navegación (sin autenticación ni datos reales).
   Esta capa es una vista de producto; no concede permisos ni simula una sesión. */
(() => {
  const roleNames = {
    directivo: "Directivo", docente: "Docente", estudiante: "Estudiante", secretaria: "Secretaría"
  };
  const views = {
    inicio: {title:"Una institución, una visión integral.", sub:"Organiza la gestión escolar y conecta el trabajo de toda la comunidad educativa.", eyebrow:"Panel institucional", intro:"Bienvenido al espacio de gestión de ANIA", body:"Desde aquí se conectarán los procesos académicos, administrativos y pedagógicos de la institución."},
    instituciones:{title:"Directorio institucional",sub:"Consulta el directorio público de instituciones educativas.",eyebrow:"Directorio público",intro:"Encuentra una institución",items:[["Búsqueda institucional","Busca por nombre o código oficial."],["Ubicación","Consulta el municipio asociado a cada institución."]]},
    configuracion:{title:"Configuración institucional",sub:"Prepara la identidad, la estructura académica y los periodos de tu institución.",eyebrow:"Administración institucional",intro:"Configura tu espacio educativo",items:[["Identidad institucional","Nombre oficial, código, sedes y datos de contacto."],["Estructura académica","Niveles, grados, grupos, jornadas y asignaturas."],["Calendario académico","Año lectivo, periodos, semanas y fechas clave."],["Equipo institucional","Responsables y asignaciones con permisos verificados."]]},
    usuarios:{title:"Usuarios y permisos",sub:"Invita integrantes y administra las membresías de tu institución.",eyebrow:"Administración de acceso",intro:"Cada persona con su rol y alcance",items:[["Invitaciones seguras","El acceso se activa al aceptar el correo verificado."],["Perfiles institucionales","Consulta membresías y roles vigentes."],["Autorización del servidor","Las operaciones se validan en Supabase y RLS."]]},
    estructura:{title:"Estructura académica",sub:"Organiza sedes, niveles, grados, jornadas, grupos y periodos.",eyebrow:"Organización escolar",intro:"La estructura de tu institución",items:[["Sedes","Organiza las sedes de la institución."],["Niveles y grados","Define la oferta educativa."],["Jornadas y grupos","Distribuye la organización escolar."],["Periodos académicos","Prepara el calendario lectivo."]]},
    academico:{title:"Gestión académica",sub:"Currículo, planeación y seguimiento pedagógico en un flujo coherente.",eyebrow:"Dominio académico",intro:"Del currículo a la práctica de aula",items:[["Plan de estudios","Estructura áreas, asignaturas, grados y periodos."],["Plan de Área","Organiza estándares, competencias, DBA y evidencias."],["Planeación pedagógica","Construye planeaciones anuales, por periodo y por clase."],["Seguimiento curricular","Registra avances, pendientes y reprogramaciones."]]},
    planeacion:{title:"Planeación de clases",sub:"Programa sesiones vinculadas a grupos, asignaturas y periodos académicos.",eyebrow:"Trabajo docente",intro:"De la planeación curricular a cada sesión",items:[["Sesiones de clase","Registra objetivos, secuencia didáctica, actividades y evidencias."],["Programación","Asocia cada clase con la asignación docente y el periodo correspondiente."],["Seguimiento","Consulta las clases programadas dentro de los permisos institucionales."]]},
    asistencia:{title:"Asistencia",sub:"Registra y consulta la asistencia por sesión, grupo y asignatura.",eyebrow:"Seguimiento de aula",intro:"Acompañamiento y permanencia escolar",items:[["Registro por clase","Controla presentes, ausentes, llegadas tarde y excusas."],["Historial","Consulta registros vinculados a sesiones y matrículas activas."],["Trazabilidad","Cada registro queda asociado a la cuenta que lo realizó."]]},
    evaluacion:{title:"Evaluación y resultados",sub:"Diseña instrumentos y analiza el aprendizaje con trazabilidad.",eyebrow:"Dominio evaluativo",intro:"Evaluar para orientar el aprendizaje",items:[["Banco de preguntas","Clasifica preguntas por área, grado, tema y competencia."],["Evaluaciones","Prepara actividades, pruebas y rúbricas."],["Calificación y retroalimentación","Registra resultados y observaciones con trazabilidad."],["Planes de mejoramiento","Identifica oportunidades de refuerzo y seguimiento."]]},
    docentes:{title:"Docentes y grupos",sub:"Organiza asignaciones, cursos y procesos de acompañamiento.",eyebrow:"Comunidad docente",intro:"Equipos de trabajo conectados",items:[["Personal docente","Gestiona solicitudes, perfiles y asignaciones autorizadas."],["Cursos y grupos","Organiza grupos, estudiantes y responsables."],["Horarios","Coordina jornadas, espacios y carga académica."],["Acompañamiento","Da seguimiento a procesos y compromisos pedagógicos."]]},
    estudiantes:{title:"Estudiantes",sub:"Consulta y acompaña la trayectoria de aprendizaje de cada estudiante.",eyebrow:"Comunidad estudiantil",intro:"Cada estudiante, una trayectoria",items:[["Matrícula y grupos","Consulta la vinculación institucional autorizada."],["Actividades y tareas","Accede a trabajos, entregas y retroalimentación."],["Asistencia","Consulta el registro personal cuando esté habilitado."],["Progreso académico","Visualiza avances y resultados propios."]]},
    acudientes:{title:"Acudientes y familia",sub:"Administra los vínculos familiares y consulta la información autorizada de los estudiantes.",eyebrow:"Comunidad familiar",intro:"Familia e institución conectadas",items:[["Vínculos autorizados","Relaciona cuentas de acudientes con estudiantes mediante autorización institucional."],["Consulta familiar","Permite a cada acudiente ver únicamente estudiantes vinculados y autorizados."],["Trazabilidad","Registra quién autorizó o retiró cada relación."]]},
    recursos:{title:"Recursos y aula virtual",sub:"Conecta materiales, actividades, entregas y comunicación.",eyebrow:"Enseñanza y aprendizaje",intro:"Recursos disponibles para aprender y enseñar",items:[["Aula virtual","Organiza clases, actividades y espacios de aprendizaje."],["Biblioteca de recursos","Centraliza guías, documentos y materiales autorizados."],["Tareas y entregas","Gestiona instrucciones, fechas y evidencias."],["Comunicaciones","Facilita mensajes y avisos institucionales."]]},
    informes:{title:"Informes institucionales",sub:"Convierte la información autorizada en seguimiento y decisiones.",eyebrow:"Analítica educativa",intro:"Información clara para decidir mejor",items:[["Indicadores académicos","Resume información agregada con contexto."],["Seguimiento pedagógico","Relaciona planeación, ejecución y acompañamiento."],["Informes por periodo","Prepara reportes según permisos institucionales."],["Trazabilidad","Consulta el historial de acciones autorizadas."]]}
  };
  const roleCopy = {
    directivo:"Visión institucional: seguimiento académico, personal, grupos e informes según las atribuciones asignadas.",
    docente:"Espacio pedagógico: cursos asignados, planeación, recursos, asistencia y evaluación de sus grupos.",
    estudiante:"Espacio personal: actividades, materiales, entregas y resultados propios.",
    secretaria:"Gestión administrativa delegada: únicamente los trámites y documentos que la institución autorice."
  };
  const content = document.querySelector(".content");
  const hero = document.querySelector(".hero");
  if (!content || !hero) return;
  let activeRole = "directivo";
  let activeView = "inicio";
  const workspace = document.createElement("section");
  workspace.id = "ania-workspace";
  workspace.setAttribute("aria-live","polite");
  hero.insertAdjacentElement("afterend", workspace);
  const user = document.querySelector(".user");
  if (user) {
    const picker = document.createElement("label");
    picker.style.cssText = "display:flex;align-items:center;gap:7px;margin-right:12px;color:#68798a;font-size:11px";
    picker.innerHTML = '<span>Explorar vista</span><select id="ania-role" aria-label="Explorar vista de rol" style="border:1px solid #e4eaf0;border-radius:8px;padding:7px;background:#fff;color:#182b3d"><option value="directivo">Directivo</option><option value="docente">Docente</option><option value="estudiante">Estudiante</option><option value="secretaria">Secretaría</option></select>';
    user.prepend(picker);
    picker.querySelector("select").addEventListener("change", e => { activeRole=e.target.value; render(); });
  }
  function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
  function render(){
    const v=views[activeView] || views.inicio;
    document.getElementById("crumb").textContent = document.querySelector('[data-view="'+activeView+'"]')?.textContent.trim() || "Resumen general";
    document.getElementById("pageTitle").textContent=v.title;
    document.getElementById("pageSub").textContent=v.sub;
    const items=v.items || [
      ["Gestión académica","Conecta currículo, planeación y seguimiento."],
      ["Comunidad educativa","Organiza el trabajo de directivos, docentes y estudiantes."],
      ["Evaluación y mejora","Usa evidencias para orientar decisiones pedagógicas."]
    ];
    workspace.innerHTML = '<div class="sectionhead" style="margin-top:25px"><h3>'+esc(v.intro)+'</h3><span>'+esc(roleNames[activeRole])+'</span></div>'+
      '<div class="panel" style="padding:20px 22px;margin-bottom:16px;background:linear-gradient(110deg,#fff,#f5fafb)"><div class="eyebrow">'+esc(v.eyebrow)+'</div><p style="margin:7px 0 0;color:#53697b;font-size:13px">'+esc(roleCopy[activeRole])+'</p></div>'+
      '<div class="modules">'+items.map((it,i)=>'<article class="module"><div class="moduleicon">'+["▤","◈","♙","✧"][i%4]+'</div><div><h4>'+esc(it[0])+'</h4><p>'+esc(it[1])+'</p><span class="status">Módulo por implementar</span></div></article>').join("")+'</div>'+
      '<div class="notice" style="margin-top:18px"><strong>Estado de esta vista:</strong> estructura de navegación y alcance funcional. No se cargan datos académicos reales ni se conceden permisos desde esta vista.</div>';
  }
  document.querySelectorAll(".navitem").forEach(btn=>{
    btn.addEventListener("click",()=>{
      document.querySelectorAll(".navitem").forEach(x=>x.classList.toggle("active",x===btn));
      activeView=btn.dataset.view || "inicio";
      render();
      window.dispatchEvent(new CustomEvent("ania:view",{detail:{view:activeView}}));
    });
  });
  // El panel estático de tarjetas se conserva como referencia visual; la navegación usa el workspace dinámico.
  render();
  window.dispatchEvent(new CustomEvent("ania:view",{detail:{view:activeView}}));
})();

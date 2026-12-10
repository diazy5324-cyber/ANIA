/* ANIA · navegación principal por los seis perfiles institucionales. */
(() => {
 const nav=document.getElementById("ania-navigation");
 if(!nav)return;
 const definitions=[
  {key:"platform_admin",title:"Administrador general",icon:"✦",items:[
   ["Resumen de plataforma","inicio"],["Instituciones educativas","instituciones"],["Solicitudes de registro","solicitudes-institucionales"],["Registro territorial de rectoría","registro-rector"],["Configuración global","configuracion"],["Usuarios y permisos","usuarios"],["Directorio institucional","instituciones"],["Informes generales","informes"],["Alertas tempranas","alertas"],["Cierre académico","cierre-academico"]
  ]},
  {key:"rector",title:"Rector",icon:"▣",items:[
   ["Panel de rectoría","inicio"],["Mi institución","instituciones"],["Configuración institucional","configuracion"],["Usuarios y permisos","usuarios"],["Secretaría académica","secretaria"],["Estructura académica","estructura"],["Docentes y grupos","docentes"],["Estudiantes","estudiantes"],["Horarios","horarios"],["Gestión académica","academico"],["Cobertura curricular","cobertura"],["Acompañamiento docente","acompanamiento-docente"],["Informes académicos","informes"],["Alertas tempranas","alertas"],["Calendario","calendario"],["Comunicados","comunicados"],["Documentos y constancias","documentos"],["Carnés estudiantiles","carnes"],["Cierre y transición académica","cierre-academico"],["Laboratorios virtuales","laboratorios"],["Centro de experiencias","espacios-academicos"]
  ]},
  {key:"academic_coordinator",title:"Coordinador",icon:"◈",items:[
   ["Panel de coordinación","inicio"],["Estructura académica","estructura"],["Docentes y asignaciones","docentes"],["Estudiantes y grupos","estudiantes"],["Gestión académica","academico"],["Planeación de clases","planeacion"],["Horarios","horarios"],["Asistencia","asistencia"],["Centro de evaluación","evaluacion"],["Rúbricas y competencias","competencias"],["Banco de preguntas","preguntas"],["Simulacros","simulacros"],["Revisión de hojas","revision-hojas"],["Cobertura curricular","cobertura"],["Acompañamiento docente","acompanamiento-docente"],["Tutorías","tutorias"],["Planes de mejoramiento","mejoramiento"],["Seguimiento estudiantil","seguimiento"],["Laboratorios virtuales","laboratorios"],["Experiencias académicas","espacios-academicos"],["Informes y alertas","informes"],["Calendario","calendario"],["Comunicados","comunicados"]
  ]},
  {key:"teacher",title:"Docente",icon:"▤",items:[
   ["Mi panel docente","inicio"],["Mis grupos y estudiantes","estudiantes"],["Planeación de clases","planeacion"],["Mi horario","horarios"],["Asistencia","asistencia"],["Clases virtuales","clases-virtuales"],["Aula virtual de inglés","aula-ingles"],["Gestión académica y planes de área","academico"],["Guías y talleres","guias"],["Actividades y entregas","actividades"],["Centro de evaluación","evaluacion"],["Rúbricas y competencias","competencias"],["Banco de preguntas","preguntas"],["Simulacros","simulacros"],["Instrumentos imprimibles","instrumentos"],["Revisión de hojas","revision-hojas"],["Tutorías","tutorias"],["Planes de mejoramiento","mejoramiento"],["Observador y seguimiento","seguimiento"],["Recursos de aprendizaje","recursos"],["Laboratorios virtuales","laboratorios"],["Centro de experiencias","espacios-academicos"],["Cobertura curricular","cobertura"],["Comunicados","comunicados"],["Mensajería","mensajeria"],["Calendario","calendario"]
  ]},
  {key:"administrative_staff",title:"Secretaria",icon:"▧",items:[
   ["Panel de secretaría","inicio"],["Secretaría académica","secretaria"],["Registro de estudiantes","estudiantes"],["Docentes y grupos","docentes"],["Vinculación de cuentas","vinculos"],["Usuarios y permisos","usuarios"],["Documentos y constancias","documentos"],["Carnés estudiantiles","carnes"],["Boletines","boletines"],["Reconocimientos","reconocimientos"],["Cierre y transición académica","cierre-academico"],["Calendario","calendario"],["Comunicados","comunicados"],["Novedades","novedades"],["Mensajería","mensajeria"]
  ]},
  {key:"student",title:"Estudiante",icon:"⌂",items:[
   ["Mi espacio","mi-espacio"],["Mi plan de estudio","plan-estudio"],["Mis boletines","boletines"],["Mi progreso académico","progreso"],["Mi portafolio académico","portafolio"],["Actividades y entregas","actividades"],["Guías y talleres","guias"],["Recursos de aprendizaje","recursos"],["Laboratorios virtuales","laboratorios"],["Centro de experiencias 3D","espacios-academicos"],["Aula virtual de inglés","aula-ingles"],["Clases virtuales","clases-virtuales"],["Mi horario","horarios"],["Calendario académico","calendario"],["Comunicados y novedades","novedades"],["Mensajería privada","mensajeria"],["Documentos académicos","documentos"],["Tutorías","tutorias"]
  ]}
 ];
 const originals=[...nav.querySelectorAll(".navitem[data-view]")];
 const byView=new Map(originals.map(b=>[b.dataset.view,b]));
 const legacy=document.createElement("div");legacy.hidden=true;legacy.setAttribute("aria-hidden","true");legacy.id="ania-legacy-navigation";
 originals.forEach(b=>legacy.appendChild(b));
 nav.replaceChildren();
 const groups=[];
 definitions.forEach(def=>{
  const section=document.createElement("section");section.className="role-nav-group";section.dataset.role=def.key;
  const head=document.createElement("button");head.type="button";head.className="role-nav-heading";head.setAttribute("aria-expanded","false");
  head.innerHTML='<span class="role-nav-icon">'+def.icon+'</span><span>'+def.title+'</span><span class="role-nav-chevron">⌄</span>';
  const list=document.createElement("div");list.className="role-nav-links";list.hidden=true;
  const seen=new Set();
  def.items.forEach(([label,view])=>{
   if(seen.has(view))return;seen.add(view);
   const source=byView.get(view);if(!source)return;
   const link=document.createElement("button");link.type="button";link.className="navitem role-nav-link";link.dataset.view=view;
   link.innerHTML='<span class="navicon">'+(source.querySelector(".navicon")?.textContent||"•")+'</span><span>'+label+'</span>';
   link.addEventListener("click",()=>{const original=byView.get(view);if(original)original.click();nav.querySelectorAll(".role-nav-link").forEach(x=>x.classList.toggle("active",x===link));});
   list.appendChild(link);
  });
  head.addEventListener("click",()=>{
   const opening=list.hidden;
   groups.forEach(g=>{g.list.hidden=true;g.head.setAttribute("aria-expanded","false");g.section.classList.remove("expanded");});
   if(opening){list.hidden=false;head.setAttribute("aria-expanded","true");section.classList.add("expanded");}
  });
  section.append(head,list);nav.appendChild(section);groups.push({section,head,list,key:def.key});
 });
 nav.appendChild(legacy);
 function apply(){
  const ctx=window.ANIA_AUTH_CONTEXT||{},roles=Array.isArray(ctx.roles)?ctx.roles:[];
  const authenticated=Boolean(ctx.user)&&ctx.ready!==false&&!ctx.error;
  let visible=authenticated?definitions.filter(d=>roles.includes(d.key)||(d.key==="rector"&&roles.includes("institution_admin"))):definitions;
  if(authenticated&&roles.includes("platform_admin"))visible=definitions.filter(d=>d.key==="platform_admin");
  groups.forEach(g=>{
   const allowed=visible.some(d=>d.key===g.key);
   g.section.hidden=false;
   g.head.disabled=authenticated&&!allowed;
   g.head.title=authenticated&&!allowed?"Este espacio corresponde a otro rol institucional.":"";
   g.head.classList.toggle("role-nav-locked",authenticated&&!allowed);
   if(authenticated&&!allowed){g.list.hidden=true;g.head.setAttribute("aria-expanded","false");g.section.classList.remove("expanded");}
  });
  const active=nav.querySelector('.role-nav-link[data-view="'+(document.getElementById("ania-workspace")?.dataset.activeView||"inicio")+'"]');
  if(active)active.classList.add("active");
 }
 window.addEventListener("ania:authorization",apply);
 window.addEventListener("ania:core:institution-context",apply);
 apply();
})();

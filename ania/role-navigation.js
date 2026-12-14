/* ANIA · menú organizado por rol y áreas funcionales. */
(() => {
 const nav=document.getElementById("ania-navigation");
 if(!nav)return;
 const definitions=[
  {key:"platform_admin",title:"Administrador general",icon:"✦",sections:[
   ["Gobierno de la plataforma",[["Resumen general","inicio"],["Instituciones educativas","instituciones"],["Solicitudes de registro","solicitudes-institucionales"],["Registro territorial de rectoría","registro-rector"]]],
   ["Seguridad y configuración",[["Configuración global","configuracion"],["Usuarios y permisos","usuarios"]]],
   ["Supervisión académica",[["Solicitudes docentes","solicitudes-docentes"],["Informes generales","informes"],["Alertas tempranas","alertas"],["Cierre académico","cierre-academico"]]]
  ]},
  {key:"rector",title:"Rector",icon:"▣",sections:[
   ["Dirección institucional",[["Panel de rectoría","inicio"],["Mi institución","instituciones"],["Configuración institucional","configuracion"],["Usuarios y permisos","usuarios"]]],
   ["Gestión académica",[["Estructura académica","estructura"],["Solicitudes docentes","solicitudes-docentes"],["Docentes y asignaciones","docentes"],["Estudiantes y grupos","estudiantes"],["Horarios institucionales","horarios"],["Calendario académico","calendario"]]],
   ["Calidad y seguimiento",[["Gestión académica y planes de área","academico"],["Cobertura curricular","cobertura"],["Acompañamiento docente","acompanamiento-docente"],["Informes académicos","informes"],["Alertas tempranas","alertas"],["Cierre y transición académica","cierre-academico"]]],
   ["Servicios académicos",[["Secretaría académica","secretaria"],["Documentos y constancias","documentos"],["Carnés estudiantiles","carnes"],["Comunicados institucionales","comunicados"],["Laboratorios y experiencias","laboratorios"],["Salas académicas especializadas","espacios-academicos"]]]
  ]},
  {key:"academic_coordinator",title:"Coordinador académico",icon:"◈",sections:[
   ["Organización académica",[["Panel de coordinación","inicio"],["Estructura académica","estructura"],["Docentes y asignaciones","docentes"],["Estudiantes y grupos","estudiantes"],["Horarios","horarios"],["Calendario académico","calendario"]]],
   ["Planeación y currículo",[["Gestión académica y planes de área","academico"],["Planeación de clases","planeacion"],["Cobertura curricular","cobertura"],["Acompañamiento docente","acompanamiento-docente"]]],
   ["Evaluación y resultados",[["Asistencia","asistencia"],["Centro integral de evaluación","evaluacion"],["Rúbricas y competencias","competencias"],["Banco de preguntas","preguntas"],["Simulacros","simulacros"],["Instrumentos imprimibles","instrumentos"],["Revisión de hojas","revision-hojas"],["Informes académicos","informes"],["Alertas tempranas","alertas"]]],
   ["Acompañamiento y experiencias",[["Tutorías","tutorias"],["Planes de mejoramiento","mejoramiento"],["Seguimiento estudiantil","seguimiento"],["Laboratorios virtuales","laboratorios"],["Salas académicas especializadas","espacios-academicos"],["Comunicados","comunicados"]]]
  ]},
  {key:"teacher",title:"Docente",icon:"▤",sections:[
   ["Mi actividad docente",[["Mi panel docente","inicio"],["Mis grupos y estudiantes","estudiantes"],["Mi horario","horarios"],["Calendario académico","calendario"],["Clases virtuales","clases-virtuales"],["Aula virtual de inglés","aula-ingles"]]],
   ["Enseñanza y planeación",[["Planeación de clases","planeacion"],["Planes de área y gestión académica","academico"],["Guías y talleres","guias"],["Recursos de aprendizaje","recursos"],["Actividades y entregas","actividades"]]],
   ["Evaluación y calificación",[["Asistencia","asistencia"],["Centro integral de evaluación","evaluacion"],["Rúbricas y competencias","competencias"],["Calificación individual mediante rúbricas","competencias"],["Banco de preguntas","preguntas"],["Simulacros","simulacros"],["Instrumentos imprimibles","instrumentos"],["Revisión de hojas de respuesta","revision-hojas"]]],
   ["Seguimiento del aprendizaje",[["Cobertura curricular","cobertura"],["Tutorías académicas","tutorias"],["Planes de mejoramiento","mejoramiento"],["Observador y seguimiento","seguimiento"],["Informes académicos","informes"]]],
   ["Laboratorios y comunicación",[["Laboratorios virtuales","laboratorios"],["Salas y experiencias académicas 3D","espacios-academicos"],["Mensajería académica","mensajeria"],["Comunicados","comunicados"]]]
  ]},
  {key:"administrative_staff",title:"Secretaría",icon:"▧",sections:[
   ["Registro y matrícula",[["Panel de secretaría","inicio"],["Secretaría académica","secretaria"],["Registro de estudiantes","estudiantes"],["Solicitudes docentes","solicitudes-docentes"],["Docentes y grupos","docentes"],["Vinculación de cuentas estudiantiles","vinculos"]]],
   ["Trámites académicos",[["Documentos y constancias","documentos"],["Carnés estudiantiles","carnes"],["Boletines","boletines"],["Reconocimientos","reconocimientos"],["Cierre y transición académica","cierre-academico"]]],
   ["Comunicación institucional",[["Calendario académico","calendario"],["Comunicados","comunicados"],["Centro de novedades","novedades"],["Mensajería","mensajeria"]]]
  ]},
  {key:"student",title:"Estudiante",icon:"⌂",sections:[
   ["Mi vida académica",[["Mi espacio","mi-espacio"],["Mi plan de estudio","plan-estudio"],["Mi horario","horarios"],["Calendario académico","calendario"]]],
   ["Aprendizaje y actividades",[["Actividades y entregas","actividades"],["Guías y talleres","guias"],["Recursos de aprendizaje","recursos"],["Aula virtual de inglés","aula-ingles"],["Clases virtuales","clases-virtuales"]]],
   ["Explorar y practicar",[["Laboratorios virtuales","laboratorios"],["Experiencias académicas 3D","espacios-academicos"],["Tutorías académicas","tutorias"]]],
   ["Mis resultados y comunicaciones",[["Mis boletines","boletines"],["Mi progreso académico","progreso"],["Mi portafolio académico","portafolio"],["Documentos académicos","documentos"],["Comunicados y novedades","novedades"],["Mensajería privada","mensajeria"]]]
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
  def.sections.forEach(([sectionTitle,items])=>{
   const category=document.createElement("div");category.className="role-nav-category";
   const caption=document.createElement("div");caption.className="role-nav-category-title";caption.textContent=sectionTitle;category.appendChild(caption);
   items.forEach(([label,view])=>{
    if(seen.has(view))return;seen.add(view);
    const source=byView.get(view);if(!source)return;
    const link=document.createElement("button");link.type="button";link.className="navitem role-nav-link";link.dataset.view=view;
    link.innerHTML='<span class="navicon">'+(source.querySelector(".navicon")?.textContent||"•")+'</span><span>'+label+'</span>';
    link.addEventListener("click",()=>{const original=byView.get(view);if(original)original.click();nav.querySelectorAll(".role-nav-link").forEach(x=>x.classList.toggle("active",x===link));});
    category.appendChild(link);
   });
   if(category.querySelector(".role-nav-link"))list.appendChild(category);
  });
  head.addEventListener("click",()=>{
   const opening=list.hidden;
   groups.forEach(g=>{g.list.hidden=true;g.head.setAttribute("aria-expanded","false");g.section.classList.remove("expanded");});
   if(opening){list.hidden=false;head.setAttribute("aria-expanded","true");section.classList.add("expanded");}
  });
  section.append(head,list);nav.appendChild(section);groups.push({section,head,list,key:def.key});
 });
 nav.appendChild(legacy);
 let auth={user:null,roles:[],ready:false,error:null};
 function apply(){
  const ctx=window.ANIA_AUTH_CONTEXT||{};
  const roles=[...new Set([...(Array.isArray(ctx.roles)?ctx.roles:auth.roles||[]),...(Array.isArray(ctx.globalRoles)?ctx.globalRoles:[])])];
  const user=ctx.user||auth.user;
  const authenticated=Boolean(user)&&(ctx.ready===true||auth.ready===true)&&!ctx.error&&!auth.error;
  const normalized=new Set(roles.map(role=>role==="institution_admin"?"rector":role));
  let visible=authenticated?definitions.filter(d=>normalized.has(d.key)):definitions;
  // El administrador general tiene un espacio global independiente.
  if(authenticated&&normalized.has("platform_admin"))visible=definitions.filter(d=>d.key==="platform_admin");
  let firstAllowed=null;
  groups.forEach(g=>{
   const allowed=visible.some(d=>d.key===g.key);
   // El panel siempre muestra exactamente los seis roles.
   g.section.hidden=false;
   g.head.disabled=authenticated&&!allowed;
   g.head.title=authenticated&&!allowed?"Este rol no está asignado a tu cuenta.":"";
   g.head.classList.toggle("role-nav-locked",authenticated&&!allowed);
   g.section.classList.toggle("role-nav-unavailable",authenticated&&!allowed);
   if(authenticated&&!allowed){
    g.list.hidden=true;
    g.head.setAttribute("aria-expanded","false");
    g.section.classList.remove("expanded");
   }
   if(authenticated&&allowed&&!firstAllowed)firstAllowed=g;
  });
  // Al iniciar sesión abre el primer rol autorizado, pero respeta la selección manual.
  if(authenticated&&firstAllowed&&!groups.some(g=>!g.list.hidden&&visible.some(d=>d.key===g.key))){
   firstAllowed.list.hidden=false;
   firstAllowed.head.setAttribute("aria-expanded","true");
   firstAllowed.section.classList.add("expanded");
  }
  const activeView=document.getElementById("ania-workspace")?.dataset.activeView||"inicio";
  nav.querySelectorAll(".role-nav-link").forEach(link=>link.classList.toggle("active",link.dataset.view===activeView));
 }
 window.addEventListener("ania:authorization",event=>{auth=event.detail||auth;apply();});
 window.addEventListener("ania:core:institution-context",event=>{const ctx=event.detail||{};auth={...auth,roles:ctx.activeRoles||[],ready:Boolean(ctx.ready),error:null};apply();});

 window.addEventListener("ania:role-selected",event=>{
  const role=event.detail?.role;
  const target=groups.find(g=>g.key===role);
  if(!target)return;
  groups.forEach(g=>{g.list.hidden=true;g.head.setAttribute("aria-expanded","false");g.section.classList.remove("expanded");});
  target.list.hidden=false;target.head.setAttribute("aria-expanded","true");target.section.classList.add("expanded");
  const first=target.list.querySelector(".role-nav-link");
  first?.click();
 });
 apply();
})();
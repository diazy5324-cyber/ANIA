/* ANIA · revisión y autorización de solicitudes docentes. */
(() => {
 const host=document.getElementById("ania-workspace");
 if(!host)return;
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;',"'":"&#39;"}[c]));
 const roleName=role=>({teacher:"Docente",academic_coordinator:"Coordinador académico",administrative_staff:"Secretaría",student:"Estudiante",rector:"Rector"}[role]||role||"Perfil sin especificar");
 const statusName=status=>({pending:"Pendiente",approved:"Aprobada",rejected:"No aprobada"}[status]||status||"Sin estado");
 const dateLabel=value=>value?new Intl.DateTimeFormat("es-CO",{dateStyle:"medium",timeStyle:"short"}).format(new Date(value)):"No registrada";
 const quoteFilter=value=>'"'+String(value??"").replace(/\\/g,"\\\\").replace(/"/g,'\\"')+'"';
 let visible=false,busy=false,filter="pending",lastRows=[];
 function ensurePanel(){
  let panel=document.getElementById("ania-teacher-requests-panel");
  if(!panel){panel=document.createElement("section");panel.id="ania-teacher-requests-panel";panel.className="panel";panel.style.cssText="padding:20px;margin-top:22px";host.append(panel);}
  return panel;
 }
 function renderShell(panel){
  panel.innerHTML='<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap"><div><h3 style="margin:0 0 6px">Solicitudes de vinculación docente</h3><p style="margin:0;color:#53697b;font-size:13px;max-width:720px">Aquí revisas los datos que envió cada docente. Al autorizar, ANIA activa su vinculación con la institución y habilita el rol docente correspondiente.</p></div><button type="button" id="ania-teacher-refresh" style="padding:9px 13px;border:1px solid #d8e3e9;border-radius:9px;background:#fff;color:#25445c;font-weight:700">Actualizar solicitudes</button></div><div id="ania-teacher-summary" style="display:flex;gap:9px;flex-wrap:wrap;margin:16px 0 12px"></div><div id="ania-teacher-tabs" style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:13px"><button type="button" data-filter="pending">Pendientes</button><button type="button" data-filter="approved">Aprobadas</button><button type="button" data-filter="all">Todas</button></div><p id="ania-teacher-requests-message" role="status" style="font-size:12px;color:#53697b;margin:8px 0 12px">Consultando solicitudes…</p><div id="ania-teacher-requests-list" style="display:grid;gap:10px"></div>';
  panel.querySelector("#ania-teacher-refresh").addEventListener("click",load);
  panel.querySelectorAll("[data-filter]").forEach(button=>button.addEventListener("click",()=>{filter=button.dataset.filter;renderRows(panel);}));
 }
 function message(panel,text,bad=false){const node=panel.querySelector("#ania-teacher-requests-message");if(node){node.textContent=text;node.style.color=bad?"#a33b35":"#53697b";}}
 function renderRows(panel){
  const list=panel.querySelector("#ania-teacher-requests-list"),summary=panel.querySelector("#ania-teacher-summary");
  const pending=lastRows.filter(r=>r.status==="pending").length,approved=lastRows.filter(r=>r.status==="approved").length;
  summary.innerHTML=[["Pendientes",pending],["Aprobadas",approved],["Total consultadas",lastRows.length]].map(([label,count])=>'<div style="padding:9px 13px;border:1px solid #e1e9ef;border-radius:10px;background:#fbfdff"><strong style="font-size:18px;color:#173b55">'+count+'</strong><div style="font-size:11px;color:#667b8d">'+label+'</div></div>').join("");
  panel.querySelectorAll("[data-filter]").forEach(button=>{const active=button.dataset.filter===filter;button.style.cssText="padding:8px 12px;border:1px solid "+(active?"#176b70":"#dce5eb")+";border-radius:9px;background:"+(active?"#e8f4f3":"#fff")+";color:"+(active?"#14585d":"#526879")+";font-weight:700;cursor:pointer";});
  const rows=lastRows.filter(r=>filter==="all"?(r.status==="pending"||r.status==="approved"):r.status===filter);
  if(!rows.length){list.innerHTML='<div style="padding:18px;border:1px dashed #cbd9e2;border-radius:11px;background:#fbfdff"><strong style="color:#25445c">'+(filter==="pending"?"No hay solicitudes pendientes.":filter==="approved"?"Todavía no hay solicitudes aprobadas en esta consulta.":"No hay solicitudes para mostrar.")+'</strong><p style="margin:6px 0 0;color:#687b8b;font-size:12px">'+(filter==="pending"?"Cuando un docente termine su registro y seleccione esta institución, su solicitud aparecerá aquí para que puedas revisar sus datos y autorizarlo.":"Prueba la pestaña «Todas» o pulsa «Actualizar solicitudes» para consultar nuevamente.")+'</p></div>';return;}
  list.innerHTML=rows.map(r=>{
   const d=r.teacher_details||{},grades=Array.isArray(d.grades)?d.grades:[],groups=Array.isArray(d.groups)?d.groups:[],classrooms=Array.isArray(d.classrooms)?d.classrooms:[],subjects=Array.isArray(d.subjects)?d.subjects:[];
   const subjectText=subjects.map(s=>typeof s==="string"?s:[s.area,s.name].filter(Boolean).join(" · ")).filter(Boolean).join(", ");
   const institution=r.institution_name||"Institución por verificar";
   const canApprove=r.status==="pending"&&r.requested_role==="teacher";
   return '<article style="padding:15px;border:1px solid #e1e9ef;border-radius:12px;background:#fff"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><div><strong style="color:#173b55">'+esc(r.applicant_name||"Nombre no registrado")+'</strong><div style="font-size:12px;color:#68798a;margin-top:4px">'+esc(r.applicant_email||"Sin correo")+' · '+esc(r.applicant_phone||"Sin teléfono")+'</div></div><span style="align-self:flex-start;padding:5px 9px;border-radius:20px;background:'+(r.status==="approved"?"#e8f4ed":"#fff4df")+';color:'+(r.status==="approved"?"#23613c":"#8a5a13")+';font-size:11px;font-weight:700">'+esc(statusName(r.status))+'</span></div><div style="margin-top:11px;padding:10px 12px;border-radius:9px;background:#f7fafc;font-size:12px;color:#53697b;line-height:1.7"><div><strong>Institución:</strong> '+esc(institution)+'</div><div><strong>Municipio:</strong> '+esc([r.municipality_name,r.department_name].filter(Boolean).join(" · ")||"No indicado")+'</div><div><strong>Perfil solicitado:</strong> '+esc(roleName(r.requested_role))+'</div><div><strong>Grados:</strong> '+esc(grades.join(", ")||"No indicados")+'</div><div><strong>Grupos:</strong> '+esc(groups.join(", ")||"Por asignar")+'</div><div><strong>Salones:</strong> '+esc(classrooms.join(", ")||"No indicados")+'</div><div><strong>Áreas y asignaturas:</strong> '+esc(subjectText||"No indicadas")+'</div><div><strong>Fecha de solicitud:</strong> '+esc(dateLabel(r.created_at))+'</div>'+(r.reviewed_at?'<div><strong>Fecha de revisión:</strong> '+esc(dateLabel(r.reviewed_at))+'</div>':"")+'</div>'+(canApprove?'<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:12px"><button type="button" data-approve-teacher="'+esc(r.id)+'" style="padding:10px 15px;border:0;border-radius:9px;background:#17643b;color:#fff;font-weight:700;cursor:pointer">Autorizar docente</button><span style="font-size:11px;color:#68798a">Al autorizar, se activa su vinculación y su acceso como docente.</span></div>':"")+'</article>';
  }).join("");
  list.querySelectorAll("[data-approve-teacher]").forEach(button=>button.addEventListener("click",async()=>{
   if(busy)return;
   const record=lastRows.find(r=>r.id===button.dataset.approveTeacher);
   if(!record)return;
   if(!confirm("¿Autorizar a "+(record.applicant_name||"este docente")+"? ANIA activará su vinculación con "+(record.institution_name||"la institución solicitada")+". Esta acción concede el rol docente."))return;
   busy=true;button.disabled=true;button.textContent="Autorizando…";
   try{
    const {error}=await window.ANIA_SUPABASE.rpc("approve_ania_role_request",{p_request_id:record.id});
    if(error)throw error;
    message(panel,"Docente autorizado correctamente. Su vinculación institucional quedó activa.");
    await load();
    window.dispatchEvent(new CustomEvent("ania:authorization"));
   }catch(error){message(panel,error.message||"No fue posible autorizar al docente.",true);button.disabled=false;button.textContent="Autorizar docente";}
   finally{busy=false;}
  }));
 }
 async function load(){
  if(!visible||busy)return;
  const panel=ensurePanel();
  if(!panel.querySelector("#ania-teacher-requests-message"))renderShell(panel);
  message(panel,"Conectando con ANIA para consultar las solicitudes…");
  const db=window.ANIA_SUPABASE;
  const ctx=window.ANIA_AUTH_CONTEXT;
  let snap=null;
  try{snap=window.ANIA_CORE?.context?.getSnapshot?.()||null;}catch(_error){}
  if(!db){message(panel,"No se ha establecido la conexión con la base de datos. Espera unos segundos y pulsa «Actualizar solicitudes».",true);return;}
  if(!ctx?.user){message(panel,"No se encontró una sesión activa. Inicia sesión nuevamente para consultar las solicitudes docentes.",true);return;}
  if(ctx.ready!==true){message(panel,"Estamos verificando tu cuenta y tus permisos. Esta pantalla se actualizará cuando termine la validación.");return;}
  if(ctx.error){message(panel,"No fue posible validar tus permisos: "+ctx.error,true);return;}
  busy=true;
  try{
   const isPlatformAdmin=Boolean(snap?.isPlatformAdmin||(ctx.globalRoles||[]).includes("platform_admin")||(ctx.roles||[]).includes("platform_admin"));
   const institutionId=snap?.activeInstitutionId;
   const institution=(snap?.institutions||[]).find(i=>i.id===institutionId);
   if(!isPlatformAdmin&&!institutionId){message(panel,"Selecciona una institución activa para consultar las solicitudes docentes.",true);return;}
   if(!isPlatformAdmin){
    message(panel,"Verificando que tengas permiso para gestionar docentes…");
    const check=await db.rpc("ania_can_manage_teacher_requests",{p_institution_id:institutionId});
    if(check.error){message(panel,"No se pudo validar tu permiso para gestionar docentes: "+check.error.message,true);return;}
    if(check.data!==true){message(panel,"Tu cuenta puede consultar este apartado, pero no tiene el permiso «Gestionar docentes». El rector debe concedértelo desde Usuarios y permisos.",true);return;}
   }
   message(panel,"Consultando las solicitudes registradas…");
   let query=db.from("ania_role_requests").select("id,user_id,requested_role,applicant_name,applicant_phone,applicant_email,institution_name,institution_code,institution_id,status,reviewed_at,created_at,department_name,municipality_name,teacher_details").eq("requested_role","teacher").in("status",["pending","approved"]).order("created_at",{ascending:false}).limit(200);
   if(!isPlatformAdmin){
    const clauses=["institution_id.eq."+institutionId];
    if(institution?.institution_code)clauses.push("institution_code.eq."+quoteFilter(institution.institution_code));
    if(institution?.display_name)clauses.push("institution_name.eq."+quoteFilter(institution.display_name));
    query=query.or(clauses.join(","));
   }
   const result=await query;
   if(result.error){message(panel,"No fue posible cargar las solicitudes: "+result.error.message,true);return;}
   lastRows=result.data||[];
   const scope=isPlatformAdmin?"Vista general de todas las instituciones.":"Institución activa: "+(institution?.display_name||snap?.activeInstitutionName||"seleccionada")+".";
   message(panel,scope+" Se encontraron "+lastRows.length+" solicitudes docentes.");
   renderRows(panel);
  }catch(error){
   message(panel,"Ocurrió un error al abrir las solicitudes docentes: "+(error?.message||"Error inesperado. Pulsa «Actualizar solicitudes» para intentar nuevamente."),true);
  }finally{busy=false;}
 }
 window.addEventListener("ania:view",e=>{visible=e.detail?.view==="solicitudes-docentes";if(visible)load();});
 window.addEventListener("ania:authorization",()=>{if(visible)load();});
 window.addEventListener("ania:core:institution-context",()=>{if(visible)load();});
 /* Respaldo de navegación: observa la vista activa aunque el evento de navegación se pierda. */
 const workspace=document.getElementById("ania-workspace");
 const syncActiveView=()=>{
  const active=workspace?.dataset?.activeView==="solicitudes-docentes";
  visible=Boolean(active);
  if(visible){
   const panel=ensurePanel();
   if(!panel.querySelector("#ania-teacher-requests-message"))renderShell(panel);
   load();
  }
 };
 if(workspace&&"MutationObserver" in window){
  new MutationObserver(syncActiveView).observe(workspace,{attributes:true,attributeFilter:["data-active-view"]});
 }
 syncActiveView();
})();

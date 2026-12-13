/* ANIA · bandeja de validación de solicitudes institucionales para el Administrador general. */
(() => {
 const host=document.getElementById("ania-workspace");if(!host)return;
 const state={institutions:[],roles:[],busy:false,loading:false};
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const isAdmin=()=>Boolean(window.ANIA_AUTH_CONTEXT?.ready&&window.ANIA_AUTH_CONTEXT?.user&&(window.ANIA_AUTH_CONTEXT?.globalRoles||[]).includes("platform_admin"));
 const roleNames={institution_admin:"Rector",academic_coordinator:"Coordinador académico",administrative_staff:"Secretaría",teacher:"Docente",student:"Estudiante"};
 const statusNames={pending:"Pendiente",approved:"Aprobada",rejected:"Rechazada",cancelled:"Cancelada"};
 function statusPill(status){const color=status==="approved"?"#17643b":status==="rejected"?"#a33b35":"#8a6513";const bg=status==="approved"?"#e8f6ef":status==="rejected"?"#fff0ed":"#fff6df";return '<span style="font-size:11px;font-weight:700;padding:5px 9px;border-radius:20px;background:'+bg+';color:'+color+'">'+esc(statusNames[status]||status)+'</span>';}
 function teacherSummary(details){
  const d=details||{};const subjects=(d.subjects||[]).map(s=>typeof s==="string"?s:[s.area,s.name].filter(Boolean).join(" · "));
  return '<div style="margin-top:9px;font-size:12px;color:#53697b;line-height:1.7"><strong>Grados:</strong> '+esc((d.grades||[]).join(", ")||"No indicados")+'<br><strong>Grupos:</strong> '+esc((d.groups||[]).join(", ")||"No indicados")+'<br><strong>Salones:</strong> '+esc((d.classrooms||[]).join(", ")||"No indicados")+'<br><strong>Áreas y asignaturas:</strong> '+esc(subjects.join(", ")||"No indicadas")+'</div>';
 }
 function cardInstitution(r){
  return '<article style="border:1px solid #e1e9ef;border-radius:12px;padding:14px;background:#fff"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><strong>'+esc(r.institution_name)+'</strong>'+statusPill(r.status)+'</div><p style="margin:7px 0;color:#53697b;font-size:12px">'+esc(r.applicant_name)+' · '+esc(r.applicant_email)+' · '+esc(r.applicant_phone||"Sin teléfono")+'</p><p style="margin:0;color:#68798a;font-size:12px">'+esc(r.department_name)+' · '+esc(r.municipality_name)+(r.institution_code?" · Código: "+esc(r.institution_code):"")+'</p>'+(r.status==="pending"?'<button type="button" data-approve-institution="'+esc(r.id)+'" style="margin-top:12px;border:0;border-radius:9px;background:#17643b;color:white;padding:9px 13px;font-weight:700">Aprobar registro y activar rectoría</button><button type="button" data-reject-institution="'+esc(r.id)+'"" style="margin:12px 0 0 7px;border:1px solid #e2c6c4;border-radius:9px;background:#fff;color:#a33b35;padding:9px 13px;font-weight:700">Rechazar</button>':'<small style="display:block;margin-top:8px;color:#68798a">Revisada: '+esc(r.reviewed_at?new Date(r.reviewed_at).toLocaleString("es-CO"):"—")+'</small>')+'</article>';
 }
 function cardRole(r){
  const name=roleNames[r.requested_role]||r.requested_role;
  return '<article style="border:1px solid #e1e9ef;border-radius:12px;padding:14px;background:#fff"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><strong>'+esc(name)+' · '+esc(r.applicant_name)+'</strong>'+statusPill(r.status)+'</div><p style="margin:7px 0;color:#53697b;font-size:12px">'+esc(r.applicant_email)+' · '+esc(r.applicant_phone||"Sin teléfono")+'</p><p style="margin:0;color:#68798a;font-size:12px">'+esc(r.institution_name)+(r.institution_code?" · Código: "+esc(r.institution_code):"")+(r.department_name?" · "+esc(r.department_name):"")+(r.municipality_name?" · "+esc(r.municipality_name):"")+'</p>'+(r.requested_role==="teacher"?teacherSummary(r.teacher_details):"")+(r.status==="pending"?'<button type="button" data-approve-role="'+esc(r.id)+'" style="margin-top:12px;border:0;border-radius:9px;background:#17643b;color:white;padding:9px 13px;font-weight:700">Aprobar vinculación</button><button type="button" data-reject-role="'+esc(r.id)+'"" style="margin:12px 0 0 7px;border:1px solid #e2c6c4;border-radius:9px;background:#fff;color:#a33b35;padding:9px 13px;font-weight:700">Rechazar</button>':'<small style="display:block;margin-top:8px;color:#68798a">Revisada: '+esc(r.reviewed_at?new Date(r.reviewed_at).toLocaleString("es-CO"):"—")+'</small>')+'</article>';
 }
 function render(){
  const pendingI=state.institutions.filter(x=>x.status==="pending"),historyI=state.institutions.filter(x=>x.status!=="pending");
  const pendingR=state.roles.filter(x=>x.status==="pending"),historyR=state.roles.filter(x=>x.status!=="pending");
  host.innerHTML='<div class="sectionhead" style="margin-top:25px"><h3>Validación de solicitudes institucionales</h3><span>Administrador general · Control institucional</span></div>'+
   '<section class="panel" style="padding:18px"><div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap"><div><strong style="font-size:15px;color:#173b56">Centro de revisión</strong><p style="margin:5px 0 0;color:#68798a;font-size:12px">Consulta y valida solicitudes de rectoría y vinculaciones institucionales. Las aprobaciones se ejecutan mediante funciones seguras de Supabase.</p></div><button id="ania-requests-refresh" type="button" style="border:1px solid #dce5ec;border-radius:9px;background:#fff;padding:9px 13px;color:#245b88;font-weight:700">Actualizar</button></div>'+
   '<div class="dashboard-stats" style="margin:16px 0"><article class="stat"><div class="stathead">Rectorías pendientes</div><strong>'+pendingI.length+'</strong></article><article class="stat"><div class="stathead">Vinculaciones pendientes</div><strong>'+pendingR.length+'</strong></article><article class="stat"><div class="stathead">Solicitudes revisadas</div><strong>'+(historyI.length+historyR.length)+'</strong></article></div>'+
   '<div class="sectionhead"><h3>Solicitudes de rectoría e instituciones</h3><span>'+pendingI.length+' pendientes</span></div><div style="display:grid;gap:9px">'+(pendingI.length?pendingI.map(cardInstitution).join(""):'<p class="notice">No hay solicitudes de rectoría pendientes.</p>')+'</div>'+
   (historyI.length?'<details style="margin-top:14px"><summary style="cursor:pointer;color:#245b88;font-weight:700;font-size:12px">Historial de solicitudes institucionales ('+historyI.length+')</summary><div style="display:grid;gap:9px;margin-top:10px">'+historyI.map(cardInstitution).join("")+'</div></details>':'')+
   '<div class="sectionhead" style="margin-top:24px"><h3>Solicitudes de vinculación por rol</h3><span>'+pendingR.length+' pendientes</span></div><div style="display:grid;gap:9px">'+(pendingR.length?pendingR.map(cardRole).join(""):'<p class="notice">No hay solicitudes de vinculación pendientes.</p>')+'</div>'+
   (historyR.length?'<details style="margin-top:14px"><summary style="cursor:pointer;color:#245b88;font-weight:700;font-size:12px">Historial de vinculaciones ('+historyR.length+')</summary><div style="display:grid;gap:9px;margin-top:10px">'+historyR.map(cardRole).join("")+'</div></details>':'')+
   '<p class="notice" style="margin-top:16px">La aprobación de una solicitud de rectoría registra o activa la institución y vincula al rector. La aprobación de una solicitud por rol requiere que la institución esté activa. Esta bandeja no modifica los datos enviados por el solicitante.</p></section>';
  host.querySelector("#ania-requests-refresh")?.addEventListener("click",load);
  host.querySelectorAll("[data-approve-institution]").forEach(b=>b.addEventListener("click",()=>approve(b,"approve_ania_institution_request",b.dataset.approveInstitution,"Aprobar el registro de esta institución y activar la cuenta de rectoría?")));
  host.querySelectorAll("[data-approve-role]").forEach(b=>b.addEventListener("click",()=>approve(b,"approve_ania_role_request",b.dataset.approveRole,"Aprobar esta vinculación y activar el rol solicitado?")));
  host.querySelectorAll("[data-reject-institution]").forEach(b=>b.addEventListener("click",()=>reject(b,"reject_ania_institution_request",b.dataset.rejectInstitution,"Rechazar esta solicitud institucional?")));
  host.querySelectorAll("[data-reject-role]").forEach(b=>b.addEventListener("click",()=>reject(b,"reject_ania_role_request",b.dataset.rejectRole,"Rechazar esta solicitud de vinculación?")));
 }
 async function load(){
  if(state.loading)return;state.loading=true;
  if(!isAdmin()){host.innerHTML='<div class="notice">Este espacio está reservado al Administrador general de ANIA.</div>';state.loading=false;return;}
  host.innerHTML='<div class="notice">Consultando solicitudes institucionales…</div>';
  try{
   const db=window.ANIA_SUPABASE;if(!db)throw new Error("No hay conexión disponible con Supabase.");
   const [i,r]=await Promise.all([
    db.from("ania_institution_requests").select("id,user_id,applicant_name,applicant_phone,applicant_email,institution_name,institution_code,department_code,department_name,municipality_code,municipality_name,status,institution_id,reviewed_by,reviewed_at,review_note,created_at").order("created_at",{ascending:false}).limit(100),
    db.from("ania_role_requests").select("id,user_id,requested_role,applicant_name,applicant_phone,applicant_email,institution_name,institution_code,status,institution_id,reviewed_by,reviewed_at,review_note,created_at,department_code,department_name,municipality_code,municipality_name,teacher_details").order("created_at",{ascending:false}).limit(150)
   ]);
   if(i.error)throw i.error;if(r.error)throw r.error;
   state.institutions=i.data||[];state.roles=r.data||[];render();
  }catch(e){host.innerHTML='<div class="notice" style="color:#a33b35">No fue posible cargar las solicitudes: '+esc(e.message||"Error de consulta")+'</div>';}
  finally{state.loading=false;}
 }
 async function approve(button,rpc,id,message){
  if(state.busy)return;if(!confirm(message))return;
  state.busy=true;button.disabled=true;button.textContent="Procesando…";
  try{const {error}=await window.ANIA_SUPABASE.rpc(rpc,{p_request_id:id});if(error)throw error;await load();window.dispatchEvent(new CustomEvent("ania:authorization"));}
  catch(e){alert(e.message||"No fue posible aprobar la solicitud.");button.disabled=false;button.textContent=rpc==="approve_ania_institution_request"?"Aprobar registro y activar rectoría":"Aprobar vinculación";}
  finally{state.busy=false;}
 }
 async function reject(button,rpc,id,message){
  if(state.busy)return;if(!confirm(message))return;
  state.busy=true;button.disabled=true;button.textContent="Rechazando…";
  try{const {error}=await window.ANIA_SUPABASE.rpc(rpc,{p_request_id:id});if(error)throw error;await load();window.dispatchEvent(new CustomEvent("ania:authorization"));}
  catch(e){alert(e.message||"No fue posible rechazar la solicitud.");button.disabled=false;button.textContent="Rechazar";}
  finally{state.busy=false;}
 }
 window.addEventListener("ania:view",e=>{if(e.detail?.view==="solicitudes-institucionales")load();});
 window.addEventListener("ania:authorization",()=>{if(document.querySelector('.navitem.active[data-view="solicitudes-institucionales"]'))load();});
 window.addEventListener("ania:core:institution-context",()=>{if(document.querySelector('.navitem.active[data-view="solicitudes-institucionales"]'))load();});
})();

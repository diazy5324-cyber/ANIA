/* ANIA · gestión de usuarios e invitaciones institucionales. */
(() => {
 const host=document.getElementById("ania-workspace");if(!host)return;
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const membershipStatusLabel=s=>({active:"Activa",pending:"Pendiente",suspended:"Suspendida",inactive:"Inactiva",revoked:"Revocada"}[s]||"Estado por verificar");
 const auditActionLabel=s=>({invite:"Invitación enviada",revoke_invitation:"Invitación revocada",delegate_permission:"Permiso delegado",clear_permission_override:"Permiso restablecido",create_institution:"Institución creada",update_institution:"Institución actualizada",activate_institution:"Institución activada",suspend_institution:"Institución suspendida"}[s]||String(s||"Actividad").replace(/[._-]+/g," "));
 const auditResourceLabel=s=>({invitation:"Invitación",membership:"Vinculación",institution:"Institución",permission:"Permiso",user:"Usuario"}[s]||"Registro");
 const state={institutions:[],members:[],invitations:[],catalog:[],rolePermissions:[],overrides:[],audit:[],activeId:null,busy:false};
 const roles=()=>[...new Set([...(window.ANIA_AUTH_CONTEXT?.roles||[]),...(window.ANIA_AUTH_CONTEXT?.globalRoles||[])])];
 const allowed=()=>roles().some(r=>["institution_admin","platform_admin"].includes(r));
 const platformAdmin=()=>Boolean(window.ANIA_CORE?.context.getSnapshot()?.isPlatformAdmin||(window.ANIA_AUTH_CONTEXT?.globalRoles||[]).includes("platform_admin"));
 function picker(){
  return '<label style="display:grid;gap:6px;max-width:500px;font-size:12px;color:#53697b">Institución activa<select id="ania-users-institution" style="padding:10px;border:1px solid #dce5ec;border-radius:8px">'+state.institutions.map(i=>'<option value="'+esc(i.id)+'" '+(i.id===state.activeId?"selected":"")+'>'+esc(i.display_name||i.legal_name)+'</option>').join("")+'</select></label>';
 }
 async function load(){
  const db=window.ANIA_SUPABASE,ctx=window.ANIA_AUTH_CONTEXT;
  if(!db||!ctx?.user)throw new Error("Inicia sesión para administrar usuarios.");
  const snap=window.ANIA_CORE?.context.getSnapshot();
  const ids=(snap?.memberships||[]).filter(m=>(m.ania_role_assignments||[]).some(r=>r.active&&r.role_key==="institution_admin")).map(m=>m.institution_id);
  if(snap?.isPlatformAdmin){
   const q=await db.from("ania_institutions").select("id,legal_name,display_name,status").order("display_name");
   if(q.error)throw q.error;state.institutions=q.data||[];
  }else{
   const q=await db.from("ania_memberships").select("institution_id,ania_institutions(id,legal_name,display_name,status)").eq("user_id",ctx.user.id).eq("membership_status","active");
   if(q.error)throw q.error;
   state.institutions=(q.data||[]).filter(x=>ids.includes(x.institution_id)).map(x=>x.ania_institutions).filter(Boolean);
  }
  if(!state.activeId||!state.institutions.some(x=>x.id===state.activeId))state.activeId=state.institutions.length===1?state.institutions[0].id:snap?.activeInstitutionId;
  if(!state.institutions.some(x=>x.id===state.activeId))state.activeId=state.institutions[0]?.id||null;
  if(!state.activeId){
   state.members=[];state.invitations=[];state.catalog=[];state.rolePermissions=[];state.overrides=[];
   const audit=await db.from("ania_audit_log").select("id,institution_id,actor_user_id,action,resource_type,resource_id,metadata,created_at").order("created_at",{ascending:false}).limit(50);
   if(audit.error)throw audit.error;state.audit=audit.data||[];return;
  }
  const m=await db.from("ania_memberships").select("id,user_id,membership_status,ania_role_assignments(role_key,active)").eq("institution_id",state.activeId).order("created_at",{ascending:false});
  if(m.error)throw m.error;state.members=m.data||[];
  const inv=await db.from("ania_invitations")
   .select("id,email,role_key,expires_at,accepted_at,revoked_at,created_at")
   .eq("institution_id",state.activeId).order("created_at",{ascending:false}).limit(50);
  if(inv.error)throw inv.error;state.invitations=inv.data||[];
  const [catalog,rolePermissions,overrides]=await Promise.all([
   db.from("ania_permission_catalog").select("permission_key,module_key,description,scope_requirement,sensitive").eq("scope_requirement","institution").order("module_key"),
   db.from("ania_role_permissions").select("role_key,permission_key").eq("granted",true),
   db.from("ania_membership_permission_overrides").select("membership_id,permission_key,effect,expires_at").eq("scope_type","institution").is("scope_id",null)
  ]);
  for(const q of [catalog,rolePermissions,overrides])if(q.error)throw q.error;
  state.catalog=(catalog.data||[]).filter(p=>!p.permission_key.startsWith("platform.")&&!["permissions.delegate","users.invite","users.roles.manage","institution.manage"].includes(p.permission_key));
  state.rolePermissions=rolePermissions.data||[];state.overrides=overrides.data||[];
  let auditQuery=db.from("ania_audit_log").select("id,institution_id,actor_user_id,action,resource_type,resource_id,metadata,created_at").order("created_at",{ascending:false}).limit(50);
  if(!snap?.isPlatformAdmin)auditQuery=auditQuery.eq("institution_id",state.activeId);
  const audit=await auditQuery;if(audit.error)throw audit.error;state.audit=audit.data||[];
 }
 function render(){
  const roleNames={institution_admin:"Rector",academic_coordinator:"Coordinador académico",administrative_staff:"Secretaría",teacher:"Docente",student:"Estudiante"};
  host.innerHTML='<div class="sectionhead" style="margin-top:25px"><h3>Usuarios y permisos</h3><span>Administración institucional segura</span></div>'+
   '<section class="panel" style="padding:20px">'+picker()+
   '<div id="ania-users-message"></div>'+
   (platformAdmin()?'<div class="notice" style="margin-top:18px">Modo de supervisión: el Administrador general consulta usuarios, revisa la trazabilidad y administra únicamente permisos delegables. La creación de cuentas e invitaciones queda fuera de esta etapa.</div>':
'<h3 style="margin:20px 0 8px">Invitar a la comunidad educativa</h3>'+
   '<p style="font-size:13px;color:#68798a">La invitación se envía al correo indicado. El usuario solo recibe acceso después de aceptar el enlace y verificar esa misma dirección.</p>'+
   '<form id="ania-users-invite" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px;align-items:end">'+
   '<label class="ania-field">Correo electrónico<input name="email" type="email" maxlength="254" required placeholder="persona@correo.com"></label>'+
   '<label class="ania-field">Perfil institucional<select name="role_key" required><option value="academic_coordinator">Coordinador académico</option><option value="administrative_staff">Secretaría</option><option value="teacher">Docente</option><option value="student">Estudiante</option></select></label>'+
   '<button type="submit" style="border:0;border-radius:8px;background:#153a5b;color:#fff;padding:11px 14px;font-weight:700">Enviar invitación</button></form>')+
   '<h3 style="margin:24px 0 10px">Invitaciones recientes</h3>'+
   '<div style="display:grid;gap:8px">'+(state.invitations.length?state.invitations.map(inv=>{
    const status=inv.accepted_at?"Aceptada":inv.revoked_at?"Revocada":new Date(inv.expires_at)<=new Date()?"Vencida":"Pendiente";
    const canRevoke=status==="Pendiente";
    return '<article style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;border:1px solid #e4eaf0;border-radius:9px;padding:10px 12px">'+
     '<div><strong style="font-size:13px">'+esc(inv.email)+'</strong><div style="font-size:11px;color:#68798a">'+esc(roleNames[inv.role_key]||inv.role_key)+' · '+status+' · vence '+esc(new Date(inv.expires_at).toLocaleDateString("es-CO"))+'</div></div>'+
     (canRevoke?'<button type="button" data-revoke-invitation="'+esc(inv.id)+'" style="border:1px solid #e2c6c4;border-radius:8px;background:#fff;color:#9b3f39;padding:7px 10px;font-size:11px;font-weight:700">Revocar</button>':'')+
    '</article>';
   }).join(""):'<p style="font-size:12px;color:#68798a">No hay invitaciones registradas para esta institución.</p>')+'</div>'+
   '<h3 style="margin:24px 0 10px">Membresías de la institución</h3>'+
   '<div style="display:grid;gap:8px">'+(state.members.length?state.members.map(m=>{
    const active=(m.ania_role_assignments||[]).filter(r=>r.active).map(r=>r.role_key);
    const labels=active.map(r=>roleNames[r]||r);
    const eligible=active.some(r=>["academic_coordinator","administrative_staff","teacher"].includes(r))&&!active.includes("institution_admin")&&m.membership_status==="active";
    const available=state.catalog.filter(p=>state.rolePermissions.some(g=>active.includes(g.role_key)&&g.permission_key===p.permission_key)||(p.permission_key==="teachers.manage"&&active.includes("administrative_staff")));
    const controls=available.map(p=>{
     const ov=state.overrides.find(o=>o.membership_id===m.id&&o.permission_key===p.permission_key&&(!o.expires_at||new Date(o.expires_at)>new Date()));
     const selected=ov?.effect||"inherit";
     return '<label style="display:grid;grid-template-columns:minmax(0,1fr) 130px;gap:8px;align-items:center;padding:7px 0;border-bottom:1px solid #edf1f4;font-size:12px"><span><strong>'+esc(p.description)+'</strong><small style="display:block;color:#7a8995">'+esc(p.module_key)+' · '+esc(p.permission_key)+'</small></span><select name="'+esc(p.permission_key)+'" data-original="'+selected+'" style="padding:7px;border:1px solid #dce5ec;border-radius:7px;background:#fff"><option value="inherit" '+(selected==="inherit"?"selected":"")+'>Heredar del rol</option><option value="allow" '+(selected==="allow"?"selected":"")+'>Permitir</option><option value="deny" '+(selected==="deny"?"selected":"")+'>Denegar</option></select></label>';
    }).join("");
    return '<article style="border:1px solid #e4eaf0;border-radius:9px;padding:12px 13px"><div style="display:flex;justify-content:space-between;gap:10px"><strong>'+esc(m.user_id.slice(0,8))+'…</strong><span class="status">'+esc(membershipStatusLabel(m.membership_status))+'</span></div><div style="font-size:11px;color:#68798a;margin-top:4px">'+esc(labels.join(" · ")||"Sin rol activo")+'</div>'+
    (eligible&&available.length?'<details style="margin-top:10px"><summary style="cursor:pointer;color:#245b88;font-size:12px;font-weight:700">Delegar permisos individuales ('+available.length+')</summary><p style="font-size:11px;color:#68798a;margin:7px 0 4px">Abre esta sección para ajustar los permisos de esta persona. «Heredar del rol» conserva los permisos normales de su perfil.</p><form data-permission-form="'+esc(m.id)+'" style="margin-top:10px">'+controls+'<button type="submit" style="margin-top:10px;border:0;border-radius:8px;background:#153a5b;color:#fff;padding:9px 12px;font-size:12px;font-weight:700">Guardar permisos</button></form></details>':'')+
    '</article>';
   }).join(""):'<p style="font-size:13px;color:#68798a">No hay membresías registradas.</p>')+'</div></section>'+
   '<p class="notice">La delegación solo modifica permisos que ya pertenecen al rol base de coordinadores, secretaría o docentes. No permite elevar roles ni conceder funciones globales, invitaciones o administración de usuarios. Cada cambio queda auditado.</p>'+
   (platformAdmin()?'<section class="panel" style="padding:18px;margin-top:14px"><div class="sectionhead" style="margin:0 0 12px"><h3>Registro de auditoría de ANIA</h3><span>Últimos 50 eventos</span></div><div style="display:grid;gap:8px">'+(state.audit.length?state.audit.map(a=>'<article style="border:1px solid #e4eaf0;border-radius:9px;padding:10px 12px"><strong style="font-size:12px">'+esc(auditActionLabel(a.action))+' · '+esc(auditResourceLabel(a.resource_type))+'</strong><div style="font-size:11px;color:#68798a;margin-top:4px">'+esc(new Date(a.created_at).toLocaleString("es-CO"))+' · '+esc(a.resource_id||"Sin identificador")+'</div></article>').join(""):'<p style="font-size:12px;color:#68798a">No hay eventos de auditoría disponibles.</p>')+'</div></section>':'');
  host.querySelector("#ania-users-institution")?.addEventListener("change",async e=>{state.activeId=e.target.value;try{await load();render();}catch(err){host.innerHTML='<div class="notice">'+esc(err.message)+'</div>';}});
  host.querySelector("#ania-users-invite")?.addEventListener("submit",invite);
  host.querySelectorAll("[data-revoke-invitation]").forEach(button=>button.addEventListener("click",async()=>{
   if(state.busy)return;
   state.busy=true;button.disabled=true;button.textContent="Revocando…";
   try{
    const {data,error}=await window.ANIA_SUPABASE.functions.invoke("ania-invitations",{body:{action:"revoke_invitation",invitation_id:button.dataset.revokeInvitation}});
    if(error||!data?.ok)throw new Error(data?.error||error?.message||"No se pudo revocar la invitación.");
    await load();render();
    const msg=host.querySelector("#ania-users-message");
    if(msg)msg.innerHTML='<p role="status" style="color:#24745b;font-size:12px">'+esc(data.message||"Invitación revocada.")+'</p>';
   }catch(err){
    const msg=host.querySelector("#ania-users-message");
    if(msg)msg.innerHTML='<p role="status" style="color:#a33b35;font-size:12px">'+esc(err.message||"No se pudo revocar la invitación.")+'</p>';
   }finally{state.busy=false;}
  }));
  host.querySelectorAll("[data-permission-form]").forEach(form=>form.addEventListener("submit",saveDelegations));
 }
 async function saveDelegations(e){
  e.preventDefault();if(state.busy)return;state.busy=true;
  const form=e.currentTarget,button=form.querySelector('button[type="submit"]');
  button.disabled=true;button.textContent="Guardando…";
  try{
   const membershipId=form.dataset.permissionForm;
   const changes=[...form.querySelectorAll("select[name]")].filter(x=>x.value!==x.dataset.original);
   for(const field of changes){
    const action=field.value==="inherit"?"clear_permission_override":"delegate_permission";
    const body={action,institution_id:state.activeId,membership_id:membershipId,permission_key:field.name};
    if(field.value!=="inherit")body.effect=field.value;
    const {data,error}=await window.ANIA_SUPABASE.functions.invoke("ania-invitations",{body});
    if(error||!data?.ok)throw new Error(data?.error||error?.message||"No se pudo guardar un permiso.");
   }
   await load();render();
   const msg=host.querySelector("#ania-users-message");
   if(msg)msg.innerHTML='<p role="status" style="color:#24745b;font-size:12px">Permisos actualizados y registrados en auditoría.</p>';
  }catch(err){
   const msg=host.querySelector("#ania-users-message");
   if(msg)msg.innerHTML='<p role="status" style="color:#a33b35;font-size:12px">'+esc(err.message||"No se pudieron guardar los permisos.")+'</p>';
  }finally{state.busy=false;if(button.isConnected){button.disabled=false;button.textContent="Guardar permisos";}}
 }
 async function invite(e){
  e.preventDefault();if(state.busy)return;state.busy=true;
  const form=e.currentTarget,button=form.querySelector("button"),msg=host.querySelector("#ania-users-message");button.disabled=true;button.textContent="Enviando…";
  try{
   const fd=new FormData(form);
   const {data,error}=await window.ANIA_SUPABASE.functions.invoke("ania-invitations",{body:{action:"invite",institution_id:state.activeId,email:String(fd.get("email")||"").trim(),role_key:String(fd.get("role_key"))}});
   if(error){let detail="";try{const response=error.context;if(response){const payload=await response.clone().json();detail=payload.error||payload.message||"";}}catch(_){}throw new Error(detail||error.message||"No se pudo enviar la invitación.");}if(!data?.ok)throw new Error(data?.error||"No se pudo enviar la invitación.");
   msg.innerHTML='<p role="status" style="color:#24745b;font-size:12px">'+esc(data.message||"Invitación enviada.")+'</p>';
   form.reset();await load();render();
   host.querySelector("#ania-users-message").innerHTML='<p role="status" style="color:#24745b;font-size:12px">'+esc(data.message||"Invitación enviada.")+'</p>';
  }catch(err){msg.innerHTML='<p role="status" style="color:#a33b35;font-size:12px">'+esc(err.message||"No se pudo enviar la invitación.")+'</p>';}
  finally{state.busy=false;if(button.isConnected){button.disabled=false;button.textContent="Enviar invitación";}}
 }
 async function draw(){
  const ctx=window.ANIA_AUTH_CONTEXT,snap=window.ANIA_CORE?.context.getSnapshot();
  if(!ctx?.ready){host.innerHTML='<section class="panel" style="padding:20px">Validando sesión…</section>';return;}
  if(!ctx.user){host.innerHTML='<section class="panel" style="padding:20px">Inicia sesión para administrar usuarios.</section>';return;}
  if(!allowed()){host.innerHTML='<div class="notice">Este módulo requiere permisos de administración institucional.</div>';return;}
  if(ctx.error){host.innerHTML='<div class="notice">No fue posible validar los permisos.</div>';return;}
  try{await load();render();}catch(err){host.innerHTML='<div class="notice">No fue posible cargar usuarios: '+esc(err.message||"Error")+'</div>';}
 }
 window.addEventListener("ania:view",e=>{if(e.detail?.view==="usuarios")draw();});
 window.addEventListener("ania:authorization",()=>{if(document.querySelector('.navitem.active[data-view="usuarios"]'))draw();});
 window.addEventListener("ania:core:institution-context",()=>{if(document.querySelector('.navitem.active[data-view="usuarios"]'))draw();});
 if(document.querySelector('.navitem.active[data-view="usuarios"]'))draw();
})();
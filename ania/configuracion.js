/* ANIA · consola de administración de instituciones.
 * Alta restringida por RLS a platform_admin. Sin creación pública de administradores.
 */
(() => {
 const host=document.getElementById("ania-workspace");
 if(!host)return;
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const roles=()=>window.ANIA_AUTH_CONTEXT?.roles||[];
 async function render(){
  const ctx=window.ANIA_AUTH_CONTEXT, client=window.ANIA_SUPABASE;
  if(!ctx?.ready){host.innerHTML='<section class="panel" style="padding:22px">Verificando sesión y permisos…</section>';return;}
  if(!ctx.user){host.innerHTML='<section class="panel" style="padding:22px">Inicia sesión para acceder a la administración institucional.</section>';return;}
  if(ctx.error){host.innerHTML='<div class="notice">No fue posible validar los permisos. La administración permanece bloqueada.</div>';return;}
  if(!roles().includes("platform_admin")){
   host.innerHTML='<section class="panel" style="padding:22px"><h3>Acceso restringido</h3><p>La creación y administración de instituciones está reservada al administrador autorizado de la plataforma ANIA.</p></section>';return;
  }
  const {data,error}=await client.from("ania_institutions").select("id,legal_name,display_name,institution_code,status,country_code,timezone,created_at").order("created_at",{ascending:false});
  if(error){host.innerHTML='<div class="notice">No fue posible cargar las instituciones: '+esc(error.message)+'</div>';return;}
  host.innerHTML=`
   <div class="sectionhead" style="margin-top:25px"><h3>Administración de instituciones</h3><span>Consola de plataforma · acceso restringido</span></div>
   <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:16px">
    <section class="panel" style="padding:22px">
     <div class="eyebrow">Registro institucional</div><h3 style="margin:7px 0 5px">Crear una institución</h3>
     <p style="font-size:13px;color:#68798a">Registra la identidad oficial. La institución queda en estado pendiente hasta completar su configuración y asignar de forma segura a su administrador.</p>
     <form id="ania-institution-create" style="display:grid;gap:11px">
      <label style="display:grid;gap:5px;font-size:12px">Razón social / nombre oficial<input name="legal_name" required maxlength="180" autocomplete="organization" placeholder="Nombre oficial de la institución" style="padding:11px;border:1px solid #dce5ec;border-radius:9px"></label>
      <label style="display:grid;gap:5px;font-size:12px">Nombre visible<input name="display_name" required maxlength="140" placeholder="Nombre corto o de uso público" style="padding:11px;border:1px solid #dce5ec;border-radius:9px"></label>
      <label style="display:grid;gap:5px;font-size:12px">Código institucional / DANE<input name="institution_code" maxlength="40" placeholder="Opcional" style="padding:11px;border:1px solid #dce5ec;border-radius:9px"></label>
      <button type="submit" style="padding:11px 16px;border:0;border-radius:9px;background:#153a5b;color:#fff;font-weight:700;cursor:pointer">Registrar institución</button>
      <p id="ania-institution-msg" role="status" aria-live="polite" style="font-size:12px;margin:0"></p>
     </form>
    </section>
    <section class="panel" style="padding:22px">
     <div class="eyebrow">Control de plataforma</div><h3 style="margin:7px 0">Resumen</h3>
     <strong style="font-size:34px">${data.length}</strong><p style="font-size:12px;color:#68798a">Instituciones registradas en ANIA</p>
     <p style="font-size:12px;color:#68798a">Los nuevos registros quedan pendientes. No se crean usuarios, membresías ni roles automáticamente.</p>
    </section>
   </div>
   <div class="sectionhead"><h3>Instituciones registradas</h3><span>${data.length} en total</span></div>
   <section class="panel" style="padding:10px 18px">
    ${data.length?data.map(x=>'<article style="padding:13px 4px;border-bottom:1px solid #edf1f4;display:flex;justify-content:space-between;gap:14px;align-items:center"><div><strong>'+esc(x.display_name)+'</strong><div style="font-size:12px;color:#68798a">'+esc(x.legal_name)+(x.institution_code?' · Código: '+esc(x.institution_code):'')+'</div></div><div style="display:flex;gap:8px;align-items:center"><span class="status">'+esc(x.status)+'</span>'+(x.status==="pending"?'<button type="button" data-activate="'+esc(x.id)+'" style="padding:7px 10px;border:1px solid #dce5ec;border-radius:8px;background:#fff;color:#245b88;cursor:pointer">Activar</button>':'')+'</div></article>').join(""):'<p style="color:#68798a;font-size:13px">Todavía no hay instituciones registradas.</p>'}
   </section>
   <section class="panel" style="padding:22px;margin-top:16px">
    <div class="eyebrow">Acceso a la comunidad</div><h3 style="margin:7px 0">Invitar usuario institucional</h3>
    <p style="font-size:13px;color:#68798a">Envía una invitación al correo del docente, directivo o miembro de la comunidad. El rol se activa únicamente cuando la persona acepta el enlace desde su correo verificado.</p>
    <form id="ania-send-invitation" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px;align-items:end">
     <label style="display:grid;gap:5px;font-size:12px">Institución<select name="institution_id" required style="padding:11px;border:1px solid #dce5ec;border-radius:9px;background:white">${data.filter(x=>x.status==="active").map(x=>'<option value="'+esc(x.id)+'">'+esc(x.display_name)+'</option>').join("")}</select></label>
     <label style="display:grid;gap:5px;font-size:12px">Correo<input name="email" type="email" required maxlength="254" placeholder="docente@correo.com" style="padding:11px;border:1px solid #dce5ec;border-radius:9px"></label>
     <label style="display:grid;gap:5px;font-size:12px">Rol<select name="role_key" required style="padding:11px;border:1px solid #dce5ec;border-radius:9px;background:white"><option value="institution_admin">Administrador institucional</option><option value="academic_coordinator">Coordinador académico</option><option value="administrative_staff">Personal administrativo</option><option value="teacher">Docente</option><option value="student">Estudiante</option><option value="guardian">Acudiente</option></select></label>
     <button type="submit" ${data.some(x=>x.status==="active")?"":"disabled"} style="padding:11px 16px;border:0;border-radius:9px;background:#153a5b;color:#fff;font-weight:700;cursor:pointer">Enviar invitación</button>
    </form>
    <p id="ania-invitation-msg" role="status" aria-live="polite" style="font-size:12px;color:#68798a;margin:10px 0 0">${data.some(x=>x.status==="active")?"Las invitaciones vencen en 7 días.":"Primero registra y activa una institución para poder invitar usuarios."}</p>
   </section>
   <div class="notice"><strong>Seguridad:</strong> el navegador no puede asignar administradores de plataforma. La autorización de esta operación la aplica PostgreSQL mediante RLS; las invitaciones se implementarán mediante un flujo servidor verificado.</div>`;
  host.querySelectorAll("[data-activate]").forEach(button=>button.addEventListener("click",async()=>{
   button.disabled=true;button.textContent="Activando…";
   const {error}=await client.from("ania_institutions").update({status:"active"}).eq("id",button.dataset.activate);
   if(error){button.disabled=false;button.textContent="Reintentar";const msg=host.querySelector("#ania-invitation-msg");if(msg)msg.textContent="No se pudo activar: "+error.message;}
   else await render();
  }));
  const inviteForm=host.querySelector("#ania-send-invitation");
  inviteForm?.addEventListener("submit",async e=>{
   e.preventDefault();const button=inviteForm.querySelector('button[type="submit"]');const msg=host.querySelector("#ania-invitation-msg");
   button.disabled=true;button.textContent="Enviando…";
   const fd=new FormData(inviteForm);
   try{
    const {data:result,error}=await client.functions.invoke("ania-invitations",{body:{action:"invite",institution_id:fd.get("institution_id"),email:String(fd.get("email")||"").trim(),role_key:fd.get("role_key")}});
    if(error||!result?.ok)throw new Error(result?.error||error?.message||"No se pudo enviar la invitación.");
    msg.textContent=result.message||"Invitación enviada.";msg.style.color="#24745b";inviteForm.reset();
   }catch(err){msg.textContent=err.message||"No se pudo enviar la invitación.";msg.style.color="#a33b35";}
   finally{button.disabled=false;button.textContent="Enviar invitación";}
  });
  const form=host.querySelector("#ania-institution-create");
  form.addEventListener("submit",async e=>{
   e.preventDefault();const btn=form.querySelector("button");const msg=host.querySelector("#ania-institution-msg");
   btn.disabled=true;btn.textContent="Registrando…";msg.textContent="";
   const fd=new FormData(form);
   const payload={legal_name:String(fd.get("legal_name")||"").trim(),display_name:String(fd.get("display_name")||"").trim(),institution_code:String(fd.get("institution_code")||"").trim()||null,country_code:"CO",timezone:"America/Bogota",status:"pending"};
   try{
    const {error}=await client.from("ania_institutions").insert(payload);
    if(error)throw error;
    await render();
   }catch(err){msg.textContent=err?.message||"No se pudo registrar la institución.";msg.style.color="#a33b35";btn.disabled=false;btn.textContent="Registrar institución";}
  });
 }
 window.addEventListener("ania:view",e=>{if(e.detail?.view==="configuracion")render();});
 window.addEventListener("ania:authorization",()=>{if(document.querySelector('[data-view="configuracion"].active'))render();});
})();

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
   <div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(280px,.85fr);gap:16px">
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
    ${data.length?data.map(x=>'<article style="padding:13px 4px;border-bottom:1px solid #edf1f4;display:flex;justify-content:space-between;gap:14px;align-items:center"><div><strong>'+esc(x.display_name)+'</strong><div style="font-size:12px;color:#68798a">'+esc(x.legal_name)+(x.institution_code?' · Código: '+esc(x.institution_code):'')+'</div></div><span class="status">'+esc(x.status)+'</span></article>').join(""):'<p style="color:#68798a;font-size:13px">Todavía no hay instituciones registradas.</p>'}
   </section>
   <div class="notice"><strong>Seguridad:</strong> el navegador no puede asignar administradores de plataforma. La autorización de esta operación la aplica PostgreSQL mediante RLS; las invitaciones se implementarán mediante un flujo servidor verificado.</div>`;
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

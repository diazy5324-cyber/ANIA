/* ANIA · configuración global en modo de supervisión del Administrador general.
 * Esta vista es de consulta: no crea instituciones, no invita usuarios y no cambia estados.
 */
(() => {
 const host=document.getElementById("ania-workspace");if(!host)return;
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const institutionStatusLabel=s=>({active:"Activa",pending:"Pendiente",suspended:"Suspendida"}[s]||"Estado por verificar");
 const isAdmin=()=>Boolean(window.ANIA_AUTH_CONTEXT?.ready&&window.ANIA_AUTH_CONTEXT?.user&&(window.ANIA_AUTH_CONTEXT?.globalRoles||[]).includes("platform_admin"));
 async function render(){
  const ctx=window.ANIA_AUTH_CONTEXT,db=window.ANIA_SUPABASE;
  if(!ctx?.ready){host.innerHTML='<div class="notice">Verificando sesión y permisos…</div>';return;}
  if(!ctx.user){host.innerHTML='<div class="notice">Inicia sesión para consultar la configuración global.</div>';return;}
  if(!isAdmin()){host.innerHTML='<section class="panel" style="padding:22px"><h3>Acceso restringido</h3><p>Este espacio está reservado al Administrador general de ANIA.</p></section>';return;}
  if(!db){host.innerHTML='<div class="notice">No hay conexión con Supabase.</div>';return;}
  host.innerHTML='<div class="sectionhead" style="margin-top:25px"><h3>Configuración global</h3><span>Supervisión de plataforma · solo consulta</span></div><section class="panel" style="padding:20px"><div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap"><div><strong style="font-size:15px;color:#173b56">Estado general de las instituciones</strong><p style="margin:5px 0 0;color:#68798a;font-size:12px">Consulta centralizada. La creación, edición y activación de instituciones no se habilitan en esta etapa.</p></div><button id="ania-global-refresh" type="button" style="border:1px solid #dce5ec;border-radius:9px;background:#fff;padding:9px 13px;color:#245b88;font-weight:700">Actualizar</button></div><div id="ania-global-summary" class="dashboard-stats" style="margin:18px 0"></div><div class="sectionhead"><h3>Directorio de instituciones</h3><span id="ania-global-count"></span></div><div id="ania-global-list" style="display:grid;gap:9px"><p class="notice">Consultando instituciones…</p></div></section>';
  host.querySelector("#ania-global-refresh")?.addEventListener("click",render);
  try{
   const {data,error}=await db.from("ania_institutions").select("id,legal_name,display_name,institution_code,status,created_at").order("created_at",{ascending:false}).limit(200);
   if(error)throw error;
   const rows=data||[],count=s=>rows.filter(x=>x.status===s).length;
   host.querySelector("#ania-global-summary").innerHTML=[
    ["Total",rows.length,"Registros institucionales"],["Activas",count("active"),"Con acceso habilitado"],["Pendientes",count("pending"),"En revisión"],["Suspendidas",count("suspended"),"Sin acceso operativo"]
   ].map(([label,value,detail])=>'<article class="stat" style="padding:16px"><div class="stathead">'+label+'</div><strong style="display:block;font-size:28px;margin:8px 0">'+Number(value).toLocaleString("es-CO")+'</strong><small>'+detail+'</small></article>').join("");
   host.querySelector("#ania-global-count").textContent=rows.length+" registros";
   host.querySelector("#ania-global-list").innerHTML=rows.length?rows.map(x=>'<article style="padding:13px 14px;border:1px solid #e1e9ef;border-radius:11px;display:flex;justify-content:space-between;gap:12px;align-items:center;flex-wrap:wrap"><div><strong style="color:#193b59">'+esc(x.display_name)+'</strong><div style="font-size:12px;color:#68798a;margin-top:4px">'+esc(x.legal_name)+(x.institution_code?" · Código: "+esc(x.institution_code):"")+'</div><small style="color:#8795a2">Registro: '+esc(new Date(x.created_at).toLocaleDateString("es-CO"))+'</small></div><span class="status">'+esc(institutionStatusLabel(x.status))+'</span></article>').join(""):'<p class="notice">Todavía no hay instituciones registradas.</p>';
  }catch(e){host.querySelector("#ania-global-list").innerHTML='<p class="notice" style="color:#a33b35">No fue posible consultar el directorio: '+esc(e.message||"Error")+'</p>';}
 }
 window.addEventListener("ania:view",e=>{if(e.detail?.view==="configuracion")render();});
 window.addEventListener("ania:authorization",()=>{if(document.querySelector('.navitem.active[data-view="configuracion"]'))render();});
})();

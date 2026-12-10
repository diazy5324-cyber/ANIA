/* ANIA · mensajería privada académica.
 * Mensajes directos dentro de una institución; la autorización real reside en RLS.
 */
(() => {
 const host=document.getElementById("ania-workspace");
 if(!host)return;
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 let loading=false;
 function context(){return window.ANIA_CORE?.context.getSnapshot?.()||{};}
 function say(text,bad=false){const el=host.querySelector("#ania-message-status");if(el){el.textContent=text;el.style.color=bad?"#a33b35":"#68798a";}}
 async function render(){
  const auth=window.ANIA_AUTH_CONTEXT, client=window.ANIA_SUPABASE, ctx=context();
  if(!auth?.ready){host.innerHTML='<section class="panel" style="padding:20px">Verificando sesión y permisos…</section>';return;}
  if(!auth.user||!client){host.innerHTML='<section class="panel" style="padding:20px">Inicia sesión para acceder a la mensajería académica.</section>';return;}
  if(auth.error){host.innerHTML='<section class="panel" style="padding:20px">No fue posible validar tu autorización. La mensajería permanece bloqueada.</section>';return;}
  const institutionId=ctx.activeInstitutionId;
  if(!institutionId){host.innerHTML='<section class="panel" style="padding:20px"><h3>Selecciona una institución</h3><p>La mensajería privada funciona dentro de una institución activa. Primero debes tener una vinculación institucional autorizada.</p></section>';return;}
  host.innerHTML=`
   <div class="sectionhead" style="margin-top:20px"><h3>Mensajería privada</h3><span>Comunicación directa y académica</span></div>
   <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,380px),1fr));gap:15px;align-items:start">
    <section class="panel" style="padding:18px;min-width:0">
     <div style="display:flex;justify-content:space-between;gap:8px;align-items:center;flex-wrap:wrap"><strong>Conversaciones recientes</strong><button id="ania-message-refresh" type="button" style="padding:8px 12px;border:1px solid #dce5ec;border-radius:8px;background:white;color:#245b88">Actualizar</button></div>
     <div id="ania-message-list" style="display:grid;gap:10px;margin-top:14px"><p style="color:#68798a;font-size:13px">Cargando mensajes…</p></div>
    </section>
    <section class="panel" style="padding:18px;min-width:0">
     <strong>Nuevo mensaje</strong>
     <form id="ania-message-compose" style="display:grid;gap:10px;margin-top:13px">
      <label style="display:grid;gap:5px;font-size:12px">Enviar a<select name="recipient" required style="padding:11px;border:1px solid #dce5ec;border-radius:9px;background:white"><option value="">Cargando integrantes…</option></select></label>
      <label style="display:grid;gap:5px;font-size:12px">Mensaje<textarea name="body" required maxlength="5000" rows="6" placeholder="Escribe un mensaje académico o institucional…" style="padding:11px;border:1px solid #dce5ec;border-radius:9px;resize:vertical"></textarea></label>
      <button type="submit" style="padding:11px 14px;border:0;border-radius:9px;background:#153a5b;color:white;font-weight:700">Enviar mensaje</button>
     </form>
     <p id="ania-message-status" role="status" aria-live="polite" style="font-size:12px;color:#68798a;margin:12px 0 0">Los mensajes solo son visibles para quien los envía y quien los recibe, dentro de la misma institución.</p>
    </section>
   </div>`;
  const list=host.querySelector("#ania-message-list"), form=host.querySelector("#ania-message-compose"), refresh=host.querySelector("#ania-message-refresh");
  const select=form.elements.recipient;
  async function load(){
   if(loading)return;loading=true;refresh.disabled=true;
   try{
    const [{data:contacts,error:contactError},{data:messages,error:messageError}]=await Promise.all([
     client.rpc("ania_messaging_contacts",{p_institution_id:institutionId}),
     client.from("ania_private_messages").select("id,sender_user_id,recipient_user_id,message_body,created_at").eq("institution_id",institutionId).or("sender_user_id.eq."+auth.user.id+",recipient_user_id.eq."+auth.user.id).order("created_at",{ascending:false}).limit(100)
    ]);
    if(contactError)throw contactError;if(messageError)throw messageError;
    const people=contacts||[];
    select.innerHTML='<option value="">Selecciona un integrante</option>'+people.map(p=>'<option value="'+esc(p.user_id)+'">'+esc(p.full_name)+' · '+esc(p.roles)+'</option>').join("");
    if(!people.length)select.innerHTML='<option value="">No hay otros integrantes activos</option>';
    const names=new Map(people.map(p=>[p.user_id,p.full_name]));
    const rows=(messages||[]).reverse();
    list.innerHTML=rows.length?rows.map(m=>{
      const own=m.sender_user_id===auth.user.id;
      const person=own?(names.get(m.recipient_user_id)||"Destinatario"):(names.get(m.sender_user_id)||"Integrante");
      const date=new Date(m.created_at).toLocaleString("es-CO",{dateStyle:"short",timeStyle:"short"});
      return '<article style="padding:11px 12px;border:1px solid #e8edf2;border-radius:10px;background:'+(own?'#f3f8fc':'#fbfcfd')+'"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><strong style="font-size:12px">'+(own?'Tú → ':'De: ')+esc(person)+'</strong><time style="font-size:10px;color:#8795a2">'+esc(date)+'</time></div><p style="margin:7px 0 0;font-size:13px;white-space:pre-wrap;overflow-wrap:anywhere">'+esc(m.message_body)+'</p></article>';
    }).join(""):'<p style="color:#68798a;font-size:13px">Todavía no hay mensajes en esta institución.</p>';
   }catch(error){list.innerHTML='<p style="color:#a33b35;font-size:13px">No fue posible cargar la mensajería. '+esc(error.message||"Verifica tu acceso institucional.")+'</p>';}
   finally{loading=false;refresh.disabled=false;}
  }
  refresh.addEventListener("click",load);
  form.addEventListener("submit",async e=>{
   e.preventDefault();const button=form.querySelector('button[type="submit"]');
   const recipient=select.value, body=String(form.elements.body.value||"").trim();
   if(!recipient||!body){say("Selecciona un destinatario y escribe el mensaje.",true);return;}
   button.disabled=true;button.textContent="Enviando…";
   try{
    const {error}=await client.from("ania_private_messages").insert({institution_id:institutionId,sender_user_id:auth.user.id,recipient_user_id:recipient,message_body:body});
    if(error)throw error;
    form.elements.body.value="";say("Mensaje enviado correctamente.");await load();
   }catch(error){say(error.message||"No se pudo enviar el mensaje. Comprueba la vinculación institucional.",true);}
   finally{button.disabled=false;button.textContent="Enviar mensaje";}
  });
  await load();
 }
 window.addEventListener("ania:view",e=>{if(e.detail?.view==="mensajeria")render();});
 window.addEventListener("ania:authorization",()=>{if(document.querySelector('[data-view="mensajeria"].active'))render();});
 window.addEventListener("ania:core:institution-context",()=>{if(document.querySelector('[data-view="mensajeria"].active'))render();});
})();

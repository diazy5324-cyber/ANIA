/* ANIA · espacio de Secretaría académica.
 * Solo consulta indicadores permitidos por las políticas RLS de la institución activa.
 * No gestiona pagos, cartera, facturación ni procesos comerciales.
 */
(() => {
  const esc = value => String(value ?? "").replace(/[&<>"']/g, ch => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
  }[ch]));
  const host = () => document.getElementById("ania-workspace");
  const context = () => window.ANIA_CORE?.context.getSnapshot() || {};
  const db = () => window.ANIA_SUPABASE;
  const canOpen = () => (window.ANIA_AUTH_CONTEXT?.roles || []).some(role =>
    ["platform_admin","institution_admin","academic_coordinator","administrative_staff"].includes(role)
  );
  const shortcuts = [
    ["estudiantes","Estudiantes","Directorio y registros académicos"],
    ["vinculos","Vincular cuentas","Verificación de cuentas estudiantiles"],
    ["docentes","Docentes y grupos","Directorio de personal docente"],
    ["acudientes","Acudientes y familia","Relaciones familiares verificadas"],
    ["documentos","Documentos y constancias","Consulta y emisión autorizada"],
    ["calendario","Calendario","Eventos y fechas institucionales"],
    ["comunicados","Comunicados","Información para la comunidad"]
  ];
  async function count(table, institutionId, configure) {
    let query = db().from(table).select("id", { count:"exact", head:true }).eq("institution_id", institutionId);
    if (configure) query = configure(query);
    const result = await query;
    if (result.error) throw result.error;
    return Number(result.count || 0);
  }
  function card(label, value, detail, error) {
    return '<article class="stat"><div class="stathead"><span>'+esc(label)+'</span><span class="staticon">▦</span></div><strong>'+esc(error ? "—" : value)+'</strong><small>'+esc(error || detail)+'</small></article>';
  }
  function renderShell(message) {
    const root=host(); if(!root)return;
    root.innerHTML='<section class="panel" style="padding:20px"><h3 style="margin:0 0 8px">Secretaría académica</h3><p style="margin:0;color:#68798a">'+esc(message)+'</p></section>';
  }
  async function render() {
    const root=host(); if(!root)return;
    if(!canOpen()){renderShell("Este espacio requiere el rol de Secretaría / administrativo o una autorización directiva.");return;}
    const ctx=context(), institutionId=ctx.activeInstitutionId;
    if(!window.ANIA_AUTH_CONTEXT?.user){renderShell("Inicia sesión para consultar la información académica de tu institución.");return;}
    if(!institutionId){renderShell("Selecciona una institución activa para consultar los registros académicos autorizados.");return;}
    root.innerHTML='<div class="sectionhead" style="margin-top:25px"><h3>Secretaría académica</h3><span>Operación académica institucional</span></div><section class="panel" style="padding:18px"><p style="margin:0;color:#53697b;font-size:13px">Consulta y acompaña los registros escolares, las vinculaciones y la documentación académica. Cada dato se obtiene de Supabase y respeta los permisos de tu cuenta.</p></section><div class="grid" id="ania-secretaria-metrics"><div class="panel" style="padding:18px">Consultando registros autorizados…</div></div><div class="sectionhead"><h3>Accesos de trabajo</h3><span>Según tus permisos institucionales</span></div><div class="modules">'+shortcuts.map(([view,title,description])=>'<button type="button" class="module" data-secretaria-view="'+view+'" style="text-align:left;cursor:pointer"><span class="moduleicon">↗</span><span><h4>'+esc(title)+'</h4><p>'+esc(description)+'</p></span></button>').join("")+'</div><p class="notice">ANIA es una plataforma exclusivamente académica. Este espacio no incluye pagos, cartera, facturación, contabilidad ni nómina.</p>';
    const metrics=root.querySelector("#ania-secretaria-metrics");
    const checks=[
      ["Estudiantes","ania_students",null,"Registros escolares de la institución"],
      ["Vinculaciones académicas","ania_enrollments",q=>q.eq("enrollment_status","active"),"Vinculaciones activas"],
      ["Documentos emitidos","ania_issued_documents",q=>q.eq("document_status","issued"),"Documentos vigentes emitidos"],
      ["Próximos eventos","ania_calendar_events",q=>q.gte("starts_at",new Date().toISOString()).neq("event_status","cancelled"),"Eventos futuros no cancelados"]
    ];
    const results=await Promise.all(checks.map(async ([label,table,configure,detail])=>{
      try{return {label,value:await count(table,institutionId,configure),detail};}
      catch(error){return {label,error:error.message||"Consulta no autorizada"};}
    }));
    if(!metrics.isConnected)return;
    metrics.innerHTML=results.map(x=>card(x.label,x.value??"—",x.detail,x.error)).join("");
    root.querySelectorAll("[data-secretaria-view]").forEach(button=>button.addEventListener("click",()=>{
      const target=document.querySelector('.navitem[data-view="'+button.dataset.secretariaView+'"]');
      if(target&&!target.disabled)target.click();
    }));
  }
  window.addEventListener("ania:view",event=>{if(event.detail?.view==="secretaria")render();});
  window.addEventListener("ania:authorization",()=>{if(document.querySelector('.navitem[data-view="secretaria"].active'))render();});
  window.addEventListener("ania:core:institution-context",()=>{if(document.querySelector('.navitem[data-view="secretaria"].active'))render();});
})();

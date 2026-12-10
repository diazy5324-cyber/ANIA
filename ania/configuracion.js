/* ANIA · configuración institucional
   Prototipo de interfaz. No guarda datos ni modifica Supabase. */
(() => {
  const host = document.getElementById("ania-workspace");
  if (!host) return;
  const escapeHtml = value => String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const sections = [
    {icon:"⌂",title:"Identidad institucional",desc:"Nombre oficial, código DANE, escudo, colores y datos de contacto."},
    {icon:"▦",title:"Estructura académica",desc:"Niveles, grados, grupos, jornadas, sedes y asignaturas."},
    {icon:"◷",title:"Año y periodos académicos",desc:"Calendario escolar, fechas de inicio y cierre, periodos y semanas."},
    {icon:"♙",title:"Equipo y responsables",desc:"Directivos, coordinadores y responsables con asignaciones verificadas."},
    {icon:"⌑",title:"Reglas institucionales",desc:"Escala de valoración, criterios de promoción y parámetros aprobados."},
    {icon:"▤",title:"Documentos y formatos",desc:"Plantillas, encabezados, firmas y documentos institucionales."}
  ];
  function render(){
    host.innerHTML = `
      <div class="sectionhead" style="margin-top:25px"><h3>Centro de configuración</h3><span>Administración institucional · ANIA</span></div>
      <div style="display:grid;grid-template-columns:minmax(0,1.35fr) minmax(260px,.65fr);gap:16px">
        <section class="panel" style="padding:22px">
          <div class="eyebrow">Perfil de la institución</div>
          <h3 style="margin:7px 0 5px;font-size:19px">Configura el espacio educativo</h3>
          <p style="margin:0 0 18px;color:#68798a;font-size:13px">La configuración se habilitará cuando la identidad institucional y los permisos del usuario estén validados en el servidor.</p>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:13px">
            <label style="font-size:12px;color:#53697b">Nombre oficial<input disabled placeholder="Pendiente de vincular institución" style="display:block;width:100%;margin-top:6px;padding:11px;border:1px solid #e4eaf0;border-radius:9px;background:#f7f9fb"></label>
            <label style="font-size:12px;color:#53697b">Código DANE<input disabled placeholder="—" style="display:block;width:100%;margin-top:6px;padding:11px;border:1px solid #e4eaf0;border-radius:9px;background:#f7f9fb"></label>
            <label style="font-size:12px;color:#53697b">Año lectivo<input disabled placeholder="Sin configurar" style="display:block;width:100%;margin-top:6px;padding:11px;border:1px solid #e4eaf0;border-radius:9px;background:#f7f9fb"></label>
            <label style="font-size:12px;color:#53697b">Periodos académicos<input disabled placeholder="Sin configurar" style="display:block;width:100%;margin-top:6px;padding:11px;border:1px solid #e4eaf0;border-radius:9px;background:#f7f9fb"></label>
          </div>
          <div style="margin-top:17px;padding:13px;border-radius:10px;background:#f3f7fa;color:#617487;font-size:12px">Los campos están deshabilitados intencionalmente: esta vista es un prototipo y todavía no tiene permiso de escritura.</div>
        </section>
        <aside class="panel" style="padding:20px;background:#f8fbfc;color:#182b3d">
          <div class="eyebrow">Estado de habilitación</div>
          <h3 style="margin:8px 0;font-size:18px">Preparación institucional</h3>
          <div style="display:grid;gap:13px;margin-top:16px">
            <div><strong style="font-size:12px">Identidad y sesión</strong><div style="color:#68798a;font-size:12px">Pendiente de configuración</div></div>
            <div><strong style="font-size:12px">Membresía institucional</strong><div style="color:#68798a;font-size:12px">Modelo seguro en diseño</div></div>
            <div><strong style="font-size:12px">Permisos y auditoría</strong><div style="color:#68798a;font-size:12px">No habilitados</div></div>
            <div><strong style="font-size:12px">Guardado de cambios</strong><div style="color:#68798a;font-size:12px">Bloqueado hasta pruebas RLS</div></div>
          </div>
        </aside>
      </div>
      <div class="sectionhead"><h3>Áreas de configuración</h3><span>Diseño funcional · sin escrituras</span></div>
      <div class="modules">${sections.map(s=>`<article class="module"><div class="moduleicon">${s.icon}</div><div><h4>${escapeHtml(s.title)}</h4><p>${escapeHtml(s.desc)}</p><span class="status">Pendiente de habilitar</span></div></article>`).join("")}</div>
      <div class="notice"><strong>Protección de datos:</strong> ANIA no permite configurar una institución desde el navegador hasta verificar la membresía, el rol y los permisos en Supabase. Ningún dato se ha guardado.</div>`;
  }
  window.addEventListener("ania:view", event => {
    if (event.detail?.view === "configuracion") render();
  });
})();

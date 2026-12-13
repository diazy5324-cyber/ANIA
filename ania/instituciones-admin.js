/* ANIA · consola de instituciones para administración de plataforma.
 * Las escrituras dependen de RLS (private.is_platform_admin); la UI no concede permisos.
 * Las instituciones nuevas quedan pendientes y no se crean usuarios ni membresías ficticias.
 */
(() => {
  const host = document.querySelector(".content");
  if (!host) return;
  const panel = document.createElement("section");
  panel.id = "ania-institution-admin";
  panel.className = "panel";
  panel.hidden = true;
  panel.style.cssText = "padding:20px;margin:18px 0;border-radius:16px";
  panel.innerHTML = `
    <div class="sectionhead" style="margin:0 0 8px"><h3>Administración de instituciones</h3><span id="ania-inst-admin-state">Acceso restringido</span></div>
    <p style="margin:0 0 16px;color:#68798a;font-size:13px">Registra instituciones educativas reales. Cada registro inicia en estado pendiente; la creación no genera matrículas, usuarios ni permisos automáticamente.</p>
    <form id="ania-inst-create" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:12px;align-items:end">
      <label style="display:grid;gap:6px;font-size:12px;color:#53697b">Razón social / nombre legal
        <input name="legal_name" maxlength="180" required autocomplete="organization" placeholder="Nombre legal de la institución">
      </label>
      <label style="display:grid;gap:6px;font-size:12px;color:#53697b">Nombre visible
        <input name="display_name" maxlength="120" required placeholder="Nombre con el que se identificará en ANIA">
      </label>
      <label style="display:grid;gap:6px;font-size:12px;color:#53697b">Código institucional (opcional)
        <input name="institution_code" maxlength="40" placeholder="Código oficial, si aplica">
      </label>
      <button type="submit" id="ania-inst-save" style="padding:12px 16px;border:0;border-radius:10px;background:#153a5b;color:white;font-weight:700;cursor:pointer">Registrar institución</button>
    </form>
    <p id="ania-inst-message" role="status" aria-live="polite" style="margin:12px 0;font-size:12px;color:#53697b"></p>
    <div class="sectionhead" style="margin:18px 0 10px"><h3>Instituciones registradas</h3><button id="ania-inst-refresh" type="button" style="padding:8px 12px;border:1px solid #dce5ec;border-radius:9px;background:#fff;color:#245b88">Actualizar</button></div>
    <div id="ania-inst-list" style="display:grid;gap:9px"></div>
    <p style="margin:14px 0 0;color:#8795a2;font-size:11px">La autorización real se valida en PostgreSQL mediante RLS. La cuenta administradora de plataforma puede consultar y registrar instituciones; la asignación de administradores institucionales se realiza mediante invitación verificada.</p>
  `;
  host.appendChild(panel);
  const form = panel.querySelector("#ania-inst-create");
  const save = panel.querySelector("#ania-inst-save");
  const message = panel.querySelector("#ania-inst-message");
  const list = panel.querySelector("#ania-inst-list");
  const state = panel.querySelector("#ania-inst-admin-state");
  const refresh = panel.querySelector("#ania-inst-refresh");
  let visible = false;
  let busy = false;
  const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, ch => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[ch]));
  const isAdmin = () => {
    const auth = window.ANIA_AUTH_CONTEXT;
    return Boolean(auth?.ready && auth?.user && (auth.globalRoles || []).includes("platform_admin"));
  };
  const say = (text, bad = false) => { message.textContent = text; message.style.color = bad ? "#a33b35" : "#53697b"; };
  const client = () => window.ANIA_SUPABASE || null;
  function renderRows(rows) {
    if (!rows.length) { list.innerHTML = '<div class="notice">Aún no hay instituciones registradas.</div>'; return; }
    list.innerHTML = rows.map(row => `
      <article style="display:flex;justify-content:space-between;gap:12px;align-items:center;flex-wrap:wrap;padding:13px 15px;border:1px solid #e1e9ef;border-radius:12px;background:#fbfdff">
        <div><strong style="display:block;color:#193b59">${escapeHTML(row.display_name)}</strong><span style="font-size:12px;color:#68798a">${escapeHTML(row.legal_name)}</span><span style="display:block;font-size:11px;color:#8795a2;margin-top:4px">${row.institution_code ? "Código: "+escapeHTML(row.institution_code)+" · " : ""}Creada: ${new Date(row.created_at).toLocaleDateString("es-CO")}</span></div>
        <span style="font-size:11px;font-weight:700;padding:6px 10px;border-radius:20px;background:${row.status==="active"?"#e8f6ef":row.status==="suspended"?"#fff0ed":"#fff6df"};color:${row.status==="active"?"#17643b":row.status==="suspended"?"#a33b35":"#8a6513"}">${escapeHTML(row.status)}</span>
      </article>`).join("");
  }
  async function load() {
    const db = client();
    if (!isAdmin() || !db) { list.innerHTML = ""; return; }
    refresh.disabled = true;
    try {
      const { data, error } = await db.from("ania_institutions").select("id,legal_name,display_name,institution_code,status,created_at").order("created_at", { ascending: false }).limit(100);
      if (error) throw error;
      renderRows(data || []);
      state.textContent = (data || []).length + " registros";
    } catch (error) {
      say(error?.message || "No se pudo consultar el directorio institucional.", true);
    } finally { refresh.disabled = false; }
  }
  async function show() {
    visible = true;
    panel.hidden = false;
    if (!isAdmin()) {
      form.hidden = true;
      state.textContent = "Acceso restringido";
      list.innerHTML = '<div class="notice">Inicia sesión con una cuenta que tenga el rol de administrador de plataforma.</div>';
      return;
    }
    form.hidden = true;
    state.textContent = "Consulta y auditoría";
    say("El Administrador general consulta el directorio y supervisa los estados. El registro y la edición de instituciones se habilitarán en una etapa posterior.");
    await load();
  }
  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (busy) return;
    if (!isAdmin()) { say("No tienes autorización para registrar instituciones.", true); return; }
    const db = client();
    if (!db) { say("La conexión con Supabase no está disponible.", true); return; }
    const values = new FormData(form);
    const legalName = String(values.get("legal_name") || "").trim();
    const displayName = String(values.get("display_name") || "").trim();
    const code = String(values.get("institution_code") || "").trim();
    if (!legalName || !displayName) { say("Completa el nombre legal y el nombre visible.", true); return; }
    busy = true; save.disabled = true; say("Registrando institución…");
    try {
      const payload = { legal_name: legalName, display_name: displayName, institution_code: code || null, country_code: "CO", timezone: "America/Bogota", status: "pending" };
      const { error } = await db.from("ania_institutions").insert(payload);
      if (error) throw error;
      form.reset();
      say("Institución registrada en estado pendiente. Ahora debe completarse su revisión y asignarse su administrador mediante invitación verificada.");
      await load();
    } catch (error) {
      const raw = String(error?.message || "");
      say(/duplicate|unique/i.test(raw) ? "Ya existe una institución con ese código para Colombia." : (raw || "No fue posible registrar la institución. Verifica la autorización y vuelve a intentar."), true);
    } finally { busy = false; save.disabled = false; }
  });
  refresh.addEventListener("click", load);
  window.addEventListener("ania:view", event => {
    const active = event.detail?.view === "instituciones";
    if (active) show();
    else { visible = false; panel.hidden = true; }
  });
  window.addEventListener("ania:authorization", () => { if (visible) show(); });
})();

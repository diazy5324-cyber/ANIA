/* ANIA · directorio institucional.
 * Consulta únicamente instituciones activas visibles para la sesión autenticada.
 * La autorización y el alcance de filas dependen de RLS; no expone datos escolares.
 */
(() => {
  const host = document.getElementById("ania-workspace");
  if (!host) return;

  const panel = document.createElement("section");
  panel.id = "ania-institutions";
  panel.className = "panel";
  panel.hidden = true;
  panel.style.cssText = "padding:20px;margin-top:16px";
  panel.innerHTML = `
    <div class="sectionhead" style="margin:0 0 14px">
      <div><div class="eyebrow">Directorio institucional</div><h3 style="margin:4px 0">Instituciones educativas</h3></div>
      <button id="ania-directory-refresh" type="button" style="padding:9px 13px;border:1px solid #dce5ec;background:#fff;color:#245b88">Actualizar</button>
    </div>
    <form id="ania-directory-form" style="display:flex;gap:9px;flex-wrap:wrap;margin-bottom:12px">
      <input id="ania-directory-query" type="search" maxlength="100" placeholder="Buscar por nombre o código institucional" aria-label="Buscar institución" style="flex:1;min-width:190px">
      <button type="submit" style="padding:10px 16px;border:0;background:#153a5b;color:#fff;font-weight:700">Buscar</button>
      <button id="ania-directory-clear" type="button" style="padding:10px 14px;border:1px solid #dce5ec;background:#fff;color:#245b88">Limpiar</button>
    </form>
    <p id="ania-directory-message" role="status" aria-live="polite" style="font-size:12px;color:#68798a"></p>
    <div id="ania-directory-results" class="modules" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr))"></div>
    <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin-top:16px">
      <button id="ania-directory-prev" type="button" disabled style="padding:8px 12px;border:1px solid #dce5ec;background:#fff">Anterior</button>
      <span id="ania-directory-page" style="font-size:12px;color:#68798a">Página 1</span>
      <button id="ania-directory-next" type="button" disabled style="padding:8px 12px;border:1px solid #dce5ec;background:#fff">Siguiente</button>
    </div>
    <p style="font-size:11px;color:#8795a2;margin:14px 0 0">El directorio muestra solo instituciones activas que tu cuenta está autorizada a consultar. Los expedientes, matrículas y datos personales no se exponen aquí.</p>
  `;
  host.insertAdjacentElement("afterend", panel);

  const form = panel.querySelector("#ania-directory-form");
  const input = panel.querySelector("#ania-directory-query");
  const results = panel.querySelector("#ania-directory-results");
  const message = panel.querySelector("#ania-directory-message");
  const count = panel.querySelector("#ania-directory-page");
  const prev = panel.querySelector("#ania-directory-prev");
  const next = panel.querySelector("#ania-directory-next");
  const refresh = panel.querySelector("#ania-directory-refresh");
  let page = 0, term = "", loading = false, hasNext = false, visible = false;
  const pageSize = 20;
  const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, ch => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
  }[ch]));
  const say = (value, bad = false) => {
    message.textContent = value;
    message.style.color = bad ? "#a33b35" : "#68798a";
  };
  function setBusy(value) {
    loading = value;
    form.querySelector('button[type="submit"]').disabled = value;
    refresh.disabled = value;
    prev.disabled = value || page === 0;
    next.disabled = value || !hasNext;
  }
  async function load() {
    if (!visible || loading) return;
    const auth = window.ANIA_AUTH_CONTEXT;
    const client = window.ANIA_SUPABASE;
    if (!auth?.ready) { say("Verificando sesión y permisos…"); return; }
    if (!auth.user) {
      results.innerHTML = "";
      say("Inicia sesión para consultar las instituciones disponibles para tu cuenta.", true);
      setBusy(false);
      return;
    }
    if (auth.error) {
      results.innerHTML = "";
      say("No fue posible validar tus permisos. El directorio permanece protegido.", true);
      setBusy(false);
      return;
    }
    if (!client) { say("La conexión institucional no está disponible. Recarga la plataforma.", true); return; }

    setBusy(true);
    say("Consultando instituciones autorizadas…");
    results.innerHTML = "";
    try {
      let query = client.from("ania_institutions")
        .select("id,display_name,legal_name,institution_code,status", { count: "exact" })
        .eq("status", "active")
        .order("display_name", { ascending: true })
        .range(page * pageSize, (page + 1) * pageSize - 1);
      if (term) {
        const safe = term.replace(/[,%()_*]/g, " ").replace(/\s+/g, " ").trim().slice(0, 100);
        if (safe) query = query.or("display_name.ilike.%" + safe + "%,institution_code.ilike.%" + safe + "%");
      }
      const { data, error, count: total } = await query;
      if (error) throw error;
      const rows = data || [];
      hasNext = rows.length === pageSize;
      count.textContent = "Página " + (page + 1) + (typeof total === "number" ? " · " + total.toLocaleString("es-CO") + " visibles" : "");
      if (!rows.length) {
        say("No hay instituciones activas visibles para tu cuenta con ese criterio.");
      } else {
        say("Se muestran " + rows.length + " instituciones autorizadas.");
        results.innerHTML = rows.map(row => `
          <article class="module" style="cursor:default">
            <div class="moduleicon">⌂</div>
            <div>
              <h4>${escapeHTML(row.display_name)}</h4>
              <p>${escapeHTML(row.legal_name || "Nombre legal no disponible")}</p>
              <p style="margin-top:5px">Código: ${escapeHTML(row.institution_code || "No registrado")}</p>
              <span class="status">Institución activa</span>
              <button type="button" data-enter-institution="${escapeHTML(row.id)}" style="display:block;margin-top:12px;padding:10px 14px;border:0;border-radius:9px;background:#153a5b;color:#fff;font-weight:750;cursor:pointer">Entrar a PROASECH →</button>
            </div>
          </article>`).join("");
        results.querySelectorAll("[data-enter-institution]").forEach(button => button.addEventListener("click", () => {
          const institutionId = button.getAttribute("data-enter-institution");
          try {
            const context = window.ANIA_CORE?.context;
            if (!context?.select) throw new Error("No está disponible el selector institucional. Recarga ANIA.");
            context.select(institutionId);
            try { const userId = window.ANIA_AUTH_CONTEXT?.user?.id; if (userId) sessionStorage.setItem("ania-active-institution:" + userId, institutionId); } catch (_) {}
            say("PROASECH seleccionada. Abriendo el panel institucional…");
            const home = document.querySelector('[data-view="inicio"]');
            if (home) home.click();
            else { const menu = document.querySelector('[data-view="secretaria"]'); if (menu) menu.click(); }
          } catch (error) { say(error?.message || "No fue posible abrir la institución.", true); }
        }));
      }
    } catch (error) {
      results.innerHTML = "";
      say("No fue posible consultar el directorio institucional. " + (error?.message || "Intenta nuevamente."), true);
    } finally {
      setBusy(false);
    }
  }
  form.addEventListener("submit", event => {
    event.preventDefault();
    term = input.value.trim().slice(0, 100);
    page = 0;
    load();
  });
  panel.querySelector("#ania-directory-clear").addEventListener("click", () => {
    input.value = ""; term = ""; page = 0; load();
  });
  prev.addEventListener("click", () => { if (page > 0 && !loading) { page--; load(); } });
  next.addEventListener("click", () => { if (hasNext && !loading) { page++; load(); } });
  refresh.addEventListener("click", () => load());
  window.addEventListener("ania:view", event => {
    visible = event.detail?.view === "instituciones";
    panel.hidden = !visible;
    if (visible) load();
  });
  window.addEventListener("ania:authorization", () => { if (visible) load(); });
})();

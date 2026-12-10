/* ANIA · selector de institución activa.
 * Solo permite elegir instituciones incluidas en el contexto autorizado por Auth.
 * La selección mejora el contexto de interfaz; RLS sigue validando cada consulta.
 */
(() => {
  const topbar = document.querySelector(".topbar");
  const user = topbar?.querySelector(".user");
  const core = () => window.ANIA_CORE?.context;
  if (!topbar || !user || !core()) return;

  const wrap = document.createElement("label");
  wrap.id = "ania-institution-switcher";
  wrap.style.cssText = "display:flex;align-items:center;gap:8px;min-width:0;margin:0 16px 0 auto;color:#667b8d;font-size:11px";
  wrap.innerHTML = `
    <span aria-hidden="true" style="color:#2b8990;font-size:16px">⌂</span>
    <span class="ania-institution-caption" style="white-space:nowrap">Institución activa</span>
    <select id="ania-active-institution" aria-label="Seleccionar institución activa" style="max-width:min(30vw,260px);min-width:120px;padding:8px 10px;border:1px solid #dce8ec;border-radius:10px;background:#fff;color:#25445c;font:inherit;font-weight:650">
      <option value="">Sin institución</option>
    </select>
  `;
  topbar.insertBefore(wrap, user);
  const select = wrap.querySelector("select");
  const caption = wrap.querySelector(".ania-institution-caption");

  function render() {
    const snapshot = core()?.getSnapshot?.();
    if (!snapshot) { wrap.hidden = true; return; }
    const institutions = Array.isArray(snapshot.institutions) ? snapshot.institutions : [];
    const memberships = Array.isArray(snapshot.memberships) ? snapshot.memberships : [];
    const allowed = new Set(memberships.map(item => item.institution_id));
    const isPlatformAdmin = Boolean(snapshot.isPlatformAdmin);
    const visible = institutions.filter(item => isPlatformAdmin || allowed.has(item.id));
    const previous = snapshot.activeInstitutionId || "";
    if (!previous && snapshot.userId) {
      try {
        const saved = sessionStorage.getItem("ania-active-institution:" + snapshot.userId);
        if (saved && visible.some(item => item.id === saved)) {
          core().select(saved);
          return;
        }
      } catch (_) {}
    }
    select.replaceChildren();

    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = visible.length ? "Selecciona institución" : "Sin institución asignada";
    select.append(placeholder);

    for (const institution of visible) {
      const option = document.createElement("option");
      option.value = institution.id;
      option.textContent = institution.display_name || institution.legal_name || "Institución";
      select.append(option);
    }
    select.value = previous;
    select.disabled = visible.length < 2;
    wrap.hidden = !snapshot.userId;
    caption.textContent = visible.length > 1 ? "Cambiar institución" : "Institución activa";
    select.title = visible.length
      ? "El contexto activo se limita a instituciones autorizadas para esta cuenta."
      : "Esta cuenta todavía no tiene instituciones vinculadas.";
    if (visible.length === 1 && !snapshot.activeInstitutionId) {
      try { core().select(visible[0].id); } catch (_) {}
    }
  }

  select.addEventListener("change", () => {
    const id = select.value;
    if (!id) return;
    try {
      core().select(id);
      try {
        const userId = window.ANIA_AUTH_CONTEXT?.user?.id;
        if (userId) sessionStorage.setItem("ania-active-institution:" + userId, id);
      } catch (_) {}
      const status = window.ANIA_AUTH_CONTEXT;
      if (status) status.error = null;
    } catch (error) {
      render();
      const crumb = topbar.querySelector(".crumb");
      if (crumb) crumb.textContent = error?.message || "No fue posible cambiar la institución.";
    }
  });

  window.addEventListener("ania:authorization", render);
  window.addEventListener("ania:core:institution-context", render);
  window.addEventListener("resize", () => {
    if (window.matchMedia("(max-width: 720px)").matches) {
      wrap.style.marginLeft = "auto";
      wrap.style.marginRight = "8px";
      caption.hidden = true;
      select.style.maxWidth = "min(42vw,190px)";
    } else {
      wrap.style.marginLeft = "auto";
      wrap.style.marginRight = "16px";
      caption.hidden = false;
      select.style.maxWidth = "min(30vw,260px)";
    }
  });
  render();
  window.dispatchEvent(new Event("resize"));
})();

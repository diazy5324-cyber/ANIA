/* ANIA · barrera de navegación visual. RLS sigue siendo la protección real de los datos. */
(() => {
  const roleAccess = {
    instituciones: ["platform_admin", "institution_admin"],
    "solicitudes-institucionales": ["platform_admin"],
    "registro-rector": ["platform_admin"],
    secretaria: ["platform_admin", "institution_admin", "academic_coordinator", "administrative_staff"],
    "cierre-academico": ["platform_admin", "institution_admin", "academic_coordinator", "administrative_staff"],
    inicio: ["platform_admin", "institution_admin", "academic_coordinator", "administrative_staff", "teacher", "student"],
    boletines: ["platform_admin", "institution_admin", "academic_coordinator", "teacher", "student"],
    portafolio: ["platform_admin", "institution_admin", "academic_coordinator", "teacher", "student"],
    progreso: ["platform_admin", "institution_admin", "academic_coordinator", "teacher", "student"],
    documentos: ["platform_admin", "institution_admin", "academic_coordinator", "administrative_staff", "student"],
    reconocimientos: ["platform_admin", "institution_admin", "academic_coordinator", "administrative_staff"],
    configuracion: ["platform_admin", "institution_admin"],
    usuarios: ["platform_admin", "institution_admin"],
    "acompanamiento-docente": ["platform_admin", "institution_admin", "academic_coordinator"],
    "espacios-academicos": ["platform_admin", "institution_admin", "academic_coordinator", "teacher", "student"],
    "revision-hojas": ["platform_admin", "institution_admin", "academic_coordinator", "teacher"],
    "clases-virtuales": ["platform_admin", "institution_admin", "academic_coordinator", "teacher", "student"],
    "aula-ingles": ["platform_admin", "institution_admin", "academic_coordinator", "teacher", "student"],
    estructura: ["platform_admin", "institution_admin", "academic_coordinator"],
    planeacion: ["platform_admin", "institution_admin", "academic_coordinator", "teacher"],
    asistencia: ["platform_admin", "institution_admin", "academic_coordinator", "teacher"],
    "clases-virtuales": ["platform_admin", "institution_admin", "academic_coordinator", "teacher"],
    "aula-ingles": ["platform_admin", "institution_admin", "academic_coordinator", "teacher", "student"],
    cobertura: ["platform_admin", "institution_admin", "academic_coordinator", "teacher"],
    "acompanamiento-docente": ["platform_admin", "institution_admin", "academic_coordinator"],
    mejoramiento: ["platform_admin", "institution_admin", "academic_coordinator", "teacher"],
    tutorias: ["platform_admin", "institution_admin", "academic_coordinator", "administrative_staff", "teacher", "student"],
    guias: ["platform_admin", "institution_admin", "academic_coordinator", "teacher", "student"],
    instrumentos: ["platform_admin", "institution_admin", "academic_coordinator", "teacher"],
    alertas: ["platform_admin", "institution_admin", "academic_coordinator", "teacher"],
    carnes: ["platform_admin", "institution_admin", "academic_coordinator", "administrative_staff"],
    reconocimientos: ["platform_admin", "institution_admin", "academic_coordinator", "administrative_staff"],
    horarios: ["platform_admin", "institution_admin", "academic_coordinator", "teacher", "student"],
    academico: ["platform_admin", "institution_admin", "academic_coordinator", "teacher"],
    evaluacion: ["platform_admin", "institution_admin", "academic_coordinator", "teacher"],
    competencias: ["platform_admin", "institution_admin", "academic_coordinator", "teacher"],
    preguntas: ["platform_admin", "institution_admin", "academic_coordinator", "teacher"],
    simulacros: ["platform_admin", "institution_admin", "academic_coordinator", "teacher"],
    "revision-hojas": ["platform_admin", "institution_admin", "academic_coordinator", "teacher"],
    "solicitudes-docentes": ["platform_admin", "institution_admin", "administrative_staff"],
    docentes: ["platform_admin", "institution_admin", "academic_coordinator", "administrative_staff"],
    estudiantes: ["platform_admin", "institution_admin", "academic_coordinator", "administrative_staff", "teacher", "student"],
    vinculos: ["platform_admin", "institution_admin", "administrative_staff"],
    "mi-espacio": ["student"],
    "plan-estudio": ["student"],
    recursos: ["platform_admin", "institution_admin", "academic_coordinator", "teacher", "student"],
    laboratorios: ["platform_admin", "institution_admin", "academic_coordinator", "teacher", "student"],
    "espacios-academicos": ["platform_admin", "institution_admin", "academic_coordinator", "teacher", "student"],
    actividades: ["platform_admin", "institution_admin", "academic_coordinator", "teacher", "student"],
    seguimiento: ["platform_admin", "institution_admin", "academic_coordinator", "teacher"],
    mensajeria: ["platform_admin", "institution_admin", "academic_coordinator", "administrative_staff", "teacher", "student"],
    comunicados: ["platform_admin", "institution_admin", "academic_coordinator", "administrative_staff", "teacher", "student"],
    novedades: ["platform_admin", "institution_admin", "academic_coordinator", "administrative_staff", "teacher", "student"],
    calendario: ["platform_admin", "institution_admin", "academic_coordinator", "administrative_staff", "teacher", "student"],
    informes: ["platform_admin", "institution_admin", "academic_coordinator", "teacher"]
  };
  let auth = { user: null, roles: [], ready: false, error: null };
  const nav = document.querySelectorAll(".navitem");
  const notice = (message) => {
    let box = document.getElementById("ania-route-notice");
    if (!box) {
      box = document.createElement("div");
      box.id = "ania-route-notice";
      box.className = "notice";
      const content = document.querySelector(".content");
      content?.prepend(box);
    }
    box.textContent = message;
  };
  function permitted(view) {
    if (!roleAccess[view]) return false;
    if (!auth.ready || !auth.user) return false;
    if (auth.error) return false;
    const allRoles = [...new Set([...(auth.roles || []), ...(auth.globalRoles || [])])];
    const effectiveRoles = allRoles.flatMap(role => role === "rector" ? ["rector", "institution_admin"] : [role]);
    return effectiveRoles.some(role => roleAccess[view].includes(role));
  }
  document.addEventListener("click", event => {
    const button = event.target.closest(".navitem[data-view]");
    if (!button) return;
    const view = button.dataset.view;
    if (!permitted(view)) {
      notice(!auth.user
        ? "Estás explorando este módulo en modo de vista. Inicia sesión y activa tu cuenta para acceder a sus datos y funciones."
        : auth.error || "Puedes explorar este módulo, pero necesitas un rol institucional activo para consultar datos o ejecutar acciones. Solicita autorización al administrador.");
    }
  }, true);
  function apply() {
    nav.forEach(button => {
      const view = button.dataset.view;
      const allowed = permitted(view);
      button.disabled = false;
      button.removeAttribute("aria-disabled");
      button.title = allowed ? "" : "Vista disponible; los datos y acciones requieren sesión y rol autorizado";
      button.style.opacity = "1";
      button.style.cursor = "pointer";
    });
    const picker = document.getElementById("ania-role");
    if (picker?.closest("label")) picker.closest("label").hidden = true;
    if (auth.user && auth.ready && !auth.error && auth.roles.length) {
      const labels = {
        platform_admin: "Administrador de plataforma",
        institution_admin: "Rector",
        rector: "Rector",
        academic_coordinator: "Coordinación académica",
        administrative_staff: "Secretaría",
        teacher: "Docente",
        student: "Estudiante",      };
      const small = document.querySelector(".user small");
      if (small) small.textContent = auth.roles.map(r => labels[r] || r).join(" · ");
    }
  }
  window.addEventListener("ania:authorization", event => {
    auth = event.detail || auth;
    apply();
  });
  window.addEventListener("ania:core:institution-context", event => {
    const ctx = event.detail || {};
    auth = { ...auth, roles: ctx.activeRoles || [], ready: Boolean(ctx.ready), error: null };
    apply();
  });
  apply();
})();

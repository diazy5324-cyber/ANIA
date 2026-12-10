/* Registro declarativo de módulos ANIA.
 * El estado describe la madurez real del código; no habilita permisos.
 */
(() => {
  const definitions = [
    { id:"dashboard", title:"Tablero institucional", version:"0.1.0", entrypoint:"inicio.js", maturity:"connected-read", dataSource:"Indicadores agregados de Supabase + RLS" },
    { id:"report-cards", title:"Boletín académico", version:"0.1.0", entrypoint:"boletines.js", maturity:"connected-read", dataSource:"Resultados ponderados + asistencia acumulada + RLS" },
    { id:"documents", title:"Documentos y constancias", version:"0.1.0", entrypoint:"documentos.js", maturity:"connected-workflow", dataSource:"RPC de emisión numerada + RLS + revocación auditada" },
    { id:"student-id-cards", title:"Carnés estudiantiles", version:"0.1.0", entrypoint:"carnes-estudiantiles.js", maturity:"connected-print", dataSource:"Vinculaciones académicas activas + fichas de estudiante + RLS" },
    { id:"student-recognitions", title:"Reconocimientos y menciones", version:"0.1.0", entrypoint:"reconocimientos.js", maturity:"connected-print-audited", dataSource:"Vinculaciones académicas + estudiantes + emisión y revocación auditadas + RLS" },
    { id:"secretariat", title:"Secretaría académica", version:"0.1.0", entrypoint:"secretaria.js", maturity:"connected-read-shortcuts", dataSource:"Registros escolares, vinculaciones, documentos y calendario; consultas sujetas a RLS" },
    { id:"academic-year-transition", title:"Cierre y transición del año académico", version:"0.1.0", entrypoint:"cierre-academico.js", maturity:"connected-review-draft", dataSource:"Años académicos + matrículas académicas + decisiones revisables; RLS institucional; no aplica promociones ni cierra periodos automáticamente" },
    { id:"identity", title:"Identidad y sesión", version:"0.1.0", entrypoint:"auth.js", maturity:"foundation", dataSource:"Supabase Auth" },
    { id:"institution-context", title:"Selector de institución activa", version:"0.1.0", entrypoint:"institution-switcher.js", maturity:"authorized-context-switcher", dataSource:"Membresías y roles activos validados por Auth + RLS" },
    { id:"offline-core", title:"Operación sin conexión", version:"0.1.0", entrypoint:"offline.js", maturity:"foundation", dataSource:"Service Worker + IndexedDB cifrado + sincronización RLS" },
    { id:"institution-admin", title:"Administración institucional", version:"0.1.0", entrypoint:"configuracion.js", maturity:"connected-crud", dataSource:"Supabase" },
    { id:"institution-directory", title:"Directorio institucional", version:"0.1.0", entrypoint:"instituciones.js", maturity:"connected-read-paginated", dataSource:"Instituciones activas visibles por sesión + RLS; sin exposición de expedientes escolares" },
    { id:"academic-structure", title:"Estructura académica", version:"0.1.0", entrypoint:"estructura-academica.js", maturity:"connected-crud", dataSource:"Supabase + RLS" },
    { id:"teacher-assignments", title:"Docentes y asignaciones", version:"0.1.0", entrypoint:"docentes-asignaciones.js", maturity:"connected-crud", dataSource:"Supabase + RLS" },
    { id:"students-enrollment", title:"Estudiantes y vinculación académica", version:"0.1.0", entrypoint:"estudiantes.js", maturity:"connected-crud", dataSource:"Supabase + RLS" },
    { id:"student-account-link", title:"Vinculación de cuentas estudiantiles", version:"0.1.0", entrypoint:"vinculos-estudiantes.js", maturity:"connected-crud", dataSource:"Supabase Auth + RLS + verificación institucional" },
    { id:"student-portal", title:"Espacio personal del estudiante", version:"0.1.0", entrypoint:"mi-espacio.js", maturity:"connected-workflow", dataSource:"Supabase + RLS + vínculo verificado + simulacros con scoring servidor" },
    { id:"student-study-plan", title:"Plan personal de estudio", version:"0.1.0", entrypoint:"plan-estudio.js", maturity:"connected-workflow", dataSource:"Metas por vinculación académica activa + RLS estudiante/guardian/docente según alcance" },
    { id:"guardian-family", title:"Acudientes y familia", version:"0.1.0", entrypoint:"acudientes.js", maturity:"connected-crud", dataSource:"Supabase + RLS" },
    { id:"user-management", title:"Usuarios y permisos", version:"0.1.0", entrypoint:"usuarios.js", maturity:"connected-crud", dataSource:"Supabase Auth + Edge Functions + RLS" },
    { id:"academic-management", title:"Gestión académica y planes de área", version:"0.3.0", entrypoint:"gestion-academica.js", maturity:"connected-crud", dataSource:"Supabase + RLS + Edge Functions" },
    { id:"lesson-planning", title:"Planeación de clases", version:"0.1.0", entrypoint:"planeacion-clases.js", maturity:"connected-guided-planning-curriculum-resources-offline-queue", dataSource:"Supabase + RLS + unidades curriculares + biblioteca publicada + caché cifrada + cola idempotente" },
    { id:"attendance", title:"Asistencia", version:"0.1.0", entrypoint:"asistencia.js", maturity:"connected-crud", dataSource:"Supabase + RLS" },
    { id:"timetable", title:"Horarios institucionales", version:"0.1.0", entrypoint:"horarios.js", maturity:"connected-crud-proposal-generator", dataSource:"Supabase + RLS + prevención de cruces SQL + propuesta local basada en cargas semanales" },
    { id:"virtual-classrooms", title:"Clases virtuales y reuniones", version:"0.1.0", entrypoint:"clases-virtuales.js", maturity:"connected-workflow", dataSource:"Supabase + RLS por asignación + enlaces HTTPS privados" },
    { id:"english-live-classroom", title:"Aula virtual de inglés en directo", version:"0.1.0", entrypoint:"aula-ingles.js", maturity:"livekit-sfu-integration-pending-provider-credentials", dataSource:"Supabase Edge Function + LiveKit SFU + permisos por membresía, asignación y matrícula" },
    { id:"curriculum-coverage", title:"Cobertura curricular", version:"0.1.0", entrypoint:"cobertura-curricular.js", maturity:"connected-read", dataSource:"Planes de área + unidades + clases completadas + RLS" },
    { id:"teacher-accompaniment", title:"Acompañamiento a la práctica docente", version:"0.1.0", entrypoint:"acompanamiento-docente.js", maturity:"connected-read", dataSource:"Asignaciones activas + planeaciones + planes de área + perfiles permitidos por RLS; panel formativo sin ranking" },
    { id:"improvement-plans", title:"Planes de mejoramiento", version:"0.1.0", entrypoint:"planes-mejoramiento.js", maturity:"connected-workflow", dataSource:"Vinculaciones académicas + asignaciones + RLS institucional/asignación" },
    { id:"academic-tutoring", title:"Tutorías y acompañamiento académico", version:"0.1.0", entrypoint:"tutorias.js", maturity:"connected-workflow", dataSource:"Supabase + RLS por asignación, institución, estudiante vinculado y acudiente verificado" },
    { id:"learning-guides", title:"Constructor de guías y talleres", version:"0.1.0", entrypoint:"guias-aprendizaje.js", maturity:"connected-workflow-print", dataSource:"Supabase + RLS por asignación + publicación para estudiantes vinculados + competencias" },
    { id:"learning-activities", title:"Actividades y entregas", version:"0.1.0", entrypoint:"actividades.js", maturity:"connected-workflow-offline-queue", dataSource:"Supabase + RLS + validación de plazos y calificaciones SQL + cola cifrada local" },
    { id:"student-follow-up", title:"Observador y seguimiento", version:"0.1.0", entrypoint:"seguimiento.js", maturity:"connected-observation-competency-link-follow-up-workflow", dataSource:"Supabase + RLS + seguimiento por asignación + vínculo opcional a competencia + visibilidad de acudiente verificado" },
    { id:"private-messaging", title:"Mensajería privada académica", version:"0.1.0", entrypoint:"mensajeria.js", maturity:"connected-direct-messaging", dataSource:"Supabase + RPC de directorio mínimo + RLS por participantes e institución" },
    { id:"communications", title:"Comunicados institucionales", version:"0.1.0", entrypoint:"comunicados.js", maturity:"connected-workflow", dataSource:"Supabase + RLS por institución/grupo + confirmación de lectura" },
    { id:"academic-updates", title:"Centro de novedades académicas", version:"0.1.0", entrypoint:"novedades.js", maturity:"connected-read-receipts", dataSource:"Comunicados publicados + lecturas personales + eventos publicados; RLS por institución, grupo, estudiante y acudiente verificado" },
    { id:"calendar", title:"Calendario académico", version:"0.1.0", entrypoint:"calendario.js", maturity:"connected-crud", dataSource:"Supabase + RLS por institución/grupo" },
    { id:"evaluation", title:"Centro integral de evaluación", version:"0.2.0", entrypoint:"evaluaciones.js", maturity:"connected-workflow", dataSource:"Evaluaciones diagnósticas, por periodo, talleres y recuperaciones + resultados + RLS + validación SQL" },
    { id:"question-bank", title:"Banco de preguntas", version:"0.1.0", entrypoint:"banco-preguntas.js", maturity:"connected-crud", dataSource:"Supabase + RLS + RPC transaccional" },
    { id:"mock-exams", title:"Simulacros", version:"0.1.0", entrypoint:"simulacros.js", maturity:"connected-crud", dataSource:"Supabase + RLS + validación SQL" },
    { id:"printable-assessments", title:"Instrumentos imprimibles", version:"0.1.0", entrypoint:"instrumentos-imprimibles.js", maturity:"connected-print", dataSource:"Simulacros publicados + preguntas publicadas; sin acceso a claves" },
    { id:"answer-sheet-review", title:"Revisión de hojas de respuesta", version:"0.1.0", entrypoint:"revision-hojas.js", maturity:"connected-private-storage-review", dataSource:"Supabase Storage privado + RLS por institución/asignación + revisión manual docente" },
    { id:"reports", title:"Informes académicos", version:"0.1.0", entrypoint:"informes.js", maturity:"connected-read", dataSource:"Agregados de Supabase + RLS" },
    { id:"early-warning", title:"Alertas tempranas", version:"0.1.0", entrypoint:"alertas-tempranas.js", maturity:"connected-read", dataSource:"Vinculación académica + asistencia + resultados agregados con RLS" },
    { id:"learning-resources", title:"Recursos y aula virtual", version:"0.1.0", entrypoint:"recursos.js", maturity:"connected-storage-curriculum-search", dataSource:"Supabase Storage privado + RLS + tema, palabras clave, etiquetas, competencias y unidades curriculares" },
    { id:"virtual-laboratories", title:"Laboratorios virtuales interactivos", version:"0.1.0", entrypoint:"laboratorios.js", maturity:"interactive-local-simulation-catalog", dataSource:"Catálogo didáctico por grado + motor de simulación en navegador; sin datos institucionales ni sustancias reales" },
    { id:"academic-experience-campus", title:"Centro de experiencias académicas", version:"0.1.0", entrypoint:"espacios-academicos.js", maturity:"interactive-local-experience-catalog-3d-demo", dataSource:"Catálogo local de 18 salas especializadas; ambientes 3D demostrativos y retos sin persistencia académica" },
    { id:"academic-portfolio", title:"Portafolio e historial académico", version:"0.1.0", entrypoint:"portafolio-academico.js", maturity:"connected-portfolio-competency-evidence-rubric-history", dataSource:"Supabase + RLS + resultados + evidencias de competencias + calificación por rúbricas + asistencia + actividades + observaciones + reconocimientos" },
    { id:"academic-progress", title:"Progreso académico por asignatura", version:"0.1.0", entrypoint:"progreso-academico.js", maturity:"connected-read", dataSource:"Resultados normalizados contra puntaje máximo + asistencia + RLS" },
    { id:"competency-assessment", title:"Rúbricas y evaluación por competencias", version:"0.1.0", entrypoint:"evaluacion-competencias.js", maturity:"connected-crud", dataSource:"Supabase + RLS + asignaciones docentes + criterios ponderados" },
    { id:"rubric-grading", title:"Calificación individual mediante rúbricas", version:"0.1.0", entrypoint:"calificacion-rubricas.js", maturity:"connected-grading-workflow", dataSource:"Evaluaciones publicadas + rúbricas publicadas + grupos asignados + resultados por criterio + RLS" }
  ];
  for (const definition of definitions) {
    try { window.ANIA_CORE.modules.register(definition); }
    catch (error) { console.error("ANIA module registry:", definition.id, error); }
  }
})();

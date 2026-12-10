## Alcance del producto — decisión vigente

ANIA es exclusivamente académica. La vinculación de estudiantes a grupos/años es un vínculo de contexto académico, no una matrícula financiera. No se implementarán pagos, cobros, pensiones, cartera, facturación, contabilidad, nómina ni procesos comerciales. Las funciones de configuración y acceso institucional solo soportan la operación académica.

# ANIA — estado de implementación y bloqueos reales

Fecha de corte: 10 de diciembre de 2026.

## Repositorio y despliegue

- Repositorio: `diazy5324-cyber/ANIA`.
- Rama de trabajo: `ania-foundation`.
- Último commit de código registrado en la rama: `6e1a3b57bd0854dfd961883b60b08757d99c1edc`.
- Proyecto Vercel: `ania`, raíz `ania`.
- Estado del último despliegue: `READY`.
- URL de preview por rama: `https://ania-git-ania-foundation-yerson-morenomosquera-ania.vercel.app`.
- La rama `main` no se modificó ni se promovió a producción.

## Componentes conectados

- Identidad, autenticación, contexto institucional y control de rutas.
- Instituciones, configuración, estructura académica, docentes y asignaciones.
- Estudiantes, matrículas, vínculos verificados de estudiantes y acudientes.
- Importación CSV transaccional de estudiantes y exportación de directorios autorizados.
- Planeación de clases, horarios y asistencia.
- Evaluaciones, resultados, banco de preguntas y simulacros.
- Portal de estudiante y portal familiar.
- Biblioteca de recursos y actividades con entregas y retroalimentación.
- Observador y seguimiento estudiantil con visibilidad familiar controlada.
- Comunicados por institución/grupo y confirmaciones de lectura.
- Calendario institucional y por grupo.
- Tablero por rol, informes y boletín imprimible.
- Emisión numerada, consulta y revocación de constancias y certificados de estudio.

## Trabajo sin conexión

- Shell PWA y recursos locales precargados; biblioteca de Supabase JS cacheada mediante el service worker.
- Caché cifrada local para portal estudiantil, asistencia, planeación, actividades, comunicados, calendario y boletines consultados previamente.
- Cola cifrada para asistencia, planeación y entregas de actividades; el servidor vuelve a validar permisos, fechas y estado al sincronizar.
- La emisión de documentos, gestión institucional, almacenamiento de archivos, publicación de contenido y simulacros requieren conexión. No se declara que todas las operaciones funcionen offline.

## Verificaciones técnicas realizadas

- Supabase Security, Performance y Health checks: sin incidencias reportadas en la última revisión.
- Todas las tablas `ania_*` revisadas tienen RLS habilitado.
- No se encontraron tablas ANIA sin RLS.
- Auditoría de referencias `NEW/OLD` en funciones de triggers: sin columnas inexistentes después de corregir los triggers de asistencia, resultados y observaciones.
- Importación CSV limitada a 500 filas, con permisos de matrícula/estudiantes y validación por fila.
- Emisión de documentos con número generado por trigger; las funciones públicas de emisión/revocación operan como invoker y la tabla no permite inserciones/actualizaciones amplias desde el cliente.
- No se cargaron datos ficticios.

## Bloqueo que impide declarar ANIA terminada y probada de extremo a extremo

En la base de datos ANIA, al último corte, los conteos son:

- Usuarios de Auth: 0.
- Administradores de plataforma: 0.
- Instituciones: 0.
- Membresías: 0.
- Estudiantes: 0.

Por tanto, no existe una cuenta real con la que iniciar sesión, una institución a la que entrar, ni matrículas/asignaciones reales para completar pruebas end-to-end. No se debe inventar una institución, asignar roles automáticamente ni convertir el correo docente solicitado `proasech@gmail.com` en administrador de plataforma. Ese correo debe recibir el rol docente cuando exista una institución, un grupo y una asignación docente legítimos.

## Condiciones para el cierre operativo

1. El propietario registra su cuenta inicial en ANIA y ejecuta el procedimiento owner-only descrito en `BOOTSTRAP_PRIMER_ADMIN.md`.
2. El primer administrador crea la institución real y configura sedes, año, periodos, grados, grupos y asignaturas.
3. Se invita al docente de prueba `proasech@gmail.com` con rol `teacher` y se le asigna un grupo/asignatura reales.
4. Se crean o importan estudiantes reales/autorizados y matrículas; se verifica el vínculo de cuenta estudiante/acudiente.
5. Se ejecutan pruebas end-to-end de login, RLS entre instituciones, planeación, asistencia, calificaciones, actividades, simulacros, documentos y sincronización offline.
6. Se revisan datos institucionales, firmas y sellos antes de tratar los documentos imprimibles como certificados oficiales.
7. Tras aprobar la prueba, se autoriza explícitamente la promoción de la rama a producción.

**Conclusión:** la base de software y la infraestructura de preview están implementadas y desplegadas; ANIA todavía no está operativamente terminada ni validada end-to-end porque no existe el bootstrap inicial ni datos institucionales reales. No afirmar lo contrario.


## Correcciones de seguridad adicionales — 10 de diciembre de 2026

- Edge Function `ania-invitations`, versión 11: la aceptación reclama la invitación mediante compare-and-set antes de crear/activar perfil, membresía o rol. Si falla la provisión, revierte la marca solo si la invitación no fue revocada; al aceptar vuelve a validar el rol permitido.
- Tabla `ania_invitations`: privilegios directos de `anon` y `authenticated` revocados; solo `service_role` conserva SELECT/INSERT/UPDATE/DELETE. El cliente no puede alterar `role_key`, token, expiración ni otros campos de una invitación.
- Interfaz `usuarios.js`: retirada la opción de invitar otro administrador institucional porque ese rol no se delega por el flujo ordinario. El service worker se actualizó a `ania-shell-v30`.
- Edge Function `ania-academic-workflows`, versión 3: la revisión valida la membresía propietaria de la planeación y falla cerrada si no puede verificarla; ningún actor, incluido platform admin, puede aprobar ni devolver su propio trabajo.
- Política RLS de `ania_profiles`: los perfiles de docentes solo se exponen a miembros con `teachers.read` y rol docente activo; los perfiles de acudientes solo a miembros con `guardian.links.manage` y rol acudiente activo. Cada usuario conserva lectura/edición de su perfil y el administrador de plataforma conserva acceso global.
- Almacenamiento: el bucket `ania-learning-resources` es privado, limita el tamaño a 20 MiB y restringe tipos MIME; la carga usa `upsert:false`.
- Verificación: las dos Edge Functions están ACTIVE con `verify_jwt=true`; se comprobaron los privilegios de invitaciones (sin acceso directo de anon/authenticated y CRUD para service_role). Supabase Security, Performance y Health checks terminaron sin incidencias.
- Preview actualizado y READY: `dpl_HcVTo7VD3yoKV9iPtavj9bwBHXkv`, asociado al commit `202754bf72bc99d1c45bba9c16821eaa1b24c179`. No se promovió a producción.



## Módulo de revisión de hojas de respuesta — 10 de diciembre de 2026

- Se agregó `revision-hojas.js` para recepción de fotografías/escaneos asociados a simulacros publicados o cerrados y matrícula activa del grupo.
- Se agregó `public.ania_answer_sheet_reviews` con validación de consistencia de institución, simulacro, asignación, grupo, año y matrícula; los campos de origen y ruta de archivo quedan inmutables después de la carga.
- Bucket `ania-answer-sheets` privado, límite de 20 MiB y tipos MIME permitidos JPG, PNG, WEBP y PDF. Storage SELECT/INSERT aplica permisos de lectura/gestión de simulacros por institución o asignación.
- Revisión manual docente con puntaje y observación. El trigger valida que el puntaje no supere la suma de puntos del simulacro y registra `reviewed_by`/`reviewed_at`.
- No se implementó OCR ni calificación automática de imágenes. La puntuación manual no actualiza resultados académicos ni boletines.
- Navegación, control de rol, manifiesto, script principal y service worker actualizados a `ania-shell-v37`.
- Pruebas con imágenes reales pendientes: no existen instituciones, matrículas ni usuarios Auth sembrados en ANIA.


## Módulo de reconocimientos y menciones — 10 de diciembre de 2026

- Se agregó `reconocimientos.js` para crear borradores de menciones internas, emitirlas, imprimirlas y revocarlas con trazabilidad.
- Tipos: cuadro de honor, excelencia académica, participación, logro destacado, superación/progreso, liderazgo y reconocimiento especial.
- La base `ania_student_recognitions` vincula cada reconocimiento a una matrícula activa, estudiante, grupo, año e institución; la función trigger valida la consistencia y evita editar reconocimientos emitidos o revocados.
- Permisos: emisión para roles con `documents.issue.institution`; lectura para `documents.read.institution`; revocación limitada a `documents.manage.institution`.
- Los documentos impresos se identifican expresamente como menciones internas y no como títulos, diplomas oficiales o certificados académicos.
- Navegación, control de roles, manifiesto y service worker actualizados a `ania-shell-v38`.
- Pruebas E2E pendientes por ausencia de usuarios y matrículas reales.


## Conversaciones en comunicados — 10 de diciembre de 2026

- Se agregó `public.ania_announcement_messages`, con mensajes de texto de hasta 4.000 caracteres, institución, comunicado, remitente y fecha.
- RLS permite leer y responder únicamente en comunicados publicados, vigentes y visibles para la cuenta según las políticas existentes de `ania_announcements`.
- Los mensajes no se pueden editar ni borrar desde el cliente, conservando historial de conversación.
- `comunicados.js` incorpora hilo de respuestas por comunicado y conserva los mensajes en la caché cifrada local ya existente; el envío requiere conexión.
- Alcance deliberado: conversación compartida con destinatarios del comunicado; no es mensajería privada uno a uno y no permite adjuntos.
- Pruebas reales entre roles y grupos pendientes por falta de cuentas y datos institucionales.


## Plan personal de estudio — 10 de diciembre de 2026

- Se agregó `plan-estudio.js` para que estudiantes vinculados definan metas de aprendizaje, describan acciones, seleccionen asignatura opcional y fecha objetivo.
- La tabla `ania_student_study_goals` vincula cada meta a matrícula activa, estudiante, grupo, año e institución; los campos de identidad y matrícula son inmutables.
- El estudiante propietario puede crear y actualizar el estado de sus metas. La lectura de docentes se limita a permisos de estudiantes por institución/asignación; la lectura de acudientes exige vínculo familiar verificado y permiso `guardian.children.read`.
- No se crean datos de demostración y las metas no alteran notas ni boletines.
- Navegación, control de rol, manifiesto y service worker actualizados a `ania-shell-v39`.
- Pruebas de flujo real pendientes por falta de cuentas y matrículas de estudiantes.


## Portafolio académico e historial de evidencias

- Se agregó `portafolio-academico.js` como módulo de consulta que reúne resultados de evaluaciones, asistencia, entregas, observaciones formativas y reconocimientos emitidos.
- Utiliza tablas académicas existentes; no duplica datos ni altera calificaciones, asistencia u observaciones.
- La consulta se realiza por vinculación académica activa y todas las filas siguen sujetas a RLS. La visibilidad real para estudiante, acudiente y personal debe comprobarse con cuentas institucionales en las pruebas finales.
- Se agregó a navegación, manifiesto y service worker `ania-shell-v40`.
- Pruebas end-to-end pendientes por ausencia de usuarios, institución y vinculaciones reales.


## Progreso académico por asignatura

- Se agregó `progreso-academico.js` para consultar resultados y asistencia por vinculación académica, con filtro de periodo y resumen por asignatura.
- El porcentaje se calcula como puntaje obtenido sobre puntaje máximo y se presenta como indicador descriptivo; no altera ponderaciones ni escala de valoración institucional.
- El módulo usa consultas de solo lectura y conserva RLS. Su visibilidad efectiva debe validarse con cuentas de docente, estudiante y acudiente en las pruebas finales.
- Navegación, manifiesto y service worker actualizados a `ania-shell-v41`.


## Centro integral de evaluación y versionado — 10 de diciembre de 2026

- El centro permite crear evaluaciones diagnósticas, actividades, cuestionarios, exámenes, proyectos, talleres, evaluaciones orales, rúbricas y recuperaciones, vinculadas a una asignación docente y un periodo académico válido.
- Los listados incorporan filtros por tipo y estado, indicadores de borrador/publicada/cerrada y seguimiento de número de calificaciones y promedio como porcentaje del puntaje máximo.
- Se amplió la restricción SQL de `assessment_type` para admitir `diagnostic` y `recovery`, conservando los tipos previos.
- Se creó `ania_assessment_versions` con RLS, lectura limitada por permiso institucional o asignación docente, inserción desde el trigger y sin permisos de actualización/eliminación directa.
- El trigger `private.capture_ania_assessment_version()` conserva instantáneas JSON de creación y cambios de campos relevantes de la evaluación. El historial comienza a registrarse desde la activación del trigger; no reconstruye versiones históricas anteriores.
- No se han cargado datos de prueba ni se han alterado resultados académicos existentes.
- Verificación: RLS habilitado y dos políticas en la tabla de versiones; trigger confirmado; Supabase Security/Performance/Health checks sin incidencias reportadas.
- GitHub Actions #40: SUCCESS. Vercel preview: READY, commit `2314d4156de647703e2ea1419f9b5d76b46a8813`.
- Se desactivó SSO Protection de Vercel para que el preview no redirija a la autenticación de Vercel. La autenticación de ANIA mediante Supabase permanece intacta.
- Pruebas funcionales E2E siguen pendientes hasta contar con una cuenta, institución, docentes, asignaciones y estudiantes reales.


## Composición de evaluaciones con banco de preguntas — 10 de diciembre de 2026

- El docente puede agregar a un borrador preguntas previamente publicadas en un banco de la misma asignación docente, sin mezclar grupos, asignaturas o instituciones.
- Cada pregunta se incorpora con orden y puntaje individual. PostgreSQL impide que la suma de puntos exceda el puntaje máximo de la evaluación.
- Solo se pueden agregar, cambiar o retirar preguntas mientras la evaluación está en borrador. La publicación bloquea la edición de la composición mediante RLS.
- La interfaz consulta únicamente enunciado, opciones y metadatos pedagógicos; nunca solicita ni presenta la tabla separada de claves correctas.
- Tabla `ania_assessment_questions`: RLS habilitado, cuatro políticas (lectura, inserción, actualización y eliminación restringidas), trigger de validación de puntajes.
- SQL aplicado y registrado en `ania/supabase/migrations/20261210000100_assessment_question_composition.sql`.
- Supabase Security/Performance/Health checks: sin incidencias reportadas. Pendiente prueba E2E con usuarios y datos institucionales reales.


- Se agregó composición guiada por filtros de dificultad y nivel cognitivo, con selección aleatoria de preguntas publicadas disponibles y cantidad definida por el docente.
- La propuesta se inserta mediante `ania_compose_assessment_questions`, función SECURITY INVOKER, ejecutable por authenticated y no por anon. Valida asignación, estado borrador, pertenencia institucional, publicación de banco/preguntas, duplicados, cantidad máxima y suma total de puntos antes de insertar el lote.
- La composición es una propuesta docente revisable; no se genera ni se publica contenido sin intervención del docente. No se presenta como generación por IA ni requiere una API externa.


## Consolidación de evaluación por competencias — 10 de diciembre de 2026

- Se formalizó la migración de integridad para `ania_rubric_scores`: tabla, clave única por evaluación/vinculación/criterio, índice de consulta, RLS, políticas de lectura institucional/docente/estudiante/acudiente, y validación de nivel, puntaje, evaluación publicada y pertenencia al grupo/año.
- La función de validación es `SECURITY INVOKER`; el cliente no puede ejecutarla directamente. El trigger es el único punto de aplicación.
- Se registró en el historial remoto la reconciliación de la composición de preguntas y la integridad de calificación por rúbricas. Las migraciones ya están también versionadas en la rama `ania-foundation`.
- El control de navegación de Rúbricas y competencias permite ahora la consulta a administradores de plataforma e institucionales; las acciones de creación y calificación continúan limitadas por permisos de asignación y políticas RLS.
- No se crearon usuarios, instituciones, estudiantes ni notas de prueba. La prueba E2E con identidades reales sigue pendiente.


## Tutorías y acompañamiento académico — 10 de diciembre de 2026

- Se construyó `tutorias.js` como flujo conectado a Supabase para programar tutorías presenciales o virtuales, asociadas obligatoriamente a una asignación docente activa y a una vinculación académica activa del estudiante.
- El registro incluye tema, objetivo pedagógico, horario, modalidad, lugar o enlace HTTPS, notas del acompañamiento, resultado y estado (programada, realizada o cancelada).
- El docente solo puede programar sobre sus asignaciones; coordinación y administración institucional pueden gestionar la agenda institucional. Estudiantes vinculados y acudientes con vínculo verificado tienen lectura limitada a sus propios registros autorizados.
- PostgreSQL valida la correspondencia institución/asignación/grupo/asignatura/año/estudiante, la vigencia de la asignación y vinculación, la secuencia horaria y el uso de HTTPS para sesiones virtuales. La identidad académica de una tutoría no puede alterarse después de creada.
- La tabla `ania_tutoring_sessions` tiene RLS, permisos granulares y políticas de lectura/inserción/actualización; no se concede eliminación directa.
- Integración completada en navegación, manifiesto, control de roles, carga de scripts y service worker `ania-shell-v50`.
- Migración registrada en Supabase y versionada en GitHub como `20261210135207_academic_tutoring_sessions_module.sql`.
- No se insertaron tutorías de demostración. La validación funcional entre docente, coordinación, estudiante y acudiente requiere cuentas reales y vinculaciones institucionales; el proyecto sigue sin usuarios ni institución creados.


## Constructor de guías y talleres — 10 de diciembre de 2026

- Se implementó `guias-aprendizaje.js`, conectado a Supabase, para diseñar talleres, lecturas guiadas, proyectos, laboratorios, refuerzos y prácticas.
- Cada guía queda asociada a una asignación docente activa, grupo, asignatura y año académico; permite asociar una competencia existente de la misma asignación.
- La estructura incluye objetivo de aprendizaje, saberes previos, indicaciones, materiales, secuencia de actividades, evidencias, criterios de valoración y duración estimada.
- Las guías se guardan como borrador, pueden publicarse al grupo autorizado, archivarse y abrirse en una vista imprimible.
- Se creó `ania_learning_guides` con RLS, políticas de lectura institucional/asignación/estudiante vinculado, escritura docente por asignación y validación SQL de correspondencia académica y autoría inmutable.
- La función de validación usa `SECURITY INVOKER`; no se expone para ejecución directa.
- El módulo está integrado en navegación, manifiesto, control de roles y service worker `ania-shell-v51`.
- La construcción es una herramienta de autoría pedagógica basada en estructura editable; no se presenta como generador con IA. La integración de IA queda pendiente de proveedor y credenciales configurados de forma segura.
- La migración está versionada en `ania/supabase/migrations/20261210141000_academic_learning_guides_builder.sql`.
- No se generaron datos ficticios. Las pruebas de creación/publicación entre docente y estudiante siguen pendientes porque el proyecto no tiene cuentas ni institución real.


- Ajuste de autorización adicional: coordinación y administración institucional pueden publicar o archivar guías creadas por docentes sin cambiar la autoría original; el trigger impide modificar el autor y el alcance académico.
- Corrección aplicada en Supabase y versionada en `20261210141500_learning_guides_admin_update_policy.sql`.


## Biblioteca pedagógica avanzada — actualización 10 de diciembre de 2026

- Se amplió `ania_learning_resources` con tema, palabras clave, etiquetas, competencia y unidad curricular.
- La migración remota aplicada `20261210140159_learning_resources_curriculum_metadata` está versionada en `supabase/migrations/20261210140159_learning_resources_curriculum_metadata.sql`.
- Se añadieron límites de metadatos, índices de búsqueda por etiquetas y referencias curriculares, y un trigger `SECURITY INVOKER` que valida que competencia y unidad pertenezcan al mismo contexto institucional, año, grupo y asignatura del recurso.
- La interfaz de recursos ahora permite registrar esos metadatos y filtrar por texto, grupo, asignatura, competencia, tipo y estado.
- El bucket sigue siendo privado (20 MB, tipos permitidos existentes); las políticas de Storage y RLS existentes se conservaron. No se abrieron archivos al público.
- Verificación SQL: las cinco columnas nuevas existen. Supabase Security/Performance/Health: comprobación completada sin incidencias de severidad warning en la consulta realizada.
- Pendiente: prueba funcional con docentes/estudiantes reales y comprobar carga/descarga en sesión autenticada. La base aún carece de institución y usuarios reales, por lo que no se inventaron registros.


## Preparador guiado de clases y biblioteca — 10 de diciembre de 2026

- Se amplió la biblioteca para filtrar también por unidad curricular, además de texto, grupo, asignatura, competencia, tipo y estado. Los metadatos de competencia/unidad se validan en PostgreSQL mediante trigger `SECURITY INVOKER`; los archivos continúan en bucket privado con políticas de Storage y RLS existentes.
- Se integró en la planeación el selector de unidad curricular, restringido en la interfaz al mismo grupo, año y asignatura de la asignación docente. La columna `area_plan_unit_id` ya existe en `ania_lesson_plans`; no se duplicó el modelo.
- El preparador guiado incorpora una estructura didáctica editable (inicio, desarrollo, aplicación y cierre), criterios de evidencia y la posibilidad de insertar recursos publicados de la biblioteca en la planeación. Se conserva el guardado offline y la cola de sincronización existentes.
- La estructura guiada no se presenta como IA generativa. La IA real requiere proveedor y secreto configurados en backend; no se expone ninguna clave al navegador.
- Se añadió la validación transaccional `private.validate_ania_lesson_plan_curriculum()` como trigger `SECURITY INVOKER`: impide asociar una clase a una unidad de otra institución, año, grupo, asignatura o periodo. Migración aplicada y versionada en `20261210142000_lesson_plan_curriculum_unit_integrity.sql`.
- Pendiente prueba E2E de docente, coordinación y estudiante, porque el proyecto aún no tiene usuarios, institución ni asignaciones reales.


## Portafolio de competencias y evidencias — 10 de diciembre de 2026

- El portafolio académico ahora incorpora evidencias de competencias vinculadas a evaluaciones y resultados por estudiante, cuando los permisos RLS permiten su lectura.
- Se agregaron valoraciones por criterio de rúbrica (nivel, puntaje y retroalimentación) al historial del estudiante, respetando las políticas de lectura para docente, estudiante y acudiente verificado.
- No se duplican ni modifican resultados: se consultan `ania_assessment_competencies`, `ania_competencies`, `ania_rubric_scores` y `ania_rubric_criteria` asociados a la vinculación seleccionada.
- La disponibilidad real de estos registros depende de evaluaciones y calificaciones existentes; no se insertaron datos de demostración.


## Observador estudiantil con evidencia de competencias — 10 de diciembre de 2026

- El observador permite asociar opcionalmente una observación académica a una competencia del mismo grupo, año y asignatura, limitada a la asignación docente cuando corresponda.
- La relación `competency_id` se valida en PostgreSQL con trigger `SECURITY INVOKER`; no se confía únicamente en los filtros del navegador. Se agregó índice para consultas por institución y competencia.
- La asociación se muestra en el observador y en el portafolio del estudiante, manteniendo intactas las reglas existentes de observaciones visibles para acudientes verificados.
- Migración aplicada y versionada como `20261210142500_student_observation_competency_evidence.sql`. No se crearon observaciones ni estudiantes de prueba.


## Corrección de registro y confirmación de correo — 10 de diciembre de 2026

- Se verificaron los registros de Auth: Supabase aceptó una solicitud de registro y generó el envío del correo de confirmación. La cuenta resultante permanece sin confirmar; por eso los intentos de inicio de sesión devolvieron `email_not_confirmed`.
- La interfaz ya explica ese estado, presenta el control para reenviar confirmación y traduce errores de registro/inicio de sesión en mensajes útiles.
- El enlace de confirmación y recuperación usa la URL estable de la vista previa de ANIA, en vez de depender del origen desde el que se abra el sitio.
- Pendiente de configuración en el panel de Supabase: definir la URL estable de ANIA como Site URL y añadirla a Redirect URLs. Después debe probarse el enlace real de confirmación en el teléfono.
- El primer usuario registrado aún no obtiene rol ni institución automáticamente. La asignación del primer administrador institucional/plataforma requiere el procedimiento de bootstrap seguro; no se debe otorgar por metadata editable del navegador.


## Acompañamiento a la práctica docente — 10 de diciembre de 2026

- Se agregó `acompanamiento-docente.js`, un panel de consulta para administración institucional y coordinación académica.
- Consolida asignaciones docentes activas, planeaciones de clase (totales, completadas y con fecha vencida) y estado de planes de área, con filtros por grupo, asignatura y búsqueda de docente.
- Reutiliza las tablas existentes `ania_teacher_assignments`, `ania_lesson_plans`, `ania_area_plans`, `ania_memberships` y `ania_profiles`; no crea tablas ni modifica registros académicos.
- Las consultas siguen sujetas a RLS. La lectura de nombres de docentes es opcional y si el perfil no está disponible se muestra una etiqueta genérica.
- Es una herramienta de acompañamiento formativo basada en evidencias de planeación; no califica, clasifica ni genera rankings de docentes.
- Integrado en navegación, control de roles, manifiesto y caché PWA `ania-shell-v56`.
- Verificación del código: GitHub Actions #119, pasos de sintaxis JavaScript y validación de HTML/activos del service worker completados correctamente. Vercel preview `dpl_83B6bjWHovNWT2Wj8rRxteaS46No` quedó `READY` para el commit `2942897585f9bd7c184b63336e13edcadfa3c10c`; alias estable de la rama: `https://ania-git-ania-foundation-yerson-morenomosquera-ania.vercel.app`.
- Pendiente: prueba funcional con una institución y cuentas reales; no hay datos suficientes para validar la lectura RLS entre roles.


## Centro de novedades académicas — 10 de diciembre de 2026

- Se incorporó `novedades.js` con comunicados publicados y eventos publicados del calendario (ventana de consulta: 30 días anteriores y 90 días próximos).
- El contenido se consulta desde `ania_announcements` y `ania_calendar_events`; la lectura personal se registra en `ania_announcement_reads` mediante la restricción única por comunicado y usuario.
- No se creó una tabla nueva ni se alteraron políticas RLS. Las consultas respetan la visibilidad institucional, de grupo, estudiante vinculado y acudiente verificado ya definida en PostgreSQL.
- El módulo permite filtrar comunicados leídos/sin leer, muestra prioridad y fechas, y registra lectura individual.
- Integrado en navegación, mapa de vistas, control de roles, manifiesto y caché PWA `ania-shell-v57`.
- Pendiente: CI y despliegue de preview; prueba funcional con usuarios reales y verificación del comportamiento de lectura bajo cada rol.


- Validación de integración del Centro de novedades: el botón de navegación, el script, la vista conectada, el control de roles, el manifiesto y la caché PWA están presentes en la rama. La prueba de interfaz con sesión real y los permisos por rol siguen pendientes.

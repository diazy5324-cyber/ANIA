# Modelo de permisos ANIA

## Correspondencia de perfiles

| Perfil funcional | Clave técnica ANIA | Alcance |
|---|---|---|
| Administrador general | `platform_admin` | Plataforma completa; se valida desde `ania_platform_admins`. |
| Rector | `institution_admin` | Administración de una institución. |
| Coordinador | `academic_coordinator` | Gestión académica autorizada en su institución. |
| Secretaría | `administrative_staff` | Matrícula y tareas administrativas delegadas. |
| Docente | `teacher` | Actividades pedagógicas y cursos asignados. |
| Estudiante | `student` | Actividad y resultados propios. |
| Acudiente | `guardian` | Información autorizada de estudiantes vinculados. |

## Componentes de datos

- `ania_permission_catalog`: catálogo de 35 acciones con dominio, descripción, sensibilidad y requisito de alcance.
- `ania_role_permissions`: 54 concesiones iniciales por rol.
- `ania_membership_permission_overrides`: estructura para concesiones o denegaciones individuales por membresía y alcance.
- `private.has_permission(institution_id, permission_key)`: evaluación central de permisos institucionales, incluyendo denegaciones explícitas.
- RLS de estructura académica: altas, cambios y eliminaciones de sedes, grados, años, periodos, asignaturas y grupos consultan `structure.manage`.

## Límites de seguridad actuales

El catálogo no significa que todos los módulos estén implementados. La función central solo concede permisos de alcance institucional. Los permisos que requieren asignación, grupo, asignatura, estudiante o propiedad personal permanecen sin habilitar en el motor hasta que existan las relaciones de asignación y se valide el alcance concreto. Esto es intencional: falla cerrado en vez de dar acceso general a docentes, estudiantes o acudientes.

Los registros de `ania_membership_permission_overrides` se escriben únicamente desde backend. Las cuentas autenticadas pueden consultar los permisos que les corresponden, pero no pueden autoasignarse permisos ni cambiar roles.

## Pruebas realizadas

- Catálogo actual de 35 acciones.
- Matriz actual de 54 concesiones activas.
- RLS activado en las tres tablas del modelo.
- Acceso de navegador a estas tablas: solo SELECT para usuarios autenticados.
- Prueba sin identidad autenticada: `private.has_permission(..., 'structure.manage') = false`.
- Las políticas de escritura de estructura académica se migraron a `private.has_permission`.

## Pendiente para habilitar permisos por alcance

1. Construir asignaciones docente-grupo-asignatura y vínculos acudiente-estudiante.
2. Extender el evaluador con validación de esos vínculos.
3. Migrar cada política RLS al permiso y alcance correspondiente.
4. Crear la consola administrativa de delegación individual.
5. Probar casos positivos y negativos con usuarios reales de al menos dos instituciones.

## Asignaciones docentes conectadas

Se creó `ania_teacher_assignments` con llaves foráneas compuestas hacia membresía, grupo y asignatura, todas ligadas a la misma institución. La asignación exige que el usuario destino tenga membresía activa y rol `teacher`. Los perfiles con `assignments.manage` pueden crear, consultar, actualizar y finalizar asignaciones; el docente puede consultar sus propias asignaciones.

La interfaz `docentes-asignaciones.js` dejó de utilizar registros locales de ejemplo y consulta membresías, perfiles, grupos, asignaturas y asignaciones reales desde Supabase. No crea docentes ni usuarios: estos ingresan por invitación institucional aceptada.

## Protección de perfiles

Se retiró el permiso general de UPDATE en `ania_profiles` y se concedió únicamente sobre `full_name`, `phone` y `avatar_path`. El usuario no puede modificar `account_status`, `created_at` ni `updated_at` desde el cliente.

## Evaluación de permisos por asignación

Se añadió `private.has_assignment_permission(institution_id, permission_key, group_id, subject_id, assignment_id)`. El evaluador exige identidad autenticada, membresía activa, rol con concesión en el catálogo y una asignación docente activa que coincida con el grupo y la asignatura. Respeta denegaciones individuales activas para el ámbito institucional, grupo, asignatura o asignación. El administrador global y los permisos institucionales expresamente concedidos siguen el flujo central.

La función está en el esquema privado, usa `SECURITY DEFINER` con `search_path` vacío, rechaza usuarios sin identidad y no puede ejecutarse por `anon`. Se verificó que una identidad no vinculada no obtiene permiso y que `anon` no tiene EXECUTE.

Este evaluador ya está disponible para que los módulos académicos siguientes lo utilicen en sus políticas RLS. No se han concedido todavía permisos de acceso a tablas académicas que aún no existen.

## Estudiantes y matrícula

Se añadieron `ania_students` y `ania_enrollments`. Las matrículas vinculan estudiante, grupo y año lectivo con llaves foráneas compuestas; no se puede matricular a un estudiante en un grupo de otro año o institución. Se impide tener dos matrículas activas del mismo estudiante en el mismo año lectivo.

El permiso `students.read.assigned` permite al docente consultar únicamente estudiantes de grupos con asignación activa. `students.manage` permite gestionar el directorio y `enrollment.manage` administrar matrículas. Secretaría recibe esos permisos en la matriz inicial; coordinación puede consultar, pero no matricular por defecto.

Los datos documentales y fecha de nacimiento se separaron en `ania_student_private_data`, protegida por `students.manage`. El directorio principal expone al cliente solo identificador, nombre, código y estado; no expone número de documento ni fecha de nacimiento al docente. No se cargaron registros de estudiantes ficticios.

La interfaz `estudiantes.js` permite consultar directorio, registrar estudiantes y crear/finalizar matrículas cuando el rol tiene autorización. Las pruebas con usuarios reales siguen pendientes porque no se han creado cuentas vinculadas ni matrículas reales.

## Auditoría automática de registros académicos

Los registros de estudiantes, matrículas y asignaciones docentes completan automáticamente `created_by` desde `auth.uid()` y actualizan `updated_at` mediante triggers de base de datos. El navegador no puede declarar otro autor para esas operaciones. La lectura de documentos y fecha de nacimiento se mantiene aislada en `ania_student_private_data`.


## Acudientes y vínculos familiares

Se creó `ania_guardian_student_links` para vincular una membresía activa con rol `guardian` a un estudiante de la misma institución. El estado activo exige trazabilidad de verificación; los registros los crea únicamente un usuario con `guardian.links.manage`. Rectoría y secretaría tienen ese permiso en la matriz inicial. La función privada `private.is_guardian_linked_to_student` exige identidad autenticada, membresía activa, rol guardian activo y vínculo activo.

Las políticas RLS permiten al acudiente consultar únicamente el estudiante y la matrícula de sus vínculos activos. El directorio de relaciones queda limitado al acudiente correspondiente y al personal con permiso de gestión. Los datos de identidad sensibles no se exponen. El módulo de interfaz permite autorizar y retirar vínculos y ofrece al acudiente su lista familiar.

La función `ania-invitations` se actualizó a la versión 6: el CORS deja de aceptar cualquier origen y las invitaciones institucionales exigen los permisos `users.invite` y `users.roles.manage` (salvo administrador global), con evaluación de denegaciones y concesiones institucionales individuales. La aceptación de invitación sigue vinculando la cuenta solo al correo verificado.

No se han creado cuentas de acudientes ni vínculos de prueba. La validación funcional con usuarios reales queda pendiente de la primera institución y sus usuarios.


## Gestión de usuarios e invitaciones

Se incorporó la vista `usuarios.js` para que el administrador institucional invite coordinadores, personal administrativo, docentes, estudiantes y acudientes. La consola global sigue siendo exclusiva de `platform_admin`; el administrador institucional ve únicamente las instituciones donde tiene membresía activa. La Edge Function `ania-invitations` valida en servidor los permisos `users.invite` y `users.roles.manage`, aplica denegaciones institucionales individuales y nunca concede acceso antes de la aceptación desde el correo verificado. La lista de membresías muestra identificadores parciales y roles activos; no expone correos de terceros desde el navegador.


## Delegación individual de permisos (primera versión)

Se incorporó el permiso `permissions.delegate`, concedido únicamente al rol `institution_admin`. La consola `usuarios.js` muestra, para cada membresía activa de coordinador, secretaría o docente, los permisos institucionales que ya forman parte de su rol base. Rectoría puede mantener la herencia, denegar un permiso o restituirlo. La operación se ejecuta exclusivamente en la Edge Function `ania-invitations` (versión 8), que verifica la sesión y el correo, la membresía y rol del administrador, la pertenencia institucional de la cuenta destino, el rol elegible y la concesión original del permiso.

La delegación no permite elevar el rol ni conceder permisos no incluidos en la matriz del usuario. Quedan protegidos los permisos globales, administración institucional, administración de usuarios/invitaciones y vínculos familiares. Los cambios son institucionales, sin vencimiento por defecto, quedan en `ania_membership_permission_overrides` y generan eventos en `ania_audit_log`. La acción de heredar elimina el override y devuelve el permiso al comportamiento del rol. Se creó un índice único que evita overrides duplicados incluso cuando `scope_id` es NULL.

La tabla de overrides mantiene escrituras revocadas para `authenticated`; el cliente no puede insertar, actualizar ni eliminar delegaciones directamente. La interfaz solo llama a la función de servidor. Los permisos se aplican mediante `private.has_permission` y sus políticas RLS. La navegación visual se alineó para restringir la consola de usuarios a administradores institucionales y globales, y el módulo familiar a los roles autorizados.

**Verificaciones técnicas:** catálogo 35; concesiones activas por rol 54; índice único de overrides presente; INSERT/UPDATE/DELETE directos desde `authenticated` denegados; función de invitaciones activa en versión 8; asesores de Supabase sin advertencias reportadas. No se han realizado cambios con usuarios reales ni pruebas de interfaz autenticadas; el flujo debe validarse en el primer piloto institucional.


## Planes de área y revisión curricular

Se reemplazó el prototipo local de gestión académica por el módulo persistente `gestion-academica.js`. La tabla `ania_area_plans` vincula cada plan a institución, año lectivo, grupo, asignatura y membresía docente mediante llaves foráneas compuestas para impedir relaciones entre instituciones o años distintos. Incluye objetivos, competencias, estándares, contenidos, metodología, evaluación, recursos y estado de flujo (borrador, enviado, aprobado o devuelto).

Los docentes solo pueden crear y editar planes asociados a asignaciones docentes activas propias, y solo mientras estén en borrador o devueltos. El envío y la revisión se realizan mediante la Edge Function `ania-academic-workflows` (versión 2): el servidor valida membresía, rol, asignación, permiso de revisión, estado actual y evita que el autor apruebe su propio plan. Las transiciones de estado y las revisiones se registran en auditoría. El navegador no puede modificar el estado de aprobación ni establecer quién revisó.

RLS permite lectura al docente con asignación activa y a los roles con permiso institucional de revisión. La tabla no es accesible para `anon`; las escrituras directas de `authenticated` están limitadas a columnas de contenido, sin permiso para alterar estado o datos de revisión. No se cargaron asignaturas, grupos, docentes ni planes ficticios. La revisión funcional con usuarios y datos institucionales reales está pendiente.

**Verificaciones técnicas de la tabla:** tres políticas RLS; acceso anónimo SELECT denegado; privilegios de cliente para alterar `workflow_status` y `reviewed_by` denegados; edición de contenido limitada por RLS. Asesores Supabase sin advertencias reportadas.


## Unidades de aprendizaje por periodo

Se añadió `ania_area_plan_units` para desglosar cada plan anual en unidades vinculadas a un periodo de evaluación real. Cada unidad contiene secuencia, título, objetivos, contenidos clave, actividades, evidencias, horas estimadas y fechas. Llaves foráneas compuestas impiden asociar una unidad a un periodo de otro año o a un plan de otra institución. La unicidad de secuencia evita duplicar el número de unidad dentro del mismo periodo y plan.

Los docentes responsables pueden agregar o retirar unidades mientras el plan está en borrador o devuelto. Las unidades quedan bloqueadas para cambios cuando el plan se envía a revisión. RLS deriva los permisos desde el plan padre y exige asignación docente activa. Se añadió auditoría automática para creación, actualización y eliminación de unidades; el cliente no puede fijar el autor ni modificar marcas de tiempo.

**Verificaciones:** cuatro políticas RLS; `anon` sin lectura; `authenticated` con lectura sujeta a RLS; el cliente no puede insertar `created_by` ni actualizar `updated_at`; la función de auditoría no es ejecutable directamente por `anon` o `authenticated`. No se crearon unidades de ejemplo.

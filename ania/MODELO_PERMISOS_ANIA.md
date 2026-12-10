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

- `ania_permission_catalog`: catálogo de 32 acciones con dominio, descripción, sensibilidad y requisito de alcance.
- `ania_role_permissions`: 50 concesiones iniciales por rol.
- `ania_membership_permission_overrides`: estructura para concesiones o denegaciones individuales por membresía y alcance.
- `private.has_permission(institution_id, permission_key)`: evaluación central de permisos institucionales, incluyendo denegaciones explícitas.
- RLS de estructura académica: altas, cambios y eliminaciones de sedes, grados, años, periodos, asignaturas y grupos consultan `structure.manage`.

## Límites de seguridad actuales

El catálogo no significa que todos los módulos estén implementados. La función central solo concede permisos de alcance institucional. Los permisos que requieren asignación, grupo, asignatura, estudiante o propiedad personal permanecen sin habilitar en el motor hasta que existan las relaciones de asignación y se valide el alcance concreto. Esto es intencional: falla cerrado en vez de dar acceso general a docentes, estudiantes o acudientes.

Los registros de `ania_membership_permission_overrides` se escriben únicamente desde backend. Las cuentas autenticadas pueden consultar los permisos que les corresponden, pero no pueden autoasignarse permisos ni cambiar roles.

## Pruebas realizadas

- Catálogo creado con 32 acciones.
- Matriz inicial creada con 50 concesiones.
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

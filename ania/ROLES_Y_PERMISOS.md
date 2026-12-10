# ANIA — Matriz inicial de roles y límites

**Estado:** contrato funcional preliminar; no equivale a permisos ya implementados en Supabase.

| Rol | Alcance previsto | Límites obligatorios |
|---|---|---|
| Administrador global | Soporte y administración global expresamente autorizados | Acceso excepcional trazable; no usarlo como cuenta institucional cotidiana |
| Rector / directivo | Configuración y seguimiento de su institución | Nunca consultar otra institución por cambiar un parámetro del navegador |
| Coordinador | Seguimiento académico y operativo dentro del alcance asignado | No hereda automáticamente permisos de rector |
| Secretaría | Trámites y documentos delegados | Sin acceso implícito a notas, observador ni información pedagógica sensible |
| Docente | Cursos, grupos y asignaturas asignados | No consultar grupos o estudiantes ajenos a su asignación |
| Estudiante | Materiales, tareas y resultados propios | No consultar ni inferir datos de otros estudiantes |
| Familia / acudiente | Se habilitará después de verificar vínculo y consentimiento | No activar hasta definir validación, alcance y protección de datos |

## Reglas de implementación

1. La selección de rol en la interfaz nunca concede permisos. El servidor debe derivar identidad desde la sesión autenticada y validar cada operación.
2. La institución activa se obtiene de relaciones verificadas en base de datos; nunca se acepta como autoridad un `school_id` enviado por el navegador.
3. Cada tabla nueva o reutilizada debe tener matriz de acceso: operación, rol, propietario, institución y política RLS.
4. La UI oculta acciones no disponibles para mejorar claridad, pero RLS/RPC son la barrera real.
5. Las funciones privilegiadas deben validar parámetros, fijar un `search_path` seguro, minimizar EXECUTE grants y registrar acciones sensibles.
6. La cola offline debe estar denegada por defecto. Solo se habilitan operaciones con contrato idempotente de servidor, lista positiva por rol y resolución de conflictos.
7. Los datos de menores se minimizan y no se envían a servicios externos de IA sin evaluación legal y controles adecuados.
8. No conectar aún módulos a tablas de producción hasta mapear las tablas existentes, sus columnas, RLS, RPC y semántica de cada entidad.

## Pruebas de aceptación mínimas

- Usuario de institución A no puede leer ni modificar registros de institución B.
- Docente solo accede a grupos y asignaturas asignados.
- Estudiante solo accede a sus propios registros y recursos publicados para él.
- Secretaría solo accede a permisos delegados vigentes.
- Cambiar el rol visual en el navegador no altera el resultado de ninguna autorización.
- Token vencido y sesión cerrada bloquean consultas y escrituras.
- La operación offline no puede sincronizarse bajo una identidad distinta de la que la creó.

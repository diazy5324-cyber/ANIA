# ANIA — Contrato de integración con Supabase

## Propósito
Reutilizar con prudencia la instancia Supabase existente sin duplicar entidades ni alterar la aplicación heredada. Este documento es una guía de integración, no una autorización para modificar producción.

## Estado de conexión
- Proyecto identificado previamente: `pmigzkhhqxzhspqmkbvf`.
- La URL y la clave pública de cliente deben copiarse desde la configuración oficial del proyecto; no se inventan ni se guardan secretos en Git.
- `ania/config.js` contiene únicamente espacios para `SUPABASE_URL` y `SUPABASE_ANON_KEY`.
- Está prohibido colocar `service_role), claves secretas o contraseñas en el navegador o en el repositorio.
- La autenticación base usa Supabase Auth. No se ha habilitado registro público ni asignación automática de roles.

## Entidades heredadas que deben verificarse antes de reutilizar
| Entidad | Uso observado previamente | Regla para ANIA |
|---|---|---|
| `profiles` | Perfil asociado al usuario autenticado | Verificar columnas, relaciones, estados y políticas antes de leer/escribir |
| `colegios` | Instituciones | No permitir que el cliente elija o cambie libremente su institución |
| `courses` | Cursos/grupos | Confirmar relación institucional y semántica de cada columna |
| `roster` | Vinculación de estudiantes | Proteger datos de menores y limitar consultas por institución/rol |
| `suscripciones` | Estado de suscripción | Consultar solo mediante política o función autorizada |
| `mensajes`, `permisos` | Comunicación y permisos | No asumir que el nombre de tabla representa autorización suficiente |

La lista anterior no sustituye la inspección del esquema actual. No se han confirmado aquí todas las columnas, llaves foráneas, índices, triggers ni políticas.

## Reglas obligatorias
1. Identidad: usar el usuario de la sesión validada por Supabase Auth; nunca confiar en un UID enviado libremente por el navegador.
2. Autorización: RLS y funciones servidor deben verificar rol, institución, estado de aprobación y alcance de cada operación.
3. Aislamiento: toda consulta institucional debe demostrar que el usuario pertenece a la institución solicitada.
4. Mínimo privilegio: denegar por defecto; conceder solo operaciones expresamente necesarias.
5. Registro: no habilitar `signUp` público hasta definir invitaciones, aprobación, recuperación y aprovisionamiento de perfiles.
6. Auditoría: las operaciones sensibles deben tener trazabilidad servidor, actor y marca temporal.
7. Offline: no encolar escrituras oficiales hasta disponer de allowlist por tabla/operación, claves de idempotencia verificadas en servidor, resolución de conflictos y pruebas de revocación.
8. Menores: no exponer datos personales, académicos o de contacto a terceros ni a servicios de IA sin controles y fundamento aplicable.
9. Compatibilidad: ANIA debe coexistir en `/ania`; no renombrar ni sobrescribir tablas o funciones usadas por la aplicación heredada.
10. Migraciones: primero entorno de pruebas, respaldo, revisión SQL y pruebas RLS; después aprobación explícita para producción.

## Flujo de autenticación implementado
1. El usuario escribe correo y contraseña.
2. Supabase Auth valida las credenciales mediante `signInWithPassword`.
3. El cliente mantiene la sesión mediante el mecanismo oficial de Supabase.
4. La interfaz indica que la identidad está autenticada, pero no concede acceso a módulos.
5. La siguiente fase debe consultar el perfil y las relaciones institucionales con políticas RLS verificadas. Si el perfil no existe, está pendiente o no pertenece a una institución autorizada, no se habilita el espacio institucional.

## Pruebas necesarias antes de producción
- Usuario sin perfil.
- Docente pendiente y docente aprobado.
- Directivo de institución A intentando consultar institución B.
- Estudiante intentando consultar el registro de otro estudiante.
- Sesión expirada, cierre de sesión y recuperación de contraseña.
- Cuenta deshabilitada o sin suscripción cuando corresponda.
- Acceso directo a tablas y RPC desde cliente con cada rol.
- Pruebas automatizadas de regresión sobre la aplicación heredada.

## Próximo hito
Inspeccionar de forma dirigida el esquema de `profiles`, `colegios`, `courses` y `roster`, junto con sus RLS y relaciones, para definir una capa de perfil institucional de solo lectura. No realizar escrituras ni migraciones hasta cerrar esa verificación.


## Verificación de esquema existente (consulta de solo lectura, 9 de diciembre de 2026)

El proyecto está activo y utiliza PostgreSQL 17.11. La consulta no modificó tablas, filas, políticas ni funciones.

### Estructura confirmada
- `profiles`: 33 filas; PK `id` enlazada a `auth.users`. Campos relevantes: `role`, `colegio_id`, `course_id`, `teacher_status`, `is_admin` y `activo`. La restricción actual de `role` solo acepta `est`, `prof`, `rector` y `coordinador`. `is_admin` es un indicador separado, no un rol adicional.
- `colegios`: 2.084 filas; PK entera `id`; directorio de instituciones con código, nombre, municipio y estado.
- `courses`: 33 filas; PK UUID; tiene `teacher_id`, pero no tiene `colegio_id`. La pertenencia institucional se infiere a través del perfil del docente, por lo que no debe tratarse como una relación directa.
- `roster`: 157 filas; PK UUID; se relaciona con `courses` por `course_id`; incluye nombre, correo y documento. Es información personal de estudiantes y debe tratarse como sensible.
- `suscripciones`: 2 filas; distingue suscripción institucional/docente y enlaza opcionalmente institución o usuario.
- `secretaria_delegaciones` y `secretaria_delegacion_permisos`: ambas tablas existen y están vacías al momento de la consulta. La delegación relaciona rector, secretaria e institución y tiene vigencia/estado; el permiso observado es `institucion.ver_datos_basicos`.

### Modelo de roles heredado y límites
Las funciones de autorización consultadas reconocen docente aprobado (`prof`), rector aprobado (`rector`), coordinación a través de `is_coord()`, estudiante (`est`) y administrador mediante `is_admin=true` junto con perfil `prof` aprobado. La restricción de `profiles.role` no incluye `secretaria`, ni existe un rol institucional global independiente en esa columna.

Por tanto, la matriz de roles de ANIA es un objetivo de producto, no una equivalencia directa con los roles existentes. No se debe crear un usuario, cambiar un rol ni mapear secretaría a docente para “hacerlo funcionar”. Primero debe definirse el modelo de autorización de ANIA y cómo convive con las delegaciones existentes.

### Políticas RLS observadas
- `profiles`: el usuario puede consultar su propio perfil; también hay reglas específicas para administrador, docente y directivo. Hay una política de actualización propia basada en `id = auth.uid()`; antes de usar esta tabla como fuente de autorización de ANIA se deben revisar privilegios por columna y todas las políticas que se combinan.
- `colegios`: la política de lectura `col_read` permite SELECT a `anon` y `authenticated` con condición `true`. Tratarla como directorio público de instituciones, no como permiso para ver datos internos del colegio.
- `courses`: el docente puede ver/gestionar cursos propios; el acceso directivo depende de `ve_docente(teacher_id)`.
- `roster`: lectura docente por `owns_course(course_id)); lectura directiva por `ve_curso(course_id)`. No asumir acceso de estudiante o acudiente a esta tabla.
- `suscripciones`: lectura propia por usuario o institucional por directivo del colegio; administración global según `is_admin()`.
- `secretaria_delegaciones`: SELECT limitado a rector o secretaria que sean parte de la delegación; los permisos se consultan mediante `secretaria_puede_ver_delegacion(delegacion_id)`.

Las políticas RLS existentes son del sistema heredado. No se consideran suficientes por sí solas para autorizar todos los módulos nuevos de ANIA.

### Decisión técnica
La primera integración de ANIA debe ser de solo lectura y empezar por el perfil del usuario autenticado, sin habilitar consultas masivas a estudiantes ni escrituras. Antes de activar vistas por institución, se debe verificar la política de actualización propia de `profiles`, los privilegios de columnas y las funciones auxiliares usadas por las policies. No se ha ejecutado ninguna modificación en Supabase.


## Hallazgo crítico: privilegios de actualización de `profiles` (9 de diciembre de 2026)

La consulta `has_column_privilege` confirmó que el rol PostgreSQL `authenticated` tiene privilegio UPDATE en todas las columnas de `profiles`, incluidas `role`, `colegio_id`, `teacher_status`, `is_admin` y `activo`. También existe la política `profiles_update_own`, que permite UPDATE cuando `id = auth.uid()`.

Esto representa un riesgo de escalamiento de privilegios: un usuario podría intentar modificar atributos que las funciones heredadas usan para determinar su rol. La política RLS no limita por sí sola qué columnas pueden actualizarse; el privilegio de columna y las políticas se combinan.

**Medida aplicada en ANIA:** no consultar `profiles` para tomar decisiones de autorización ni habilitar módulos institucionales con base en esos campos. El inicio de sesión solo prueba identidad de Auth. La autorización permanece denegada hasta diseñar una fuente de permisos protegida por servidor.

**Medida pendiente en Supabase heredado:** corregir privilegios UPDATE por columna y revisar todas las rutas de escritura (políticas, RPC, triggers, funciones y clientes existentes) en un entorno de pruebas. No se ejecutó ningún cambio porque esa base también soporta la aplicación heredada.

## Primer módulo de datos permitido: directorio público

Se autoriza técnicamente como lectura pública acotada el directorio `colegios`, `municipios` y `departamentos`, pues sus políticas SELECT observadas permiten lectura a `anon` y `authenticated` con condición `true`. ANIA limita la consulta a campos de identificación institucional y ubicación, filtra instituciones activas y pagina resultados. No permite escritura ni consulta de perfiles, matrículas, estudiantes o suscripciones.

Este permiso de lectura pública no concede acceso a datos internos de ninguna institución.

# Auditoría de arquitectura ANIA — 2026-12-10

## Alcance y criterio
Esta auditoría evalúa la arquitectura objetivo propuesta específicamente para ANIA: plataforma multiinstitución, modular, con núcleo compartido, dominios desacoplados, autorización por membresía/rol y alcance institucional, y sincronización offline segura. No usa AulaICFES como arquitectura de referencia ni modifica ese sistema.

Revisión de solo lectura sobre GitHub `ania-foundation`, el proyecto Supabase exclusivo de ANIA y su despliegue Vercel. Se aplicaron únicamente dos correcciones de privilegios SQL existentes y una corrección de sintaxis en el cliente. No se ejecutaron pruebas end-to-end con usuarios reales.

## Resultado ejecutivo
**Estado: arquitectura base parcial; todavía no apta para operar datos académicos reales ni para considerarse una plataforma modular terminada.**

ANIA sí tiene separación de infraestructura, tablas propias con prefijo `ania_`, RLS, funciones privadas para comprobar membresías y roles, una Edge Function de invitaciones y algunos módulos separados. Sin embargo, la modularidad actual es principalmente separación por archivos; aún falta un núcleo formal, contratos ejecutables, contexto multiinstitución seleccionable, permisos granulares y pruebas automatizadas.

## Hallazgos

### A. Núcleo y modularidad

**A-01 — Alto: no existe todavía un núcleo modular ejecutable.**
- La UI se inicia desde `index.html` y `app.js`; los módulos se cargan como scripts independientes.
- No hay manifiesto/registro de módulos, interfaz común de inicialización/desmontaje, versión, dependencias, capacidades ni ciclo de vida uniforme.
- Los módulos comparten estado mediante variables globales `window.ANIA_SUPABASE` y `window.ANIA_AUTH_CONTEXT`, además de eventos DOM.
- La separación por archivos es un primer paso, pero no garantiza independencia ni permite activar/desactivar módulos de forma fiable.
- Acción: crear `core/` con sesión, autorización, contexto institucional, router, eventos tipados, auditoría y servicios comunes; migrar un módulo a la vez a `modules/<id>/`.

**A-02 — Alto: el contexto multiinstitución no está resuelto.**
- `estructura-academica.js` selecciona la primera membresía activa del usuario; no ofrece un contexto institucional explícito y persistente.
- Un usuario que pertenezca a varias instituciones puede terminar trabajando en la primera institución devuelta, sin elegir conscientemente el ámbito.
- Los administradores de plataforma también reciben la primera institución como contexto por defecto.
- Acción: selector de institución activa en el núcleo; validar membresía/rol en servidor en cada operación. La selección del cliente solo elige contexto, nunca concede acceso.

**A-03 — Medio: permisos de interfaz y capacidades reales no están alineados.**
- `access-control.js` controla navegación por una lista de roles agregados.
- La autorización real depende de RLS, lo cual es correcto como frontera de seguridad, pero el menú no representa todavía permisos por acción, asignación, grupo, sede o recurso.
- La Edge Function permite invitar desde `institution_admin`, pero la pantalla de configuración exige `platform_admin`; hay una inconsistencia funcional.
- Acción: catálogo de permisos por capacidades y alcance; matriz de acceso por módulo/acción; alinear UI y servidor sin confiar en la UI.

### B. Autenticación y seguridad

**B-01 — Alto: error de sintaxis impedía ejecutar el módulo de autenticación.**
- `auth.js` contenía los caracteres literales `\n` entre dos declaraciones JavaScript.
- Corrección aplicada en commit `99833a39f5cc6d7f2cead8740e05a6c19da2c480`. Debe desplegarse y probarse en navegador; la corrección de fuente no equivale a prueba funcional.

**B-02 — Alto: privilegios SQL excesivos en tablas públicas.**
- La inspección encontró privilegios `TRUNCATE`, `TRIGGER` y `REFERENCES` para `anon` y `authenticated` en tablas `ania_*`. TRUNCATE no está protegido por RLS.
- Corrección aplicada: revocar esos tres privilegios a `anon` y `authenticated` en las tablas existentes del esquema public. La consulta posterior devolvió cero filas para esos privilegios.
- Pendiente: los privilegios por defecto del esquema muestran concesiones amplias para objetos futuros. Intenté revocarlos mediante ALTER DEFAULT PRIVILEGES, pero el rol conectado no tiene autoridad para cambiar esos valores. Debe hacerlo el propietario/administrador SQL del proyecto y establecer grants explícitos por migración.

**B-03 — Alto: campos de autoridad modificables desde el perfil propio.**
- La política de `ania_profiles` permite actualizar el propio registro. Debe restringirse por columna para que el usuario no pueda cambiar `account_status` ni campos reservados al servidor.
- Acción: conceder UPDATE solo sobre `full_name`, `phone` y `avatar_path` (según se defina), y gestionar estado de cuenta exclusivamente por servidor.

**B-04 — Alto: las tablas de membresía y asignación permiten escrituras directas demasiado amplias para el modelo objetivo.**
- Las políticas permiten a administradores institucionales insertar/actualizar membresías y roles. La validación de institución está presente, pero las escrituras de columnas sensibles deberían centralizarse en RPC/Edge Functions y no quedar como UPDATE genérico de filas.
- Acción: retirar INSERT/UPDATE directos de columnas de autoridad; crear operaciones de servidor para invitar, aceptar, asignar, suspender y revocar, con auditoría y pruebas negativas.

**B-05 — Medio: funciones SECURITY DEFINER.**
- Las funciones privadas `is_platform_admin`, `is_institution_member` y `has_institution_role` usan propietario postgres y `search_path` vacío, y EXECUTE no está concedido a anon. Esto es una buena base.
- Acción: revisar cuerpos completos, referencias calificadas, permisos del esquema private y pruebas de escalamiento antes de producción.

**B-06 — Medio: invitaciones y redirect.**
- La Edge Function acepta el encabezado Origin para construir redirectTo. Debe limitarse a una lista explícita de dominios ANIA para evitar depender de un Origin arbitrario.
- La aceptación usa upsert para membresía/rol y compare-and-set para marcar aceptación. Está desplegada como versión 4, pero no se ha probado con correos reales.

### C. Modelo de datos

**C-01 — Positivo: aislamiento relacional parcial.**
- Las entidades académicas principales incluyen `institution_id`.
- Los grupos tienen claves foráneas compuestas que comprueban que sede, grado y año lectivo pertenezcan a la misma institución.
- Las tablas revisadas tienen RLS habilitado.
- RLS no está en modo FORCE; el propietario de tabla y roles privilegiados pueden omitir RLS. Las operaciones privilegiadas deben permanecer en servidor controlado.

**C-02 — Alto: el modelo de permisos está incompleto.**
- No existe actualmente `ania_role_permissions`, aunque aparece en el diseño objetivo.
- Los roles están codificados en políticas y JavaScript; no hay permisos granulares ni delegaciones verificables para secretaría, docentes por grupo o acudientes por estudiante.
- Acción: definir catálogo de permisos, asignaciones de alcance y funciones servidor para calcular permisos efectivos.

**C-03 — Medio: dominios académicos todavía incompletos.**
- Existen instituciones, perfiles, membresías, roles, invitaciones, auditoría, sedes, años, periodos, grados, grupos y asignaturas.
- No existen todavía tablas operativas para matrícula/estudiantes, acudientes, asignaciones docentes, horarios, asistencia, convivencia, currículo/planes, evaluaciones, entregas, comunicaciones, informes ni certificados.
- Esto es una etapa inicial, no un defecto de una plataforma terminada; debe respetarse el orden de dependencias y no construir pantallas que aparenten persistencia donde solo hay borradores locales.

### D. Módulos de producto

**D-01 — Alto: dos módulos son prototipos locales, no módulos persistentes.**
- `docentes-asignaciones.js` y `gestion-academica.js` mantienen arreglos de ejemplo/borradores en memoria y no guardan datos en Supabase.
- Deben rotularse como prototipo hasta implementar API, permisos, validación, auditoría y persistencia.

**D-02 — Medio: estructura académica conectada, pero no cubre todos los invariantes.**
- El módulo usa la primera membresía activa como institución; debe depender del contexto del núcleo.
- Los periodos dependen de año lectivo; las validaciones deben asegurar que las fechas estén dentro del año y no se solapen, y que los registros relacionados compartan institución.
- Las operaciones deben usar columnas explícitas en vez de `select(*)` al estabilizar el contrato.

### E. Offline, archivos, despliegue y calidad

**E-01 — Alto: no existe infraestructura offline implementada.**
- No se encontró cola de operaciones, IndexedDB, estrategia de caché, idempotencia por comando, resolución de conflictos, política de datos descargables ni revalidación de permisos al sincronizar.
- Acción: diseñar primero el contrato de sincronización por módulo; no habilitar escrituras offline hasta tener lista blanca de operaciones, claves idempotentes, versiones/ETags y resolución de conflictos.

**E-02 — Medio: almacenamiento de archivos aún no configurado.**
- No hay buckets de Storage en el proyecto. Antes de biblioteca, entregas, evidencias o documentos se deben crear buckets privados y políticas por institución, usuario y módulo.

**E-03 — Medio: pruebas y CI no comprobados.**
- No se identificó suite automatizada de pruebas de RLS, pruebas de integración, validación de contratos ni pipeline CI de módulos.
- Acción: añadir pruebas SQL/API multiinstitución, tests de invitaciones, pruebas de regresión y validación de sintaxis/build en cada commit.

## Matriz de arquitectura

| Capacidad objetivo ANIA | Estado observado |
|---|---|
| Proyecto Supabase independiente | Implementado |
| Aplicación y rama de preview independientes | Implementado |
| Autenticación base | Código corregido; pendiente prueba navegador |
| Membresías y roles institucionales | Base de datos y políticas iniciales |
| Aislamiento multiinstitución | Parcial; falta contexto y pruebas cruzadas |
| Núcleo compartido modular | Pendiente |
| Módulos independientes con contrato/ciclo de vida | Pendiente |
| Estructura académica persistente | Inicial |
| Docentes/asignaciones persistentes | Pendiente |
| Matrícula y estudiantes | Pendiente |
| Currículo y evaluación | Pendiente |
| Asistencia y convivencia | Pendiente |
| Aula virtual y comunicación | Pendiente |
| Storage privado | Pendiente |
| Offline/sincronización | Pendiente |
| Permisos granulares y delegaciones | Pendiente |
| Pruebas automatizadas multiinstitución | Pendiente |

## Orden de corrección recomendado
1. Desplegar y probar autenticación tras el arreglo de sintaxis.
2. Corregir grants por defecto con el propietario SQL y restringir columnas sensibles de perfiles/membresías/roles.
3. Crear núcleo formal y contexto institucional seleccionable.
4. Consolidar autorización por permisos y alcances, no solo roles globales.
5. Formalizar contratos y ciclo de vida de módulos; migrar estructura académica como primer módulo.
6. Implementar docentes/asignaciones y matrícula sobre el núcleo.
7. Añadir auditoría y pruebas automatizadas multiinstitución.
8. Construir currículo, evaluación, asistencia y aula virtual.
9. Diseñar Storage privado y offline seguro por dominio.
10. Solo entonces considerar datos reales, piloto institucional y producción.

## Cambios ejecutados durante esta auditoría
- Corregido error de sintaxis en `ania/auth.js` (commit indicado arriba).
- Revocados `TRUNCATE`, `TRIGGER` y `REFERENCES` para `anon` y `authenticated` en las tablas existentes del esquema public; verificación posterior sin concesiones restantes.
- No se modificó AulaICFES, no se fusionó `main`, no se creó una institución real ni se concedieron roles a usuarios.

## Límites de esta auditoría
No se ejecutaron pruebas con dos usuarios reales, no se inspeccionó tráfico de navegador ni se realizó pentest. Las conclusiones se basan en código, esquema, políticas, grants, funciones y configuración accesibles en esta revisión.

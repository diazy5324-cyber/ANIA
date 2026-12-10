# ANIA — Arquitectura modular y contratos

## Decisión de arquitectura
ANIA se construye como una plataforma modular. No se implementará como un bloque monolítico ni se copiará la aplicación AulaICFES. Cada dominio funcional debe poder evolucionar, probarse y habilitarse sin reescribir los demás módulos.

## Capas compartidas (núcleo de plataforma)
Los módulos consumen servicios centrales y no implementan versiones propias de ellos:
- **Identidad y sesión:** Supabase Auth; el cliente solo identifica la sesión.
- **Autorización:** membresías, asignaciones de rol, permisos efectivos y RLS en servidor.
- **Contexto institucional:** institución activa, sedes y año académico autorizados.
- **Auditoría:** registro central de operaciones críticas.
- **Archivos:** almacenamiento privado con políticas por institución y módulo.
- **Navegación y shell:** menú, rutas, notificaciones y estado general.
- **Sincronización offline:** cola común, claves idempotentes, resolución de conflictos y revalidación de permisos en servidor.

El núcleo no contiene reglas de negocio específicas de evaluación, matrícula, asistencia, currículo o aula virtual.

## Dominios funcionales
Los siguientes dominios son módulos independientes; el estado indica qué existe en la rama inspeccionada, no que toda la funcionalidad esté terminada.

| Módulo | Responsabilidad | Archivos actuales / estado |
|---|---|---|
| Acceso y autorización | Sesión, membresías, roles, rutas protegidas | `auth.js`, `access-control.js`; base implementada, falta prueba integral |
| Instituciones | Directorio y contexto institucional | `instituciones.js`; lectura y contexto inicial |
| Configuración institucional | Institución, equipo, invitaciones | `configuracion.js`; flujo inicial de administración |
| Estructura académica | Sedes, grados, años, periodos, grupos, asignaturas | `estructura-academica.js`; CRUD inicial conectado |
| Docentes y asignaciones | Personal, asignación docente, grupos y carga | `docentes-asignaciones.js`; CRUD conectado, pendiente prueba integral con institución real |
| Gestión curricular | Áreas, asignaturas, intensidad y planeación | `gestion-academica.js`; CRUD conectado, pendiente validación funcional integral |
| Matrícula y estudiantes | Matrícula, acudientes, trayectorias y grupos | `estudiantes.js`, `vinculos-estudiantes.js`, `acudientes.js`; CRUD, importación CSV transaccional, exportación autorizada y vínculos; pendiente pruebas end-to-end |
| Asistencia y convivencia | Asistencia, observador y seguimiento | `asistencia.js`, `seguimiento.js`; asistencia y observaciones con visibilidad familiar controlada; convivencia avanzada pendiente |
| Evaluación | Banco, pruebas, rúbricas, calificación y resultados | `evaluaciones.js`, `banco-preguntas.js`, `simulacros.js`, `mi-espacio.js`; flujos base conectados, rúbricas y pruebas integrales pendientes |
| Aula virtual y recursos | Clases, tareas, entregas, biblioteca y comunicación | `recursos.js`, `actividades.js`, `comunicados.js`; biblioteca privada, entregas de texto y comunicados conectados; chat y archivos de entregas pendientes |
| Informes y analítica | Boletines, reportes, indicadores y certificados | `inicio.js`, `informes.js`, `boletines.js`, `documentos.js`, `calendario.js`; tablero, indicadores, boletín imprimible y emisión/revocación de constancias conectados; validación legal y firma institucional pendientes |
| Operación offline | Caché, cola y sincronización segura | `offline.js`, `sw.js`; shell, asistencia, planeación, caché de portales y cola cifrada de entregas de actividades; recursos y publicación de actividades requieren conexión |

## Contrato obligatorio de cada módulo
Cada módulo debe:
1. Tener identificador, nombre, versión, rutas/vistas y permisos requeridos.
2. Exponer una función de inicialización y desmontaje; no registrar listeners duplicados.
3. Recibir el contexto autenticado e institucional desde el núcleo, nunca inventarlo ni persistirlo como autoridad.
4. Declarar explícitamente tablas, operaciones y permisos que utiliza.
5. Mantener sus reglas de negocio dentro de su propio dominio.
6. Consumir APIs/servicios compartidos en vez de duplicar autenticación, auditoría o sincronización.
7. Denegar por defecto si falta sesión, institución activa, permiso o respuesta de servidor.
8. Registrar operaciones críticas mediante el servicio de auditoría.
9. Incluir pruebas de acceso permitido, denegado, cambio de institución y sesión revocada.
10. Poder deshabilitarse sin romper la navegación ni otros módulos.

## Dependencias y límites
- Los módulos pueden consultar servicios del núcleo; no deben importar internamente la lógica privada de otro módulo.
- La comunicación entre módulos se hace por contratos/eventos documentados, no modificando variables globales ajenas.
- No crear tablas duplicadas para una misma entidad. Cada dominio es dueño lógico de sus datos y publica operaciones autorizadas para los demás.
- Todas las entidades institucionales incluyen `institution_id` o una relación verificable hasta la institución.
- Ningún módulo usa el selector visual de rol como autorización.
- Las funciones privilegiadas permanecen en Edge Functions/RPC de servidor. Nunca se incluye service role en el navegador.

## Organización de código
La aplicación actual mantiene archivos JS separados por módulo en `/ania`. La extracción progresiva recomendada es:
- `/ania/core/` para shell, sesión, autorización, contexto institucional, navegación, auditoría y servicios comunes.
- `/ania/modules/<module-id>/` para cada módulo y sus vistas, servicios y pruebas.
- `/ania/shared/` únicamente para componentes/utilidades realmente transversales.

La migración a esta estructura se hace módulo por módulo, manteniendo rutas y comportamiento. No hacer una reescritura masiva ni romper el preview actual.

## Datos e infraestructura
- GitHub: `diazy5324-cyber/ANIA`, rama `ania-foundation`; `main` permanece protegida.
- Vercel: proyecto `ania`, raíz `ania/`; preview separado de producción.
- Supabase exclusivo ANIA: proyecto `mcfveaelmrwtmchekwbg`. El proyecto heredado AulaICFES `pmigzkhhqxzhspqmkbvf` no se usa para ANIA y permanece intacto.
- Las tablas de ANIA usan prefijo `ania_`; el esquema actual contiene instituciones, perfiles, membresías, roles, invitaciones, auditoría y entidades académicas iniciales.
- RLS está habilitado en las tablas `ania_*` revisadas. Cada política debe comprobar la membresía/rol y el alcance; habilitar RLS por sí solo no demuestra que las políticas estén completas.

## Calidad y despliegue
- Un módulo se considera terminado solo con UI, validación de servidor, RLS, pruebas negativas y documentación.
- Los cambios se desarrollan en `ania-foundation`; cada preview debe quedar READY y probarse antes de considerar promoción.
- No fusionar a `main`, no promover a producción y no modificar AulaICFES sin autorización explícita.

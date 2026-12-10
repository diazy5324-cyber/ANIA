# ANIA — Infraestructura y entornos

## Recursos vigentes
| Capa | Recurso | Estado y uso |
|---|---|---|
| Código | GitHub `diazy5324-cyber/ANIA` | Repositorio independiente de ANIA. |
| Desarrollo | Rama `ania-foundation` | Rama de trabajo; `main` permanece protegida. |
| Hosting | Vercel proyecto `ania` | Despliega únicamente el directorio `ania/`. |
| Base de datos y Auth | Supabase ANIA `mcfveaelmrwtmchekwbg` | Proyecto exclusivo de ANIA, activo. URL: `https://mcfveaelmrwtmchekwbg.supabase.co`. |
| Legado | Supabase AulaICFES `pmigzkhhqxzhspqmkbvf` | Separado; no conectar ANIA ni modificar tablas, usuarios, datos o permisos. |

## Preview
- URL de la rama: https://ania-git-ania-foundation-yerson-morenomosquera-ania.vercel.app
- El preview se despliega desde `ania-foundation`; no es producción.
- No promover a producción ni fusionar `main` sin autorización expresa.

## Separación de entornos y datos
- ANIA utiliza su propio proyecto Supabase. No reutiliza `profiles`, `colegios`, `courses`, `roster` ni las políticas heredadas de AulaICFES.
- El esquema de ANIA utiliza nombres `ania_*` y contiene actualmente tablas para instituciones, perfiles, membresías, roles, invitaciones, auditoría, sedes, años, periodos, grados, grupos y asignaturas.
- La inspección de solo lectura confirmó RLS habilitado en las tablas `ania_*` revisadas. Esto no sustituye la revisión de cada policy, grants y pruebas de aislamiento.
- No copiar datos personales reales de estudiantes desde AulaICFES. Los datos de demostración deben ser sintéticos.
- La clave publishable puede estar en el cliente; `service_role` y cualquier clave secreta solo pueden existir en el servidor.

## Arquitectura modular
La plataforma se organiza por dominios independientes que consumen servicios compartidos de identidad, autorización, contexto institucional, auditoría, archivos, navegación y sincronización. Los módulos no duplican estos servicios ni importan la lógica privada de otros módulos.
- Contrato y límites: `MODULARIDAD_Y_CONTRATOS.md`.
- Código actual: archivos independientes por dominio dentro de `ania/`.
- Evolución prevista: extracción gradual hacia `ania/core/` y `ania/modules/<module-id>/`, sin reescritura masiva ni interrupción del preview.

## Flujo de trabajo
1. Desarrollar cada módulo en archivos propios dentro de `ania/` y la rama `ania-foundation`.
2. Implementar primero el contrato de datos, permisos y operaciones de servidor.
3. Verificar RLS y grants con pruebas positivas y negativas entre instituciones.
4. Mantener interfaces desacopladas y servicios transversales en el núcleo.
5. Desplegar preview y verificar estado READY y comportamiento.
6. Producción solo después de pruebas, revisión de seguridad, plan de reversión y autorización explícita.

## Estado operativo comprobado
- Proyecto Supabase ANIA activo.
- Tablas `ania_*` revisadas con RLS habilitado.
- Edge Function `ania-invitations` activa con JWT obligatorio.
- No se ha completado prueba integral de registro, bootstrap del primer administrador, creación de institución e invitación/aceptación docente.
- No existe todavía una cuenta administradora de plataforma confirmada ni una institución real creada.

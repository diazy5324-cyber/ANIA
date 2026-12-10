# ANIA — Infraestructura y entornos

## Recursos existentes
| Capa | Recurso | Estado y uso |
|---|---|---|
| Código | GitHub `diazy5324-cyber/ANIA` | Repositorio independiente de ANIA. |
| Desarrollo | Rama `ania-foundation` | Rama de trabajo; mantener `main` protegida. |
| Hosting | Vercel proyecto `ania` | Proyecto enlazado al repositorio ANIA. |
| Directorio de despliegue | Vercel `rootDirectory = ania` | Configurado para publicar la aplicación ubicada en `/ania`, no la app heredada de la raíz. |
| Datos/Auth | Supabase `pmigzkhhqxzhspqmkbvf` (`aulaicfes`) | Instancia heredada existente; solo lectura para descubrimiento y compatibilidad hasta tener aislamiento seguro. |

## Despliegue verificado
- Preview de la rama: https://ania-git-ania-foundation-yerson-morenomosquera-ania.vercel.app
- Deployment ID: `dpl_2axEDUWivQ4pag1ooPdyp2PygfmD`
- Estado: `READY`
- Rama: `ania-foundation`
- Commit: `a0a1f7fd43ef0e0b12c45e03ec9a7d782aff5ac1`
- El dominio de producción no se promovió ni se cambió manualmente; `main` permanece protegida.

## Supabase — decisión de seguridad
El proyecto Supabase activo que se encontró es el heredado de AulaICFES. Contiene perfiles y datos académicos reales. La revisión previa detectó que usuarios autenticados tenían privilegios UPDATE de columna sobre campos sensibles de `profiles`, incluidos rol, institución, estado e indicador administrativo, junto con una política de actualización propia. Esto impide confiar en esos campos para autorizar ANIA.

Estado actual:
- No existe rama Supabase de desarrollo para el proyecto.
- No se han creado tablas, políticas, funciones, migraciones ni usuarios ANIA en producción.
- No se han configurado claves en `ania/config.js` ni variables de entorno de Vercel.
- No usar `service_role` o claves secretas en el navegador, GitHub o variables públicas.

## Flujo de trabajo de entornos
1. **Desarrollo de interfaz:** trabajar en `ania/` y en `ania-foundation`; datos de muestra locales claramente rotulados.
2. **Base de pruebas:** crear un entorno/branch Supabase aislado después de revisar y aprobar su coste/organización. No copiar datos personales reales de estudiantes; usar fixtures sintéticos.
3. **Migraciones:** crear migraciones aditivas, revisar RLS/grants y probar escenarios negativos de aislamiento institucional antes de habilitar Auth y persistencia.
4. **Preview:** desplegar desde `ania-foundation` al dominio de preview de Vercel.
5. **Producción:** solo después de pruebas, respaldo, revisión de seguridad y aprobación explícita; no fusionar ni promover automáticamente cambios no verificados.

## Integración objetivo
- Frontend estático de ANIA en Vercel (`/ania`).
- Supabase Auth para identidad.
- PostgreSQL con tablas ANIA y RLS para autorización por institución, rol y asignación.
- Supabase Storage para archivos privados con políticas por institución.
- Edge Functions/RPC específicas para invitaciones, aceptación, revocación y sincronización offline.
- Auditoría de cambios críticos.
- Offline gradual: IndexedDB para caché/cola; claves idempotentes y validación servidor al sincronizar. No cachear secretos ni ampliar privilegios sin conexión.

## Próximas tareas de infraestructura
1. Aprobar/crear una base de desarrollo aislada de Supabase.
2. Implementar esquema ANIA de membresías, roles, invitaciones y auditoría con RLS.
3. Crear Edge Function de invitación docente; no generar usuarios mediante INSERT directo en `profiles`.
4. Añadir pruebas automáticas de aislamiento institucional y acceso docente.
5. Configurar URL y publishable key únicamente en variables de entorno apropiadas cuando el entorno de pruebas esté listo.
6. Integrar los módulos de ANIA progresivamente y verificar cada despliegue.

# ANIA — Plataforma Integral de Gestión Educativa

## Objetivo
Construir una plataforma educativa institucional nueva, con identidad y estructura de producto propias para directivos, docentes, estudiantes y personal autorizado.

## Aislamiento y compatibilidad
- Esta implementación vive en `/ania`; no reemplaza ni modifica la aplicación heredada de la raíz.
- La instancia Supabase existente se conserva como infraestructura compartida, pero no se conectará ningún módulo nuevo hasta definir y probar el contrato de tablas, roles, RLS y RPC que utilizará.
- No se ejecutan migraciones ni escrituras sobre producción en esta fase.
- No copiar credenciales privadas al navegador ni al repositorio.
- Los permisos efectivos siempre se validarán en servidor mediante RLS y funciones autorizadas.

## Estructura inicial
- `index.html`: punto de entrada visual independiente de ANIA.
- `app.js`: navegación del espacio ANIA; el selector de rol es solo exploratorio y no concede permisos.
- `auth.js`: autenticación base con Supabase Auth, pendiente de credenciales públicas.
- `instituciones.js`: directorio público institucional en solo lectura.
- `configuracion.js`: prototipo visual de configuración institucional, sin escrituras.
- `estructura-academica.js`: prototipo interactivo local para sedes, niveles/grados, jornadas, grupos y periodos; los borradores no se guardan en el servidor.
- `docentes-asignaciones.js`: prototipo local para directorio docente, asignación de áreas/grupos y carga académica; no invita cuentas ni guarda registros oficiales.
- `gestion-academica.js`: prototipo local de áreas, asignaturas, intensidad horaria y planeación curricular; no publica planes oficiales ni persiste datos.
- `MODELO_AUTORIZACION.md`: contrato objetivo para membresías, roles, invitaciones, revocación y auditoría.
- `SEGURIDAD_Y_AUTORIZACION.md`: restricciones de seguridad heredadas y controles pendientes.
- `CONTRATO_SUPABASE.md`: mapa de integración con la base existente.

## Principios de producto
1. Una experiencia diferenciada para cada rol.
2. Una sola fuente de verdad por entidad; evitar tablas duplicadas.
3. Privacidad por institución y mínimo privilegio.
4. Operación offline gradual, explícita y probada; nunca simular que una escritura se sincronizó.
5. Los datos sensibles de menores no se exponen a servicios externos sin controles y fundamento legal.
6. La IA genera borradores revisables; no modifica registros oficiales sin aprobación.

## Estado
**Fundación visual, autenticación base y prototipos de módulos.** El formulario de acceso requiere configurar la URL y clave pública de Supabase. El directorio público requiere esa configuración para consultar instituciones. La configuración institucional es solo una maqueta: no guarda datos. No se han conectado datos académicos ni se han creado tablas, funciones, políticas o migraciones nuevas en Supabase. Los permisos institucionales siguen pendientes de implementación y pruebas.

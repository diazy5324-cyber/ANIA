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
- Próximo paso: separar autenticación, shell de navegación, módulos y capa de datos en archivos pequeños; incorporar pruebas por rol y pruebas de regresión antes de conectar datos reales.

## Principios de producto
1. Una experiencia diferenciada para cada rol.
2. Una sola fuente de verdad por entidad; evitar tablas duplicadas.
3. Privacidad por institución y mínimo privilegio.
4. Operación offline gradual, explícita y probada; nunca simular que una escritura se sincronizó.
5. Los datos sensibles de menores no se exponen a servicios externos sin controles y fundamento legal.
6. La IA genera borradores revisables; no modifica registros oficiales sin aprobación.

## Estado
**Fundación visual y autenticación base.** El formulario de acceso está implementado, pero la conexión requiere configurar la URL y clave pública de Supabase. No se han conectado datos académicos, perfiles institucionales ni permisos; los módulos siguen sin ser operativos.

# ANIA — Seguridad y autorización

## Principio
Autenticación demuestra quién inició sesión; autorización determina qué puede consultar o cambiar. No son equivalentes.

## Riesgo heredado confirmado
En la instancia Supabase existente, el rol `authenticated` tiene privilegios UPDATE sobre todas las columnas de `public.profiles`, incluidas columnas que influyen en permisos (`role`, `colegio_id`, `teacher_status`, `is_admin`, `activo`). También existe una política RLS de actualización del propio perfil por `id = auth.uid()`.

Por ello, los valores de esas columnas no pueden ser tratados como una fuente confiable de autorización de ANIA hasta corregir y probar el diseño de privilegios y políticas. No se ha hecho una prueba de explotación ni se ha modificado producción.

## Decisión aplicada
- El login usa Supabase Auth solo para validar identidad.
- ANIA no consulta `profiles` para decidir el rol.
- Las vistas de directivo, docente, estudiante y secretaría son vistas de exploración, no permisos.
- El directorio público solo lee `colegios` y su municipio, campos de directorio expuestos por políticas SELECT públicas.
- No se leen ni modifican datos personales, matrículas, cursos, notas, asistencia, mensajes o suscripciones.
- Los módulos protegidos permanecen deshabilitados hasta disponer de una fuente de autorización validada en servidor.

## Diseño objetivo antes de habilitar módulos
1. Revisar todos los caminos de escritura sobre `profiles`: grants de tabla y columna, RLS, RPC, triggers, funciones SECURITY DEFINER y clientes heredados.
2. Definir un mecanismo servidor de permisos que no dependa de campos que el usuario pueda modificar.
3. Aplicar mínimo privilegio con grants por columna o funciones RPC controladas; probar también operaciones directas REST/PostgREST.
4. Definir asignación y revocación de roles, institución y delegaciones, con auditoría.
5. Ejecutar pruebas negativas: cambiar rol propio, cambiar institución propia, autoaprobarse como docente, elevar `is_admin`, leer datos de otra institución.
6. Solo después habilitar módulos por rol y por institución.

## Directorio institucional
La consulta pública de instituciones es un módulo informativo. No equivale a pertenecer a una institución ni habilita datos académicos o personales.

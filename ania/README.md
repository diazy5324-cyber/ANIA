# ANIA — Plataforma Integral de Gestión Educativa

## Objetivo
Construir una plataforma educativa institucional nueva, con identidad y estructura de producto propias para directivos, docentes, estudiantes y personal autorizado.

## Aislamiento y compatibilidad
- Esta implementación vive en `/ania`; no reemplaza ni modifica la aplicación heredada de la raíz.
- El repositorio AulaICFES `proasech-gif/aulaicfes` es independiente y la conexión disponible es de solo lectura. Su código se usa únicamente como referencia funcional.
- La instancia Supabase heredada contiene datos reales y presenta riesgos conocidos en el modelo de perfiles. No se usarán sus campos heredados de rol para autorizar ANIA.
- No se ejecutan migraciones ni escrituras sobre producción en esta fase.
- No copiar credenciales privadas al navegador ni al repositorio.
- Los permisos efectivos siempre se validarán en servidor mediante RLS y funciones autorizadas.

## Estructura inicial
- `index.html`: punto de entrada visual independiente de ANIA.
- `app.js`: navegación del espacio ANIA; el selector de rol es solo exploratorio y no concede permisos.
- `auth.js`: autenticación base con Supabase Auth, pendiente de credenciales públicas y del modelo de autorización seguro.
- `instituciones.js`: directorio público institucional en solo lectura.
- `configuracion.js`: prototipo visual de configuración institucional, sin escrituras.
- `estructura-academica.js`: prototipo local para sedes, niveles/grados, jornadas, grupos y periodos; los borradores no se guardan en el servidor.
- `docentes-asignaciones.js`: prototipo local para directorio docente, asignación de áreas/grupos y carga académica; no invita cuentas ni guarda registros oficiales.
- `gestion-academica.js`: prototipo local de áreas, asignaturas, intensidad horaria y planeación curricular; no publica planes oficiales ni persiste datos.
- `ALCANCE_FUNCIONAL_AULAICFES_A_ANIA.md`: inventario funcional de AulaICFES y plan de reorganización/mejora en ANIA.
- `MODELO_AUTORIZACION.md`: contrato objetivo para membresías, roles, invitaciones, revocación y auditoría.
- `SEGURIDAD_Y_AUTORIZACION.md`: restricciones de seguridad heredadas y controles pendientes.
- `CONTRATO_SUPABASE.md`: mapa de integración con la base existente.
- `INFRAESTRUCTURA_Y_ENTORNOS.md`: recursos reales de GitHub, Vercel y Supabase, configuración del directorio de despliegue y separación de entornos.

## Alcance funcional objetivo
ANIA debe recuperar y mejorar las capacidades de AulaICFES: gestión institucional y académica; docentes, estudiantes y grupos; planeación y aula virtual; tareas, talleres y guías; asistencia y horarios; banco de preguntas; simulacros Saber 11 y pruebas virtuales; calificación asistida por fotografía; resultados, analítica e informes; documentos institucionales; comunicación, biblioteca, soporte y administración; además de un modo offline seguro y sincronizable. El inventario detallado, roles, fases y mejoras obligatorias están en `ALCANCE_FUNCIONAL_AULAICFES_A_ANIA.md`.

## Principios de producto
1. Una experiencia diferenciada para cada rol.
2. Una sola fuente de verdad por entidad; evitar tablas duplicadas.
3. Privacidad por institución y mínimo privilegio.
4. Operación offline gradual, explícita y probada; nunca simular que una escritura se sincronizó.
5. Los datos sensibles de menores no se exponen a servicios externos sin controles y fundamento legal.
6. La IA genera borradores revisables; no modifica registros oficiales sin aprobación.
7. Datos de prueba separados de los datos reales de estudiantes.

## Estado
**Fundación visual y prototipos funcionales locales.** Los módulos de configuración, estructura académica, docentes/asignaciones y gestión académica todavía no guardan datos oficiales. La autenticación requiere configurar el proyecto y la clave pública correctos. No se han creado tablas, funciones, políticas ni migraciones ANIA en Supabase. Los permisos institucionales y la provisión segura de cuentas siguen pendientes de implementación y pruebas.

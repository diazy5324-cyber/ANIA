# ANIA — Plataforma académica integral

## Objetivo
ANIA es una plataforma exclusivamente académica, con identidad, infraestructura y módulos propios para docentes, estudiantes, acudientes, coordinación y responsables institucionales. Su alcance se limita a enseñanza, aprendizaje, evaluación y seguimiento pedagógico; no gestiona cobros, pensiones, facturación, contabilidad, nómina ni procesos comerciales.

## Alcance vinculante — plataforma exclusivamente académica

La «vinculación académica» se entiende únicamente como **vinculación académica** del estudiante a institución, año lectivo y grupo. No es un proceso financiero ni genera cobros. La plataforma no incluye cartera, pagos, facturación, contabilidad, nómina, compras, contratos ni admisiones comerciales. Los permisos institucionales se usan para configurar y proteger procesos académicos.

## Principios de arquitectura
- **Modularidad:** cada dominio funcional tiene responsabilidad, interfaz, lógica y permisos propios.
- **Núcleo compartido:** identidad, autorización, contexto institucional, auditoría, archivos, navegación y sincronización son servicios transversales.
- **Separación de datos:** ANIA usa un proyecto Supabase exclusivo; el proyecto heredado de AulaICFES permanece intacto.
- **Aislamiento institucional:** toda operación se autoriza en servidor mediante RLS y funciones protegidas.
- **Evolución incremental:** no se hacen reescrituras masivas ni se mezclan responsabilidades de módulos.

## Portafolio académico

- `progreso-academico.js`: consulta resultados por asignatura y periodo, normaliza puntajes respecto al máximo de cada evaluación y resume asistencia; es descriptivo y no sustituye la escala institucional ni el boletín.
- `portafolio-academico.js`: reúne en una trayectoria de consulta los resultados, asistencia, entregas, observaciones formativas y reconocimientos emitidos, usando registros existentes y respetando RLS.

## Infraestructura
- GitHub: `diazy5324-cyber/ANIA`, rama `ania-foundation`; `main` protegida.
- Vercel: proyecto `ania`, directorio raíz `ania/`.
- Supabase exclusivo ANIA: proyecto `mcfveaelmrwtmchekwbg`.
- Supabase AulaICFES `pmigzkhhqxzhspqmkbvf`: separado y sin modificaciones para ANIA.

## Estructura actual
- `index.html`: punto de entrada visual.
- `inicio.js`: tablero por rol con indicadores agregados y accesos directos, limitados por RLS.
- `boletines.js`: boletín imprimible de seguimiento con promedios ponderados de evaluaciones calificadas y asistencia acumulada.
- `carnes-estudiantiles.js`: carnés imprimibles por año y grupo a partir de vinculaciones académicas activas, con búsqueda local y sin guardar ni alterar datos del estudiante.
- `documentos.js`: emisión numerada, impresión y revocación trazable de constancias de vinculación académica y certificados de estudio.
- `app.js`: shell de navegación institucional; los roles visibles proceden de la sesión autenticada y nunca se simulan.
- `auth.js` y `access-control.js`: sesión y control de acceso.
- `instituciones.js`: directorio institucional.
- `configuracion.js`: administración institucional e invitaciones.
- `estructura-academica.js`: sedes, grados, años, periodos y grupos.
- `docentes-asignaciones.js`: directorio de personal y asignaciones docentes conectado a Supabase.
- `gestion-academica.js`: currículo y planes de área conectados a Supabase.
- `planeacion-clases.js`: programación de sesiones por asignación docente, consulta desde caché cifrada y creación offline en cola con revalidación RLS al sincronizar.
- `asistencia.js`: registro de asistencia por sesión y vinculación académica activa.
- `horarios.js`: horario semanal por grupo y asignación docente, con detección de cruces de grupo/docente en PostgreSQL, generación inicial de propuestas e importación CSV/XLSX con vista previa, cotejo contra asignaciones existentes y bloqueo de importaciones con incidencias.
- `clases-virtuales.js`: agenda sesiones y reuniones virtuales ligadas a asignaciones; enlaces HTTPS privados con RLS por institución/asignación y controles de integridad en PostgreSQL. La videollamada se realiza mediante un proveedor externo.
- `cobertura-curricular.js`: informe de unidades de planes de área que ya tienen al menos una planeación de clase completada; indicador explícito de avance, no certificación de cobertura.
- `planes-mejoramiento.js`: planes individuales vinculados a vinculación académica, grupo, asignatura y docente, con metas, necesidades, acciones y estados de seguimiento; autorización RLS por institución/asignación.
- `actividades.js`: creación y publicación de tareas, talleres y proyectos; entregas de texto del estudiante, calificación con retroalimentación y cola cifrada para envíos offline con revalidación en servidor.
- `seguimiento.js`: observaciones académicas, convivencia, logros y seguimiento con control de visibilidad para acudientes vinculados.
- `comunicados.js`: avisos institucionales o por grupo, publicación controlada y confirmaciones de lectura por usuario.
- `calendario.js`: eventos académicos, reuniones, evaluaciones y fechas importantes con alcance institucional o por grupo.
- `evaluaciones.js`: evaluaciones, publicación, calificaciones y retroalimentación con validación de puntaje en PostgreSQL.
- `informes.js`: indicadores agregados de vinculación académica, clases, asistencia y resultados según el alcance autorizado.
- `alertas-tempranas.js`: señales agregadas por grupo para asistencia y desempeño, con umbrales configurables, sin exponer nombres ni generar diagnósticos automáticos.
- `banco-preguntas.js`: bancos por asignación, preguntas de selección única/múltiple, verdadero-falso y respuesta corta; claves separadas y creación transaccional.
- `simulacros.js`: creación y configuración de simulacros, armado con preguntas publicadas, duración, intentos, fechas y publicación controlada por base de datos.
- `instrumentos-imprimibles.js`: impresión de cuadernillos y hojas de respuesta para simulacros publicados; consulta únicamente preguntas/opciones y nunca las claves de respuesta.
- `mi-espacio.js`: panel estudiantil con intentos temporizados, guardado de respuestas, entrega y calificación automática en PostgreSQL; las claves de respuesta no se exponen al navegador.
- `vinculos-estudiantes.js`: verificación administrativa entre la cuenta Auth con rol estudiante y su ficha escolar; suspensiones y reactivaciones.
- `mi-espacio.js`: panel personal con vinculación académica, asistencia, clases, calificaciones y simulacros, protegido por vínculo verificado.
- `recursos.js`: biblioteca de aprendizaje con archivos privados y enlaces externos, limitada por asignación y vinculación académica; los archivos se autorizan en Supabase Storage y en la tabla de metadatos.
- `offline.js` y `sw.js`: shell instalable, almacenamiento local cifrado AES-GCM, contexto institucional local con vigencia máxima de 12 horas, cola de asistencia y creación offline de borradores de planeación; los portales de estudiante y acudiente permiten lectura desde caché cifrada. Al reconectar, las colas se sincronizan y el servidor vuelve a validar permisos mediante RLS.
- `MODULARIDAD_Y_CONTRATOS.md`: límites, contratos y organización modular.
- `INFRAESTRUCTURA_Y_ENTORNOS.md`: entornos e infraestructura vigente.
- `MODELO_AUTORIZACION.md`: membresías, roles, invitaciones y auditoría.
- `CONTRATO_SUPABASE.md`: esquema y reglas de integración de datos.
- `ALCANCE_FUNCIONAL_AULAICFES_A_ANIA.md`: inventario de capacidades a construir, sin reutilizar datos ni autorización heredada.

## Dominios previstos
Configuración institucional; estructura académica; docentes y asignaciones; vinculación académica y estudiantes; asistencia y convivencia; currículo; evaluación; aula virtual y recursos; informes y analítica; comunicación; documentos; sincronización offline segura. Cada dominio se implementará y probará de forma independiente.

## Estado
La base de datos exclusiva de ANIA y los dominios institucionales, académicos, de asistencia y evaluación están conectados. Se añadieron agenda de clases virtuales, seguimiento de cobertura curricular derivada de planes de área, planes individuales de mejoramiento académico e instrumentos imprimibles de evaluación. La plataforma continúa en construcción. El modo offline cubre el shell, captura diferida de asistencia, creación de borradores de planeación y lectura en caché de los portales de estudiante y acudiente, siempre después de haber sincronizado previamente los datos y la autorización. La biblioteca de recursos requiere conexión para publicar y descargar archivos. Las entregas de actividades pueden quedar en cola cifrada local y se revalidan al sincronizar. Los simulacros, banco de preguntas, calificación, invitaciones y cambios administrativos siguen requiriendo internet. Las colas se cifran localmente y la base de datos vuelve a validar identidad, membresía y permisos al sincronizar. No se debe considerar terminada la autenticación ni la autorización hasta completar pruebas end-to-end con cuentas reales, dos instituciones aisladas, pruebas negativas de acceso y revisión de recuperación de cuenta. No se han creado registros académicos ficticios.


## Revisión de hojas de respuesta

El módulo `revision-hojas.js` permite a docentes y responsables autorizados cargar fotografías o PDF de hojas de respuesta de simulacros, asociarlas opcionalmente a una vinculación académica y registrar una revisión manual. Los archivos viven en el bucket privado `ania-answer-sheets` (20 MiB máximo; JPG, PNG, WEBP y PDF), con RLS tanto en metadatos como en Storage. No hay OCR, lectura automática de marcas ni transferencia automática de puntajes al boletín; la puntuación manual queda como dato de revisión hasta una integración académica posterior con controles propios.


## Reconocimientos y menciones

`reconocimientos.js` administra menciones honoríficas internas por vinculación académica: cuadro de honor, excelencia, participación, logros, progreso y liderazgo. Los registros se crean como borrador, la emisión queda auditada y la revocación exige permiso de gestión. Los reconocimientos emitidos se imprimen con la identidad de la institución. No sustituyen títulos, diplomas de grado ni certificados oficiales y no requieren ni simulan firmas o sellos oficiales.


## Conversaciones de comunicados

El módulo `comunicados.js` ahora admite respuestas en cada comunicado publicado. Las respuestas son visibles solo para quienes pueden consultar el comunicado, quedan vinculadas a la institución y al comunicado, y se conservan como historial sin edición ni borrado desde el cliente. No es un chat privado persona a persona ni admite adjuntos; es un hilo de conversación compartido con los destinatarios del comunicado.


## Plan personal de estudio

`plan-estudio.js` permite al estudiante crear metas personales vinculadas a su vinculación académica activa, asignatura opcional y fecha objetivo. Puede pausar, reanudar y completar cada meta. Las reglas RLS limitan la escritura al estudiante vinculado; docentes, directivos y acudientes solo pueden consultar dentro de sus permisos institucionales, asignación o vínculo familiar verificado.

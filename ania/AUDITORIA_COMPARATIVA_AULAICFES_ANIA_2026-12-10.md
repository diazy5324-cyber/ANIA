# Auditoría funcional comparativa: AulaICFES/Aula360 → ANIA
Fecha: 10 de diciembre de 2026
Rama auditada: ania-foundation
Fuente principal: `aulaicfes-main.zip` (9,003,377 bytes; 154 entradas). Fuente secundaria: `AulaICFES.zip` (44,169 bytes; solo hoja.js, omr.js, index.html y styles.css). La captura del panel docente se usa como referencia visual adicional.

## 1. Alcance real del ZIP
El proyecto principal contiene pantallas y módulos de cursos, estudiantes, asistencia, horarios, planeación/diario, clases y talleres con IA, banco de preguntas, carga de preguntas, exámenes/simulacros, calificación, guías, virtualidad, permisos, mensajes, biblioteca, formatos, planillas, informes/periodos, cobertura documental y Centro de Laboratorios. Incluye archivos específicos de motores de Matemáticas, Física y Química, además de Biología y otras experiencias documentadas.
El inventario de pantallas del ZIP describe para docente: Inicio, Cursos, Asistencia, Horario, Planeador, Clase IA, Taller IA, Simulacros, Diagnósticos, Periodo, Imprimir, Calificar, Banco, Subir preguntas, Virtual, Guías, Permisos, Mensajes y Perfil.

## 2. Comparación con ANIA (código y rutas del branch)
| Capacidad del panel fuente | Situación encontrada en ANIA | Acción / criterio |
|---|---|---|
| Cursos y estudiantes | Existe en Estudiantes, Estructura académica y asignaciones docentes | Reutilizar; no duplicar |
| Asistencia | Existe `asistencia.js` | Reutilizar |
| Horario | Existe `horarios.js` | Reutilizar |
| Planeador / planes de área | Existen `planeacion-clases.js` y `plan-estudio.js` | Reutilizar; verificar flujo docente completo |
| Formatos institucionales / planillas imprimibles | Hay Documentos e Instrumentos imprimibles, pero no se verificó equivalencia completa con formatos parametrizados y planillas de Aula360 | Brecha funcional por validar/desarrollar |
| Herramientas con IA: clase y taller | No se encontró módulo docente dedicado equivalente a `clase_ia.js` y `taller_ia.js` en el árbol ANIA revisado | Brecha prioritaria; requiere servicio de IA seguro del lado servidor |
| Banco de preguntas y carga | Existe `banco-preguntas.js` | Reutilizar; auditar importación Word/PDF y flujo de revisión |
| Exámenes / simulacros / calificación | Existen `evaluaciones.js`, `simulacros.js`, `calificacion-rubricas.js`, `revision-hojas.js` e `instrumentos-imprimibles.js` | Reutilizar; consolidar el flujo de creación→aplicación→calificación |
| Periodos e informes | Existe `informes.js` y cierre académico | Reutilizar; revisar informes por periodo para docente |
| Cobertura curricular | Existe `cobertura-curricular.js` | Reutilizar |
| Laboratorios | Existe `laboratorios.js` | Requiere comparación de simuladores/experiencias, no basta con el nombre del módulo |
| Salas de debate y experiencias colaborativas | Existe `espacios-academicos.js` | Auditar contra debates, presencia, respuestas y evaluación descritos en el ZIP |
| Mensajería | Existe `mensajeria.js` privada institucional | Reutilizar. No crear rol acudiente ni acceso de acudientes; mantener los seis roles oficiales |
| Mensajes a familias | Aula360 lo ofrece, pero ANIA no tendrá rol acudiente | No copiar como portal/rol. Si se aprueba más adelante, diseñar comunicación institucional unidireccional a contactos autorizados, con privacidad y consentimiento |
| Permisos docentes | No se identificó módulo específico equivalente a `permisos.js` en ANIA | Brecha por validar; puede integrarse como solicitud y aprobación de novedades/ausencias académicas |
| Biblioteca / recursos | Existe `recursos.js` | Verificar carga, organización y biblioteca documental completa |
| Soporte técnico | No se identificó módulo equivalente de soporte dentro del panel docente | No es núcleo académico; decidir si se incorpora como mesa de ayuda institucional |
| Perfil | Hay autenticación y contexto de usuario; no se verificó una pantalla docente de perfil con todos los campos | Verificar antes de construir |

## 3. Capacidades de laboratorios descritas en el ZIP
El documento técnico de Aula360 describe 13 espacios: Química, Física, Biología, Matemáticas, Lectura Crítica, English Lab, Educación Física, Ética y Filosofía, Democracia, Política, Ciencias Sociales, Competencias Ciudadanas, Arte y Cultura. También documenta constructor de experiencias, evidencias, rúbricas, tutor IA, actividades por asignatura, asistencia al laboratorio, salas de debate, presencia en vivo, respuestas/refutaciones, voz a texto y lectura en voz alta, calificación docente del debate, gráficas de Matemáticas/Física, simuladores propios y un catálogo amplio de Química por grados.
ANIA ya tiene módulos llamados Laboratorios y Espacios académicos, pero el inventario del repositorio por sí solo no demuestra que todos esos comportamientos y simuladores estén implementados. Deben auditarse por capacidad y no marcarse como completos por tener una pantalla.

## 4. Brechas priorizadas para incorporar a ANIA
1. **Herramientas docentes con IA**: planificador/clase IA y taller/guía IA. Implementación solo mediante backend/Edge Function; claves de proveedor nunca en navegador. El docente revisa y aprueba todo contenido generado.
2. **Permisos y novedades docentes**: solicitud, adjuntos opcionales, estado, aprobación por coordinador/rector, historial y notificaciones. No confundir con permisos de acceso al sistema.
3. **Formatos y planillas institucionales**: plantillas editables, datos de institución/periodo/docente/grupo, vista previa e impresión/exportación. Reutilizar Documentos e Instrumentos cuando corresponda.
4. **Auditoría profunda del Centro de Laboratorios y Espacios**: inventario de cada simulador y actividad, guardado de evidencias, rúbricas, debates, controles de acceso y comportamiento móvil/offline.
5. **Perfil docente y biblioteca**: comprobar campos, documentos y permisos antes de ampliar.

## 5. Reglas de integración
- Mantener ANIA como plataforma independiente, con su marca, arquitectura y base de datos.
- Mantener exactamente los seis roles oficiales: administrador general, rector, coordinador académico, docente, secretaria y estudiante.
- No copiar suscripciones, pagos, módulos comerciales ni cuentas/roles de acudientes.
- No copiar tablas, claves, usuarios, secretos, ni dependencias de Aula360. Reimplementar sobre el esquema ANIA y sus políticas RLS.
- No declarar una función lista solo porque exista un botón o una ruta.
- Toda modificación debe probarse en Preview; no desplegar a Producción sin autorización expresa.

## 6. Estado
Esta auditoría establece brechas funcionales a partir de los archivos disponibles. No constituye una prueba de aceptación de cada pantalla ni de los servicios externos del proyecto fuente. Las brechas se implementarán en ANIA por etapas integradas, empezando por Herramientas docentes con IA y Permisos/Novedades, y continuando con Formatos/Planillas y la auditoría de laboratorios.


## 7. Segunda fuente: aulaicfes-profesional-listo-para-github-vercel.zip (18 entradas)
Revisión realizada sobre el archivo recibido el 10 de diciembre de 2026. Este paquete no es una copia completa de la aplicación inicial: contiene una edición visual profesional y un conjunto compacto de 18 entradas, con index.html, styles.css, config.js, módulos de horarios, banco, OMR, administración escolar y plantillas. Su guía de despliegue indica expresamente que no incluye el esquema, las políticas RLS, funciones, triggers ni objetos de Storage requeridos; no se puede conectar a una base vacía cambiando solamente la URL y la clave.

### Capacidades nuevas confirmadas en el segundo ZIP
- **Motor de horarios** (horario.js): optimización heurística, asignación de horas semanales, prevención de choques de docente/grupo/aula, disponibilidad docente, restricciones obligatorias y preferidas, máximos diarios, bloques dobles, revisión de factibilidad, conflictos explicados y verificador independiente.
- **Importación de horarios** (horarios.js, horarios_archivo.js, plantilla_horarios.xlsx): lectura de Excel/CSV, Word DOCX y PDF con texto; vista previa de lo interpretado y selección de registros antes de guardar. Los PDF escaneados no se interpretan como texto.
- **Lectura óptica OMR** (omr.js): procesamiento de imagen, detección y enderezado de hoja, lectura de marcas, identificación, clasificación de respuestas y cálculo de resultados. Debe validarse con los modelos de hojas y las claves correctas antes de usarla para calificar oficialmente.
- **Banco documental por paquetes** (banco.js): carga de ZIP de bancos, extracción de imágenes/páginas, almacenamiento y consulta de claves pendientes de cotejo.
- **Administración escolar** (colegio.js): consulta agregada de cursos, simulacros, resultados, exámenes impresos y asistencia; no sustituye la administración institucional ANIA.
- **Plantillas** (plantillas.js): conjunto de plantillas/documentos de impresión del proyecto fuente.

### Comparación adicional con ANIA
| Capacidad | Estado comprobado en ANIA | Decisión |
|---|---|---|
| Motor de propuesta de horarios | ANIA ya tenía programación manual y restricciones SQL de cruces. Se agregó un generador inicial de propuestas basado en horas semanales activas; distribuye las franjas y evita cruces de grupo/docente antes de guardar. | Incorporado en primera etapa. Aún no iguala el motor fuente: faltan disponibilidad configurable, aulas, bloques dobles, restricciones preferidas/obligatorias, explicación avanzada y verificador independiente. |
| Importador de horarios Excel/Word/PDF | No encontrado como flujo completo en ANIA. | Siguiente mejora: importación con vista previa y validación; sin escrituras parciales ni dependencias del Supabase fuente. |
| OMR y calificación de hojas fotografiadas | revision-hojas.js solo recibe archivos privados y permite revisión manual. No contiene OCR/OMR ni calificación automática por imagen. | Brecha prioritaria; implementar como módulo de análisis asistido con revisión humana obligatoria, trazabilidad y conjunto de pruebas. No publicar puntajes automáticos sin validación. |
| Banco documental de páginas/paquetes ZIP | banco-preguntas.js gestiona preguntas estructuradas; no se verificó extracción de paquetes documentales y páginas equivalente. | Evaluar incorporación como biblioteca de documentos fuente, separada del banco de ítems y de sus claves privadas. |
| Membretes y versiones de impresión | instrumentos-imprimibles.js ya genera instrumentos, pero no se confirmó equivalencia completa con membretes por colegio y múltiples versiones individualizadas del segundo ZIP. | Ampliar tras revisar el módulo y su esquema actual, sin duplicar plantillas existentes. |
| Panel agregado de supervisión escolar | ANIA dispone de informes, seguimiento, boletines y tableros propios por rol. | Mantener los módulos ANIA y comprobar cobertura de indicadores; no copiar las consultas ni tablas profiles, courses, attempts, roster o attendance del proyecto fuente. |

### Alcance real de la primera incorporación
El generador inicial de ANIA se integra en horarios.js, utiliza ania_teacher_assignments.weekly_hours, grupos y asignaturas institucionales, produce una vista previa y guarda las franjas en ania_class_schedules en una sola operación. No sustituye ni elimina horarios existentes. La base de datos vuelve a validar permisos y cruces al insertar. Las horas fraccionarias se reportan como incidencia porque la primera versión trabaja con bloques completos. Su aceptación final requiere probarlo con asignaciones y horarios reales.

### Restricciones de portabilidad
- El paquete declara que necesita migrar tablas, RLS, funciones, triggers y buckets del proyecto AulaICFES. Ninguno de esos elementos se importa a ANIA.
- Los nombres de roles y tablas de AulaICFES (prof, est, profiles, courses, roster, attempts, attendance, etc.) no son el contrato de autorización de ANIA.
- Se conserva el modelo de seis roles de ANIA y se adaptan las funciones a tablas ania_*, membresías, asignaciones y permisos existentes.
- La segunda fuente acredita código y pantallas, no pruebas completas de autenticación, permisos ni operación en producción.


## 8. Segunda etapa implementada en ANIA: importación de horarios
Fecha: 10 de diciembre de 2026. Commit: `83281cb7b4188695410546e2c751733b06655ceb`.

- Se añadió a `horarios.js` un importador de archivos CSV, XLSX y XLS, con lectura de la primera hoja del libro.
- La plantilla debe incluir las columnas obligatorias `Grupo`, `Asignatura`, `Día`, `Inicio` y `Fin`. Son opcionales `Docente`, `Aula`, `Vigente desde` y `Vigente hasta`. Cuando existen asignaciones múltiples para grupo y asignatura, el docente exacto permite resolver la coincidencia.
- La importación solo se ofrece a perfiles con permisos de gestión institucional de horarios. Se cotejan grupos, asignaturas y asignaciones activas con los datos de la institución ANIA seleccionada.
- La vista previa identifica filas inválidas, días/horas no reconocidos, asignaciones inexistentes o ambiguas, fechas inconsistentes y cruces con horarios activos o con otras filas del archivo.
- La escritura es una sola operación de inserción; no se guarda ninguna fila si el archivo presenta incidencias. PostgreSQL y RLS siguen siendo la autoridad final para permisos e integridad.
- Se inspeccionó el esquema de `ania_class_schedules`: `created_by` tiene valor predeterminado `auth.uid()`; la política INSERT exige que corresponda al usuario autenticado y que tenga permiso `schedule.manage.institution`.
- Se actualizó el caché de la PWA a `ania-shell-v118`.
- Se validó la sintaxis JavaScript con `new Function`. Vercel Preview quedó `READY` en `https://ania-q8rz8u4t4-yerson-morenomosquera-ania.vercel.app`? No: el despliegue de esta etapa es `https://ania-q8rz8u4t4-yerson-morenomosquera-ania.vercel.app` y respondió HTTP 200 al consultar el HTML y el módulo `horarios.js`.

### Límites pendientes
- Esta etapa no interpreta DOCX ni PDF; se deja explícito en la interfaz para evitar afirmar compatibilidad inexistente. La importación de PDF/Word y las plantillas guiadas quedan para una siguiente etapa.
- No se ha hecho una prueba de aceptación con un archivo de horarios real de la institución ni con una cuenta coordinadora/rectora. El Preview carga, pero la operación con datos reales todavía requiere esa validación.
- El importador de ANIA no importa docentes, grupos ni asignaturas nuevos; exige que las asignaciones académicas ya existan en ANIA para evitar crear vínculos implícitos o cuentas.

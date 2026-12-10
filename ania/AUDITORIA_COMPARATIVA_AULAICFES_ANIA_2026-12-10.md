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

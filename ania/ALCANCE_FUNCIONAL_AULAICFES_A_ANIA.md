## Alcance vinculante de ANIA — exclusivamente académico

ANIA es una plataforma de enseñanza, aprendizaje, evaluación y seguimiento académico. Esta definición prevalece sobre cualquier inventario histórico de funciones de AulaICFES incluido más abajo.

**Incluye:** estructura académica mínima; vinculación académica de estudiantes a grupos y años; docentes y asignaciones; currículo y planeación; horarios; asistencia; actividades y entregas; recursos de aprendizaje; clases virtuales; evaluación, banco de preguntas y simulacros; calificaciones y boletines; observaciones y acompañamiento pedagógico; planes de mejoramiento; informes académicos; comunicaciones escolares; documentos que acrediten hechos académicos; identidad, permisos, auditoría y operación offline como capacidades técnicas de soporte.

**No incluye:** cobro de matrícula o pensiones, cartera, facturación, contabilidad, nómina, pagos, tesorería, compras, inventarios comerciales, contratos laborales, admisiones comerciales, CRM, suscripciones facturables ni gestión financiera. No se crearán módulos ni tablas para esos procesos.

La expresión interna «matrícula» puede permanecer en nombres técnicos heredados como `ania_enrollments` mientras se evalúa una migración segura; en la interfaz y documentación funcional se utilizará **«vinculación académica»**. Esta vinculación solo relaciona al estudiante con institución, año lectivo y grupo para habilitar sus procesos académicos; no representa matrícula financiera ni genera obligaciones de pago.

Los roles de administración institucional o apoyo existen únicamente para configurar la estructura académica, gestionar accesos y custodiar registros académicos dentro de sus permisos. No convierten ANIA en un sistema de administración financiera o administrativa general.

---

# ANIA — Alcance funcional y reorganización de AulaICFES

## Propósito
Este documento define cómo ANIA recuperará y mejorará las capacidades funcionales encontradas en la aplicación heredada AulaICFES. ANIA es un producto independiente, con marca, interfaz, arquitectura y autorización propias. No se debe convertir la aplicación heredada en ANIA ni copiar su identidad KAIRUNA/AulaICFES.

## Principios de transición
1. Conservar las capacidades útiles; no trasladar automáticamente defectos, dependencias ni reglas de acceso heredadas.
2. Reorganizar por dominios y por rol, evitando que un mismo menú mezcle funciones administrativas, pedagógicas y del estudiante.
3. Mantener una sola fuente de verdad para estudiantes, matrículas, grupos, cursos, asignaturas, evaluaciones y resultados.
4. Cada acción sensible debe autorizarse en servidor y limitarse a la institución correspondiente.
5. La IA propone y explica; el docente o directivo autorizado revisa y confirma cualquier cambio oficial.
6. La operación sin conexión debe guardar una cola local cifrada/aislada, con identificadores idempotentes, sincronización verificable y resolución de conflictos. Nunca mostrar una escritura como sincronizada si el servidor no la confirmó.
7. Proteger datos de menores y no exponer documentos, calificaciones ni información personal en directorios públicos.
8. Los módulos se implementan por etapas, con pruebas y datos de demostración separados de los registros oficiales.

## Funcionalidades encontradas en AulaICFES

### 1. Espacio del estudiante
- Simulacros y tareas asignadas.
- Simulacros de preparación Saber 11.
- Exámenes virtuales y talleres/entregas cuando se habilita el modo virtual.
- Consulta de asistencias y notas.
- Plan personal de estudio.
- Laboratorios y guías de trabajo.
- Estadísticas de desempeño, logros, medallas y ranking.
- Clases virtuales y acceso a sesiones en vivo.
- Modo virtual y seguimiento de entregas.

### 2. Espacio docente
- Panel docente.
- Gestión de cursos y estudiantes.
- Creación y asignación de simulacros y tareas.
- Impresión de instrumentos y hojas de respuesta.
- Calificación de hojas por fotografía.
- Consulta, creación, carga y clasificación de preguntas.
- Banco de preguntas por grado y asignatura, con revisión/publicación y visibilidad controlada.
- Talleres, asistencia a clase y registro de asistencia docente.
- Horario docente.
- Clase virtual con enlace de reunión y chat.
- Planeación, diario y recursos pedagógicos.
- Comunicación y mensajes.
- Seguimiento del progreso del grupo.

### 3. Espacio directivo y coordinación
- Panel institucional y vistas por colegio.
- Gestión de docentes, rectores y coordinadores, con estados de aprobación en el sistema heredado.
- Consulta de grupos, cursos y estudiantes.
- Gestión de listados e importación de registros.
- Informes académicos y de seguimiento.
- Horarios, asistencia y revisión de actividad institucional.
- Gestión de permisos y delegaciones administrativas.
- Observaciones, acompañamiento y seguimiento pedagógico.
- Certificados, diplomas, menciones y documentos institucionales.
- Reuniones y comunicación con la comunidad.
- Herramientas de control y revisión de registros.

### 4. Administración de plataforma
- Gestión y aprobación de cuentas/roles.
- Administración del banco de preguntas y paquetes.
- Auditoría y soporte.
- Suscripciones, cuentas y estado de acceso.
- Catálogos de áreas, asignaturas, grados y entidades territoriales.
- Configuración de documentos y formatos.
- Herramientas de analítica, reportes y seguimiento.

### 5. Capacidades transversales y técnicas
- Importación de listados y datos tabulares, con revisión de filas inválidas y duplicados.
- Exportación e impresión de informes, listados, pruebas y hojas de respuesta.
- Preguntas con imágenes y recursos adjuntos.
- Gráficas de desempeño y seguimiento por asignatura.
- Notificaciones, mensajes y actualización en tiempo real.
- Componentes de biblioteca, guías y recursos.
- Soporte de trabajo offline mediante service worker/capa offline heredada; su diseño debe revisarse y reconstruirse para ANIA con sincronización segura.
- Integraciones de pago/suscripción existentes en la aplicación heredada: evaluar por separado; no activar ni copiar cobros en ANIA sin definir primero el modelo comercial.

## Organización objetivo de ANIA

| Dominio ANIA | Capacidades que agrupa |
|---|---|
| Gobierno institucional | Instituciones, sedes, jornadas, periodos, grados, grupos, calendario, parámetros y permisos. |
| Comunidad educativa | Docentes, estudiantes, acudientes, personal administrativo, membresías e invitaciones. |
| Gestión académica | Áreas, asignaturas, intensidad horaria, asignaciones, horarios, currículo y planes de área. |
| Aula y aprendizaje | Cursos, recursos, guías, biblioteca, talleres, tareas, clases virtuales, chat y entregas. |
| Evaluación | Banco de preguntas, clasificación, revisión, instrumentos, simulacros, pruebas virtuales, rúbricas y calificación. |
| Seguimiento | Asistencia, notas, observaciones, trayectoria, alertas, planes de mejoramiento y acompañamiento. |
| Analítica e informes | Resultados por estudiante/grupo/área/institución, tendencias, exportación e impresión. |
| Documentos institucionales | Listados, certificados, boletines, diplomas, menciones, formatos y reportes oficiales. |
| Administración ANIA | Gestión de plataforma, auditoría, soporte, configuración y facturación futura. |
| Inteligencia educativa | Asistencia para planeación, generación/revisión de preguntas, análisis y recomendaciones supervisadas. |
| Operación offline | Consulta de datos autorizados, captura temporal, cola de sincronización, reintentos y resolución de conflictos. |

## Experiencias por rol

### Administrador de plataforma
Administra instituciones, configuración global, soporte, auditoría y membresías de alto nivel. No debe acceder por defecto al contenido académico personal de todos los estudiantes.

### Rector / directivo
Gestiona su institución, sedes, estructura, personal, grupos, calendario, informes, seguimiento, documentos y delegaciones. Solo dentro de su institución y permisos asignados.

### Coordinador académico
Administra y acompaña procesos académicos autorizados: asignaciones, planes, evaluación, horarios, seguimiento docente y resultados.

### Secretaría / personal administrativo
Accede únicamente a los procedimientos delegados: directorios internos, matrículas/listados, certificados, documentos y reportes autorizados.

### Docente
Ve sus grupos y asignaturas asignados; registra asistencia, planeación, actividades, evaluaciones, notas y observaciones; gestiona materiales y comunicación con sus estudiantes.

### Estudiante
Ve sus cursos, tareas, guías, evaluaciones, resultados, asistencia, plan de estudio y recursos. No ve información de otros estudiantes salvo funciones expresamente autorizadas.

### Acudiente
Futuro rol para consultar únicamente la información de los estudiantes vinculados y autorizados.

## Mejoras obligatorias frente a la aplicación heredada
- Separación estricta de datos por institución y rol.
- Permisos de servidor/RLS; el rol visible en pantalla no autoriza.
- Invitaciones y provisión de cuentas por administradores autorizados; sin autoasignación de rol.
- Auditoría de cambios de notas, asistencia, matrículas, permisos y documentos.
- Flujos de importación con vista previa, validación, deduplicación, reporte de filas omitidas y confirmación.
- Historial de versiones para evaluaciones, preguntas y planeaciones.
- Evaluación con rúbricas y trazabilidad de correcciones.
- Accesibilidad, diseño adaptable y navegación coherente por rol.
- Funcionamiento offline explícito, con indicador de estado y sincronización verificable.
- Datos de demostración aislados; nunca mezclar pruebas con estudiantes reales.
- Exportaciones con filtros, permisos y registro de auditoría.
- No depender de columnas heredadas de perfil que puedan permitir escalamiento de privilegios.

## Fases de implementación

### Fase 1 — Fundación segura
- Identidad visual, navegación y autenticación.
- Modelo institucional, membresías, roles y permisos.
- Directorio público de instituciones separado de los datos privados.
- Estructura académica persistente.
- Gestión de docentes, estudiantes y grupos.
- Entorno de pruebas independiente antes de migraciones.

### Fase 2 — Gestión académica y aula
- Áreas, asignaturas, carga docente, horarios y planes de área.
- Cursos, guías, recursos, tareas, talleres, entregas y comunicación.
- Asistencia y seguimiento académico.

### Fase 3 — Evaluación
- Banco de preguntas con imágenes, clasificación y revisión.
- Simulacros, pruebas, hojas de respuesta e impresión.
- Calificación fotográfica asistida con confirmación docente.
- Resultados, rúbricas, estadísticas y planes de mejoramiento.

### Fase 4 — Gestión institucional avanzada
- Informes, listados, importaciones/exportaciones.
- Certificados, boletines, diplomas y formatos.
- Observaciones, reuniones, delegaciones y auditoría.

### Fase 5 — Inteligencia y offline
- IA educativa con revisión humana y trazabilidad.
- Modo offline por módulos, cola idempotente, sincronización y conflictos.
- Alertas e indicadores institucionales.

## Estado actual verificado
- ANIA tiene una fundación visual separada en `/ania` dentro del repositorio `diazy5324-cyber/ANIA`, rama `ania-foundation`.
- Ya existen prototipos locales de configuración institucional, estructura académica, docentes/asignaciones y gestión académica.
- Estos prototipos no guardan registros oficiales ni están conectados a una autorización institucional completa.
- La rama `ania-foundation` contiene el desarrollo; la rama `main` debe permanecer protegida.
- El repositorio AulaICFES `proasech-gif/aulaicfes` es independiente y la conexión disponible es de solo lectura. No modificarlo ni presentarlo como repositorio ANIA.
- No se ha verificado un proyecto Vercel enlazado al repositorio ANIA ni un despliegue de preview activo.
- No se debe crear la cuenta docente solicitada en la base compartida heredada mientras ANIA no tenga un flujo de invitación/provisión seguro y un entorno de prueba aislado. La cuenta no se debe simular ni crear insertando manualmente un registro en `profiles`.

## Próximo bloque de desarrollo
1. Convertir el mapa funcional en navegación real por rol, con módulos y estados claramente diferenciados.
2. Completar el modelo persistente de institución, membresías, docentes, estudiantes, grupos y asignaciones en un entorno de pruebas.
3. Implementar invitaciones docentes seguras y crear la cuenta de prueba `proasech@gmail.com` mediante ese flujo, con contraseña temporal y cambio obligatorio al primer acceso.
4. Continuar con el aula docente: cursos, tareas, asistencia, recursos y planeación.
5. Después implementar banco de preguntas, simulacros y calificación fotográfica.


## Inventario ampliado verificado en el dashboard heredado
La revisión de `dashboard.js` permitió precisar más herramientas que deben entrar en el plan:

### Evaluación y preparación
- Centro de evaluación con exámenes diagnósticos, de clase, de periodo, simulacros, recuperaciones y talleres.
- Generación de exámenes con IA por tipo de evaluación.
- Simulacro Saber 11 completo y versión impresa con cuadernillos y hoja de respuestas.
- Simulacros semanales y diagnósticos por grupo.
- Selección de preguntas desde el banco, vista previa, publicación e impresión.
- Calificación con cámara/fotografía.
- Banco de preguntas con IA y carga de preguntas propias.

### Gestión pedagógica
- Documentos pedagógicos reglamentarios: planeador, observador, ficha de seguimiento y plan de área.
- Planeación diaria de clases, registro de desarrollo e historial compartible con rectoría/coordinación.
- Cobertura curricular individual y consolidada por docente, grado y asignatura.
- Preparación de clases con IA, recursos didácticos, juegos, mapas mentales y corrección de textos con rúbricas.
- Libro de texto/capítulos adaptados al grupo.
- Biblioteca compartida y guías descargables/subidas por grado.

### Seguimiento institucional
- Dashboard académico con actividad, promedio, distribución de resultados y tendencias.
- Consulta de grupos, estudiantes, listas, asistencia y notas.
- Auditoría/acompañamiento docente y revisión de la actividad por docente o coordinador.
- Observador del estudiante y ficha de seguimiento con plan de acción, avances y cierre.
- Análisis de resultados Saber 11 reales del ICFES y comparativos históricos de hasta diez años, sujetos a disponibilidad y licenciamiento de datos.
- Carga de resultados reales Saber 11 y generación de planes de mejoramiento.
- Informes de pruebas y periodos por estudiante y grupo.
- Horarios institucionales ajustables y publicación.
- Permisos, planillas, formatos del colegio y documentos con membrete.
- Diplomas, certificados, carnés y menciones de honor.
- Mensajes a familias, reuniones virtuales y biblioteca compartida.
- Cuentas provisionales para docentes/coordinadores en el sistema anterior; en ANIA se sustituirá por invitaciones seguras, vencimiento, aceptación y cambio de contraseña inicial.

### Operación offline heredada: qué conservar y qué corregir
El módulo heredado usa una base local IndexedDB para caché y cola de cambios, identifica operaciones pendientes, reintenta sincronización, muestra conflictos de actualización y permite preparar pantallas/datos antes de desconectarse. ANIA debe conservar esos objetivos, pero rediseñar las garantías:
- La cola debe registrar el usuario, institución, entidad, operación, versión base y clave idempotente.
- No se permitirá encolar operaciones privilegiadas ni cambios de autorización.
- El cliente no puede decidir que una operación quedó autorizada; servidor/RLS debe validarla al sincronizar.
- Los conflictos deben mostrar diferencias y exigir resolución explícita cuando corresponda; no sobrescribir cambios más nuevos.
- Los datos offline deben tener caducidad, aislamiento por cuenta y borrado seguro al cerrar sesión/cambiar de usuario.
- La sesión offline solo permite consultar datos previamente autorizados y no debe prolongar privilegios vencidos.
- La interfaz debe distinguir claramente: guardado local, pendiente, sincronizando, sincronizado, conflicto y error.
- No mostrar un mensaje de éxito definitivo antes de la confirmación del servidor.

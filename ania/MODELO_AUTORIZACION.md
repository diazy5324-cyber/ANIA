# ANIA — Modelo de autorización institucional

**Estado:** diseño objetivo; no desplegado en Supabase. No concede permisos por sí solo.

## 1. Principio de confianza
La sesión de Supabase Auth identifica al usuario. La autorización se resuelve exclusivamente en el servidor, a partir de relaciones vigentes y verificadas. El navegador nunca es autoridad para elegir usuario, rol, institución, grupo o alcance.

ANIA no debe tomar decisiones de autorización a partir de `profiles.role`, `profiles.is_admin`, `profiles.colegio_id` ni otros campos heredados mientras no se corrijan y prueben sus privilegios y políticas. El directorio público de instituciones es una excepción de lectura pública limitada a los campos aprobados.

## 2. Entidades objetivo (propuesta)
Las siguientes entidades son un contrato de diseño, no tablas existentes ni una migración ejecutada:

- **ania_memberships**: vínculo usuario–institución, estado (invited, pending, active, suspended, revoked), fechas de vigencia y creador.
- **ania_role_assignments**: rol asignado dentro de una membresía y alcance opcional (por ejemplo, coordinación académica); vigencia y estado.
- **ania_role_permissions**: catálogo administrado de permisos por rol; sin edición libre desde el cliente.
- **ania_invitations**: invitación de un solo uso, expiración, destinatario normalizado, institución y rol propuesto; nunca almacenar tokens en texto plano.
- **ania_audit_log**: actor, institución, acción, entidad, identificador, fecha y metadatos mínimos; sin contraseñas, tokens ni documentos personales innecesarios.

No crear estas tablas hasta revisar colisiones con el esquema existente, acordar nombres definitivos y probar migraciones en un entorno separado.

## 3. Roles de producto
- **platform_admin**: soporte global excepcional, con acciones justificadas y auditadas.
- **institution_admin**: rector o directivo con autoridad institucional validada.
- **academic_coordinator**: coordinación dentro de la institución y alcance asignado.
- **administrative_staff**: secretaría con permisos explícitos y delegación vigente.
- **teacher**: grupos, asignaturas y estudiantes asignados.
- **student**: información, recursos y resultados propios.
- **guardian**: vínculo verificado con estudiante; permanece deshabilitado hasta definir consentimiento y validación.

Estos identificadores son internos de ANIA y no se deben confundir con los valores históricos de `profiles.role`.

## 4. Flujo de alta y revocación
1. Un administrador institucional autenticado solicita una invitación.
2. Una RPC valida que el actor tenga permiso para invitar al rol y a la institución objetivo.
3. Se genera un token aleatorio de un solo uso, se almacena únicamente su hash y se establece una expiración corta.
4. El destinatario verifica el correo y acepta; el servidor enlaza el usuario Auth con la invitación vigente.
5. Una segunda validación activa la membresía y registra actor, fecha y origen.
6. Suspender o revocar invalida inmediatamente las operaciones posteriores; se conserva el registro de auditoría.

No habilitar autoasignación de roles, registro público con privilegios, ni aprobación por parámetros enviados por el navegador.

## 5. Reglas RLS y RPC
- Toda tabla institucional incluye o deriva una institución verificable.
- Las políticas obtienen `auth.uid()` de la sesión y consultan membresías activas; ignoran cualquier institución o rol aportado por el cliente.
- Las operaciones sensibles se encapsulan en RPC pequeñas, con validación de argumentos, `search_path` fijo, grants mínimos y auditoría.
- Evitar funciones `SECURITY DEFINER` genéricas; cada una debe tener propietario controlado, permisos mínimos y pruebas negativas.
- No otorgar UPDATE general sobre columnas que representen rol, institución, estado o privilegios.
- Separar permisos de lectura de directorio público de los permisos para acceder a expedientes y datos académicos.

## 6. Pruebas obligatorias antes de producción
- A no puede leer ni modificar datos de B.
- Cambiar rol o institución en DevTools no cambia el acceso.
- Membresía suspendida, revocada o vencida no autoriza operaciones.
- Una invitación expirada, reutilizada o dirigida a otro correo no se puede aceptar.
- Un docente no puede acceder a grupos no asignados.
- Secretaría solo ve permisos delegados y vigentes.
- Estudiante solo ve sus propios datos y recursos publicados.
- Los eventos sensibles quedan auditados sin registrar secretos.
- La desconexión y la sincronización offline no amplían permisos.

## 7. Fases de implementación
1. Revisar este contrato y mapear relaciones heredadas sin escrituras.
2. Crear migraciones aditivas en proyecto Supabase de pruebas.
3. Implementar RPC de invitación, aceptación, cambio de estado y consulta de permisos.
4. Escribir pruebas SQL de aislamiento y escalamiento negativo.
5. Revisar RLS y grants con dos instituciones de prueba.
6. Desplegar solo después de aprobación explícita y plan de reversión.

**Estado actual:** ANIA no usa los campos de perfil heredados para autorizar. No se han creado tablas, funciones, políticas ni migraciones nuevas en Supabase.

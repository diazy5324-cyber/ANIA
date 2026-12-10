# ANIA — Contrato de integración con Supabase

## Proyecto asignado
- Proyecto exclusivo ANIA: `mcfveaelmrwtmchekwbg`.
- URL: `https://mcfveaelmrwtmchekwbg.supabase.co`.
- El proyecto heredado AulaICFES `pmigzkhhqxzhspqmkbvf` permanece separado y no se utiliza para ANIA.
- Cliente web: publishable key pública en `ania/config.js`; nunca colocar `service_role` ni claves secretas en navegador o GitHub.

## Esquema ANIA observado
Las tablas actuales del esquema público usan prefijo `ania_`:
- Identidad y gobierno: `ania_profiles`, `ania_platform_admins`, `ania_memberships`, `ania_role_assignments`, `ania_invitations`, `ania_audit_log`.
- Instituciones: `ania_institutions`, `ania_campuses`.
- Estructura académica: `ania_academic_years`, `ania_grading_periods`, `ania_grade_levels`, `ania_academic_groups`, `ania_subjects`.

La inspección de solo lectura confirmó que las tablas anteriores existen y que RLS está habilitado en todas las tablas `ania_*` revisadas. RLS habilitado no significa que el modelo esté completamente probado: cada política, grant, función y relación debe validarse con pruebas de acceso permitido y denegado.

## Contrato por dominio
- **Identidad:** Supabase Auth autentica; `ania_profiles` guarda datos propios del perfil, no una fuente de autoridad para autoasignar roles.
- **Autorización:** `ania_memberships` define pertenencia a institución; `ania_role_assignments` asigna roles dentro de esa membresía; permisos efectivos se verifican en servidor.
- **Instituciones:** `ania_institutions` es la entidad institucional raíz. Las demás entidades institucionales deben incluir `institution_id` o tener una relación inequívoca hasta ella.
- **Académico:** sedes, años, periodos, grados, grupos y asignaturas son propiedad del dominio académico. No duplicar la misma entidad en otros módulos.
- **Auditoría:** `ania_audit_log` registra actor, institución, acción y recurso, sin secretos ni datos personales innecesarios.
- **Invitaciones:** `ania-invitations` realiza invitación y aceptación en servidor; tokens solo se almacenan como hash y tienen expiración.

## Reglas obligatorias
1. Toda solicitud sensible usa una sesión Auth validada en servidor.
2. Nunca confiar en UID, rol, institución, estado o alcance enviados libremente por el navegador.
3. Toda consulta institucional debe limitarse a membresías activas y permisos vigentes.
4. Las escrituras sensibles deben validar autorización en RLS o Edge Function/RPC de servidor.
5. No permitir autoasignación de roles ni registro público con privilegios.
6. No duplicar entidades entre módulos; cada dominio es dueño lógico de sus tablas y operaciones.
7. No habilitar escrituras offline oficiales hasta implementar allowlist por operación, idempotencia, conflictos y revalidación en servidor.
8. Los archivos deben ser privados y tener políticas por institución y dominio.
9. No copiar datos personales reales de menores desde AulaICFES ni enviarlos a servicios externos sin controles y fundamento aplicable.
10. Las claves secretas solo existen en servidor; la publishable key es la única clave que puede aparecer en el cliente.

## Función de invitaciones
- Nombre: `ania-invitations`.
- Estado observado: ACTIVE, `verify_jwt=true`.
- Acciones: `invite` y `accept`.
- Roles invitables: institution_admin, academic_coordinator, administrative_staff, teacher, student, guardian.
- El servidor valida correo confirmado, identidad, rol y autoridad del actor.
- La aceptación enlaza al usuario autenticado cuyo correo coincide con el destinatario.
- La membresía y asignación de rol se guardan en tablas ANIA y quedan auditadas.
- La función no se considera probada end-to-end hasta ejecutar casos reales controlados con cuentas autorizadas.

## Pruebas pendientes obligatorias
- Usuario autenticado sin membresía: no accede a módulos institucionales.
- Institución A no puede leer ni modificar datos de B.
- Docente solo accede a grupos/asignaturas asignados.
- Roles suspendidos o revocados pierden acceso.
- Invitación vencida, revocada, ya aceptada o dirigida a otro correo es rechazada.
- La aceptación repetida o concurrente no crea membresías ni roles duplicados.
- El selector de rol de la interfaz no concede permisos.
- Cierre de sesión y revocación se reflejan en rutas y operaciones.
- Pruebas offline no amplían privilegios después de una revocación.

## Separación del legado
No usar tablas `profiles`, `colegios`, `courses`, `roster` ni roles heredados de AulaICFES para autorizar ANIA. El esquema heredado se conserva exclusivamente para AulaICFES y no se modifica desde este proyecto.

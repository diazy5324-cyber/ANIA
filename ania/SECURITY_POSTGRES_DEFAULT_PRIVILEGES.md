# Privilegios predeterminados pendientes — ANIA

El proyecto ya tiene restringidos los privilegios predeterminados de objetos creados por `postgres`, y se verificó que los nuevos objetos creados por ese rol no hereden permisos de navegador.

Permanece pendiente el ACL predeterminado asociado al propietario `supabase_admin`. El intento de modificarlo desde la conexión administrativa disponible devolvió `permission denied to change default privileges`. No se forzó un cambio de propietario ni se intentó eludir esa restricción.

## Acción pendiente del propietario autorizado

Abrir el archivo `ania/SQL/OWNER_DEFAULT_PRIVILEGES_HARDENING.sql` en el SQL Editor del proyecto ANIA y ejecutarlo con una sesión que tenga autoridad para modificar los DEFAULT PRIVILEGES de `supabase_admin`.

El script solo modifica permisos por defecto para objetos futuros; no borra datos ni cambia tablas existentes. Después debe verificarse que en los ACL de `supabase_admin` no figuren `anon` ni `authenticated` para tablas, secuencias o funciones.

## Estado verificado

- Tablas existentes de perfiles, membresías y asignaciones de rol: `authenticated` conserva SELECT; no tiene INSERT, UPDATE ni DELETE.
- DEFAULT PRIVILEGES del rol `postgres`: corregidos y verificados.
- DEFAULT PRIVILEGES del rol `supabase_admin`: pendientes de autoridad del propietario.

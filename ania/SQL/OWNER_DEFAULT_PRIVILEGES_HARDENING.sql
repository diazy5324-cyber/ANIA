-- ANIA · endurecimiento de privilegios predeterminados del rol supabase_admin.
-- Ejecutar únicamente en SQL Editor con un rol que pueda modificar los DEFAULT PRIVILEGES
-- del propietario supabase_admin. La conexión actual de despliegue no tiene esa autoridad.
-- No elimina tablas ni modifica permisos de objetos ya existentes.

ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public
  REVOKE ALL ON TABLES FROM anon, authenticated;

ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public
  REVOKE ALL ON SEQUENCES FROM anon, authenticated;

ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public
  REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC, anon, authenticated;

-- Verificación posterior:
SELECT defaclrole::regrole AS owner_role,
       defaclnamespace::regnamespace AS schema_name,
       defaclobjtype,
       defaclacl
FROM pg_default_acl
WHERE defaclnamespace = 'public'::regnamespace
ORDER BY owner_role::text, defaclobjtype;

-- En filas del propietario supabase_admin no deben aparecer anon ni authenticated.

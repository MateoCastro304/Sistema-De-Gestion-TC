-- This is an empty migration.
-- CUIT único entre TODAS las fábricas (reemplaza el índice parcial que Prisma renombró).
DROP INDEX IF EXISTS "factory_customer_cuit_key";
CREATE UNIQUE INDEX "factory_customer_cuit_key" ON "factory_customer"("cuit");

-- Nombre único entre activas, sin distinguir mayúsculas ni acentos.
CREATE EXTENSION IF NOT EXISTS unaccent;

CREATE OR REPLACE FUNCTION immutable_unaccent(text)
RETURNS text
LANGUAGE sql IMMUTABLE PARALLEL SAFE STRICT
AS $$ SELECT unaccent('unaccent', $1) $$;

DROP INDEX IF EXISTS "factory_customer_name_active_key";
CREATE UNIQUE INDEX "factory_customer_name_active_key"
  ON "factory_customer"(lower(immutable_unaccent("name")))
  WHERE "is_active" = true;
-- La función que usa el índice único de nombre de fábrica llamaba a unaccent sin esquema.
-- pg_restore restaura con search_path vacío y no la encontraba: el índice no se creaba.
CREATE OR REPLACE FUNCTION public.immutable_unaccent(text)
RETURNS text
LANGUAGE sql IMMUTABLE PARALLEL SAFE STRICT
SET search_path = public, pg_catalog
AS $$ SELECT public.unaccent('public.unaccent'::regdictionary, $1) $$;

-- La función devuelve lo mismo que antes; se reconstruye el índice por seguridad.
REINDEX INDEX public.factory_customer_name_active_key;

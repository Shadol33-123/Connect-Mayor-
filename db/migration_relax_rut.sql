-- migration_relax_rut.sql
-- Relaja la validación del RUT para evitar errores de inserción temprana.
-- Permite RUT vacío '' tratándolo como NULL y sólo valida formato si longitud limpia >= 8.
-- Idempotente: reemplaza constraint existente si difiere.

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname='rut_length_check') THEN
    ALTER TABLE public.users_profile DROP CONSTRAINT rut_length_check;
  END IF;
  -- Nueva constraint: si rut es NULL o vacío -> OK. Si tiene 2-7 chars limpiados se rechaza.
  -- Si tiene >=8 limpiados, debe cumplir patrón cuerpo (7-8 dígitos) + DV (0-9K).
  ALTER TABLE public.users_profile ADD CONSTRAINT rut_length_check CHECK (
    rut IS NULL OR rut = '' OR (
      length(regexp_replace(upper(rut), '[^0-9K]', '', 'g')) >= 8 AND
      upper(regexp_replace(rut, '[^0-9K]', '', 'g')) ~ '^[0-9]{7,8}[0-9K]$'
    )
  );
END $$;

-- Normalizar: convertir '' a NULL
UPDATE public.users_profile SET rut = NULL WHERE rut = '';

-- Opcional: Formatear si existe función format_rut_sql
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_proc WHERE proname='format_rut_sql' AND pg_function_is_visible(oid)) THEN
    UPDATE public.users_profile SET rut = public.format_rut_sql(rut) WHERE rut IS NOT NULL;
  END IF;
END $$;

-- Verificación rápida (ejecutar manualmente si se desea)
-- SELECT rut, length(regexp_replace(upper(rut), '[^0-9K]', '', 'g')) AS clean_len FROM public.users_profile LIMIT 20;
-- Activar monetización (ejecutar aparte):
-- UPDATE public.app_settings SET monetization_enabled = true WHERE key='monetization_enabled';
-- Desactivar monetización:
-- UPDATE public.app_settings SET monetization_enabled = false WHERE key='monetization_enabled';
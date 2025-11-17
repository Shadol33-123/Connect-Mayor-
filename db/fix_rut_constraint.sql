-- Fix rut_length_check constraint on public.users_profile
-- Makes RUT optional (NULL allowed) and validates only if present.
-- Accepts 7 or 8 digits body plus DV (0-9 or K), allowing dots and dash in input.

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'rut_length_check'
  ) THEN
    ALTER TABLE public.users_profile DROP CONSTRAINT rut_length_check;
  END IF;

  -- Validate using cleaned string: keep digits and K, uppercase; expect 8-9 total chars (7/8 body + 1 DV)
  ALTER TABLE public.users_profile ADD CONSTRAINT rut_length_check CHECK (
    rut IS NULL OR upper(regexp_replace(rut, '[^0-9K]', '', 'g')) ~ '^[0-9]{7,8}[0-9K]$'
  );
END $$;

-- Optional: normalize existing data to formatted RUT if function exists
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_proc WHERE proname = 'format_rut_sql' AND pg_function_is_visible(oid)
  ) THEN
    UPDATE public.users_profile SET rut = public.format_rut_sql(rut);
  END IF;
END $$;

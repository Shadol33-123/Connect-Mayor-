-- RESET DATA SCRIPT (Supabase / Postgres)
-- Objetivo: dejar SOLO las tablas (esquema intacto y tablas vacías).
-- Ejecuta en el editor SQL de Supabase. Usa TRUNCATE IF EXISTS + RESTART IDENTITY CASCADE.
--
-- Por defecto: FULL RESET (borra TODO el contenido de tablas públicas, incl. lessons/units)
-- y elimina usuarios de auth (para recrearlos después).
-- Sección de SOFT RESET queda comentada al final por si se requiere.
--
-- Notas:
-- - RLS no afecta TRUNCATE cuando se ejecuta en el SQL editor con permisos de servicio.
-- - RESTART IDENTITY reinicia secuencias.
-- - CASCADE asegura limpieza de filas dependientes.
-- - El borrado de auth.users es destructivo (recrea usuarios después).

-- FULL RESET: borra contenido de TODAS las tablas públicas conocidas y deja el esquema vacío
BEGIN;
DO $$
DECLARE
  tbl text;
BEGIN
  -- Truncar solo si existen (evita errores si alguna tabla no está creada)
  PERFORM 1; -- no-op
  -- Grupo social/comunidad
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='post_likes') THEN
    EXECUTE format('TRUNCATE TABLE %I.%I RESTART IDENTITY CASCADE', 'public', 'post_likes');
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='post_saves') THEN
    EXECUTE format('TRUNCATE TABLE %I.%I RESTART IDENTITY CASCADE', 'public', 'post_saves');
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='comments') THEN
    EXECUTE format('TRUNCATE TABLE %I.%I RESTART IDENTITY CASCADE', 'public', 'comments');
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='posts') THEN
    EXECUTE format('TRUNCATE TABLE %I.%I RESTART IDENTITY CASCADE', 'public', 'posts');
  END IF;

  -- Mensajería/amistades
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='message_reads') THEN
    EXECUTE format('TRUNCATE TABLE %I.%I RESTART IDENTITY CASCADE', 'public', 'message_reads');
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='messages') THEN
    EXECUTE format('TRUNCATE TABLE %I.%I RESTART IDENTITY CASCADE', 'public', 'messages');
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='friend_requests') THEN
    EXECUTE format('TRUNCATE TABLE %I.%I RESTART IDENTITY CASCADE', 'public', 'friend_requests');
  END IF;

  -- Progreso y notificaciones
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='lesson_progress') THEN
    EXECUTE format('TRUNCATE TABLE %I.%I RESTART IDENTITY CASCADE', 'public', 'lesson_progress');
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='notifications') THEN
    EXECUTE format('TRUNCATE TABLE %I.%I RESTART IDENTITY CASCADE', 'public', 'notifications');
  END IF;

  -- Perfiles y catálogo
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='users_profile') THEN
    EXECUTE format('TRUNCATE TABLE %I.%I RESTART IDENTITY CASCADE', 'public', 'users_profile');
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='lessons') THEN
    EXECUTE format('TRUNCATE TABLE %I.%I RESTART IDENTITY CASCADE', 'public', 'lessons');
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='units') THEN
    EXECUTE format('TRUNCATE TABLE %I.%I RESTART IDENTITY CASCADE', 'public', 'units');
  END IF;
END$$;
COMMIT;

-- Eliminar todos los usuarios de autenticación (para recrearlos luego)
BEGIN;
  DELETE FROM auth.users;  -- Requiere permisos de servicio en Supabase
COMMIT;

-- Recomendado tras FULL RESET si quieres seed de referencia:
--   1) Ejecutar schema.sql (si hace falta)
--   2) migration_public_profile.sql
--   3) migration_notifications.sql
--   4) migration_community_posts.sql
--   5) seed_restructure_units.sql (o seed_unidad1_1.sql)
--   6) assign_canonical_slugs.sql

-- SOFT RESET (opcional): conserva lessons/units y perfiles, borra actividad
-- BEGIN;
-- DO $$
-- BEGIN
--   IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='post_likes') THEN
--     EXECUTE format('TRUNCATE TABLE %I.%I RESTART IDENTITY CASCADE', 'public', 'post_likes');
--   END IF;
--   IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='post_saves') THEN
--     EXECUTE format('TRUNCATE TABLE %I.%I RESTART IDENTITY CASCADE', 'public', 'post_saves');
--   END IF;
--   IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='comments') THEN
--     EXECUTE format('TRUNCATE TABLE %I.%I RESTART IDENTITY CASCADE', 'public', 'comments');
--   END IF;
--   IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='posts') THEN
--     EXECUTE format('TRUNCATE TABLE %I.%I RESTART IDENTITY CASCADE', 'public', 'posts');
--   END IF;
--   IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='message_reads') THEN
--     EXECUTE format('TRUNCATE TABLE %I.%I RESTART IDENTITY CASCADE', 'public', 'message_reads');
--   END IF;
--   IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='messages') THEN
--     EXECUTE format('TRUNCATE TABLE %I.%I RESTART IDENTITY CASCADE', 'public', 'messages');
--   END IF;
--   IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='friend_requests') THEN
--     EXECUTE format('TRUNCATE TABLE %I.%I RESTART IDENTITY CASCADE', 'public', 'friend_requests');
--   END IF;
--   IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='lesson_progress') THEN
--     EXECUTE format('TRUNCATE TABLE %I.%I RESTART IDENTITY CASCADE', 'public', 'lesson_progress');
--   END IF;
--   IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='notifications') THEN
--     EXECUTE format('TRUNCATE TABLE %I.%I RESTART IDENTITY CASCADE', 'public', 'notifications');
--   END IF;
-- END$$;
-- UPDATE public.users_profile SET total_xp = 0;
-- COMMIT;

-- Verificación rápida
-- SELECT count(*) FROM public.users_profile;
-- SELECT count(*) FROM public.lesson_progress;
-- SELECT count(*) FROM public.friend_requests;
-- SELECT count(*) FROM public.posts;
-- SELECT count(*) FROM public.notifications;

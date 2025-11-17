-- restructure_basic_level.sql
-- Idempotente: asegura Unidades 1..4 (nivel básico) y sus lecciones según especificación.
-- Orden de índices usado: 100.. para Unidad 1, 200.. para Unidad 2, 300.. para Unidad 3, 400.. para Unidad 4.
-- Ajusta títulos existentes, crea faltantes, asigna unit_id, level='basico', y asigna slugs legibles.
-- Ejecutar en Supabase SQL editor.

BEGIN;

-- Asegurar columna slug
ALTER TABLE public.lessons ADD COLUMN IF NOT EXISTS slug text;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE c.relname = 'lessons_slug_idx'
  ) THEN
    BEGIN
      CREATE UNIQUE INDEX lessons_slug_idx ON public.lessons(slug);
    EXCEPTION WHEN others THEN
      RAISE NOTICE 'Index lessons_slug_idx no creado (posibles duplicados)';
    END;
  END IF;
END$$;

-- =====================
-- Unidad 1: Interacción Básica (Teclado, Click, Puntero)
-- =====================
INSERT INTO public.units (title, description, order_index)
SELECT 'Unidad 1: Interacción Básica', 'Uso básico del teclado, entrenador de click y movimiento del puntero.', 100
WHERE NOT EXISTS (SELECT 1 FROM public.units WHERE title='Unidad 1: Interacción Básica');

-- Lección Teclado
INSERT INTO public.lessons (title, description, xp, order_index)
SELECT 'Uso básico del teclado', 'Ejercicio para escribir y borrar con límite de tiempo.', 50, 100
WHERE NOT EXISTS (SELECT 1 FROM public.lessons WHERE order_index=100);
-- Entrenador de Click
INSERT INTO public.lessons (title, description, xp, order_index)
SELECT 'Entrenador de click', 'Alterna clicks para completar objetivos gamificados.', 50, 101
WHERE NOT EXISTS (SELECT 1 FROM public.lessons WHERE order_index=101);
-- Movimiento del Puntero
INSERT INTO public.lessons (title, description, xp, order_index)
SELECT 'Movimiento del puntero', 'Mantén el puntero sobre un objetivo en movimiento.', 10, 102
WHERE NOT EXISTS (SELECT 1 FROM public.lessons WHERE order_index=102);

-- Ajustar títulos existentes por alias anteriores
UPDATE public.lessons SET title='Entrenador de click'
WHERE order_index=102 AND title ILIKE '%Clic%' AND title NOT ILIKE 'Entrenador de click';
UPDATE public.lessons SET title='Movimiento del puntero'
WHERE order_index IN (101,102) AND title ILIKE 'Moviendo el Puntero%' AND title <> 'Movimiento del puntero';

-- Slugs Unidad 1
UPDATE public.lessons SET slug='1-0-0-keyboard' WHERE order_index=100 AND (slug IS NULL OR slug <> '1-0-0-keyboard');
UPDATE public.lessons SET slug='1-0-1-clicker' WHERE order_index=101 AND (slug IS NULL OR slug <> '1-0-1-clicker');
UPDATE public.lessons SET slug='1-0-2-pointer' WHERE order_index=102 AND (slug IS NULL OR slug <> '1-0-2-pointer');

-- =====================
-- Unidad 2: Introducción a CONNECT Mayor
-- =====================
INSERT INTO public.units (title, description, order_index)
SELECT 'Unidad 2: Introducción a CONNECT Mayor', 'Inicio, creación de usuario, perfil, lecciones, progreso, ranking y comunidad.', 200
WHERE NOT EXISTS (SELECT 1 FROM public.units WHERE title='Unidad 2: Introducción a CONNECT Mayor');

-- Lecciones (200..204)
INSERT INTO public.lessons (title, description, xp, order_index)
SELECT 'Página de inicio y creación de usuario', 'Flujo de registro e inicio de sesión.', 30, 200
WHERE NOT EXISTS (SELECT 1 FROM public.lessons WHERE order_index=200);
INSERT INTO public.lessons (title, description, xp, order_index)
SELECT 'Perfil y configuración', 'Editar avatar, banner y preferencias.', 20, 201
WHERE NOT EXISTS (SELECT 1 FROM public.lessons WHERE order_index=201);
INSERT INTO public.lessons (title, description, xp, order_index)
SELECT 'Lecciones y progreso', 'Cómo ver y completar lecciones, XP ganado.', 30, 202
WHERE NOT EXISTS (SELECT 1 FROM public.lessons WHERE order_index=202);
INSERT INTO public.lessons (title, description, xp, order_index)
SELECT 'Ranking y comunidad', 'Ver ranking global y participar en comunidad.', 25, 203
WHERE NOT EXISTS (SELECT 1 FROM public.lessons WHERE order_index=203);

-- Slugs Unidad 2
UPDATE public.lessons SET slug='2-0-0-home-signup' WHERE order_index=200 AND (slug IS NULL OR slug <> '2-0-0-home-signup');
UPDATE public.lessons SET slug='2-0-1-profile-settings' WHERE order_index=201 AND (slug IS NULL OR slug <> '2-0-1-profile-settings');
UPDATE public.lessons SET slug='2-0-2-lessons-progress' WHERE order_index=202 AND (slug IS NULL OR slug <> '2-0-2-lessons-progress');
UPDATE public.lessons SET slug='2-0-3-ranking-community' WHERE order_index=203 AND (slug IS NULL OR slug <> '2-0-3-ranking-community');

-- =====================
-- Unidad 3: Exploración del Mouse
-- =====================
INSERT INTO public.units (title, description, order_index)
SELECT 'Unidad 3: Exploración del Mouse', 'Puntero explorador, click, doble click, scroll y arrastrar/soltar.', 300
WHERE NOT EXISTS (SELECT 1 FROM public.units WHERE title='Unidad 3: Exploración del Mouse');

INSERT INTO public.lessons (title, description, xp, order_index)
SELECT 'El Puntero Explorador', 'Explora áreas resaltadas siguiendo el puntero.', 15, 300
WHERE NOT EXISTS (SELECT 1 FROM public.lessons WHERE order_index=300);
INSERT INTO public.lessons (title, description, xp, order_index)
SELECT 'El Clic: Toca la Puerta', 'Ejercicio de precisión con clic simple.', 20, 301
WHERE NOT EXISTS (SELECT 1 FROM public.lessons WHERE order_index=301);
INSERT INTO public.lessons (title, description, xp, order_index)
SELECT 'El Doble Clic: La Llave Maestra', 'Domina el doble clic en objetivos cronometrados.', 25, 302
WHERE NOT EXISTS (SELECT 1 FROM public.lessons WHERE order_index=302);
INSERT INTO public.lessons (title, description, xp, order_index)
SELECT 'La Rueda Mágica (Scroll)', 'Navega listas con la rueda del mouse.', 15, 303
WHERE NOT EXISTS (SELECT 1 FROM public.lessons WHERE order_index=303);
INSERT INTO public.lessons (title, description, xp, order_index)
SELECT 'Arrastrar y Soltar', 'Coloca elementos en zonas objetivo.', 30, 304
WHERE NOT EXISTS (SELECT 1 FROM public.lessons WHERE order_index=304);

-- Slugs Unidad 3
UPDATE public.lessons SET slug='3-0-0-pointer-explorer' WHERE order_index=300 AND (slug IS NULL OR slug <> '3-0-0-pointer-explorer');
UPDATE public.lessons SET slug='3-0-1-click-door' WHERE order_index=301 AND (slug IS NULL OR slug <> '3-0-1-click-door');
UPDATE public.lessons SET slug='3-0-2-double-click-key' WHERE order_index=302 AND (slug IS NULL OR slug <> '3-0-2-double-click-key');
UPDATE public.lessons SET slug='3-0-3-magic-wheel' WHERE order_index=303 AND (slug IS NULL OR slug <> '3-0-3-magic-wheel');
UPDATE public.lessons SET slug='3-0-4-drag-drop' WHERE order_index=304 AND (slug IS NULL OR slug <> '3-0-4-drag-drop');

-- =====================
-- Unidad 4: Teclado Básico Avanzado (5 + extras de escritura)
-- =====================
INSERT INTO public.units (title, description, order_index)
SELECT 'Unidad 4: Teclado Básico', 'Backspace, espacio, enter, mayúsculas, caracteres especiales y atajos.', 400
WHERE NOT EXISTS (SELECT 1 FROM public.units WHERE title='Unidad 4: Teclado Básico');

INSERT INTO public.lessons (title, description, xp, order_index)
SELECT 'La Goma de Borrar (Backspace)', 'Practica borrar caracteres correctamente.', 20, 400
WHERE NOT EXISTS (SELECT 1 FROM public.lessons WHERE order_index=400);
INSERT INTO public.lessons (title, description, xp, order_index)
SELECT 'La Barra Espaciadora', 'Controla el espaciado entre palabras.', 15, 401
WHERE NOT EXISTS (SELECT 1 FROM public.lessons WHERE order_index=401);
INSERT INTO public.lessons (title, description, xp, order_index)
SELECT 'El Botón de ¡Acción! (Enter)', 'Usa Enter para confirmar y crear saltos.', 15, 402
WHERE NOT EXISTS (SELECT 1 FROM public.lessons WHERE order_index=402);
INSERT INTO public.lessons (title, description, xp, order_index)
SELECT 'Las Mayúsculas (Shift)', 'Escribe mayúsculas y símbolos.', 25, 403
WHERE NOT EXISTS (SELECT 1 FROM public.lessons WHERE order_index=403);
INSERT INTO public.lessons (title, description, xp, order_index)
SELECT 'Caracteres especiales y atajos', 'Introduce símbolos y atajos básicos.', 30, 404
WHERE NOT EXISTS (SELECT 1 FROM public.lessons WHERE order_index=404);

-- Slugs Unidad 4
UPDATE public.lessons SET slug='4-0-0-backspace' WHERE order_index=400 AND (slug IS NULL OR slug <> '4-0-0-backspace');
UPDATE public.lessons SET slug='4-0-1-spacebar' WHERE order_index=401 AND (slug IS NULL OR slug <> '4-0-1-spacebar');
UPDATE public.lessons SET slug='4-0-2-enter' WHERE order_index=402 AND (slug IS NULL OR slug <> '4-0-2-enter');
UPDATE public.lessons SET slug='4-0-3-shift' WHERE order_index=403 AND (slug IS NULL OR slug <> '4-0-3-shift');
UPDATE public.lessons SET slug='4-0-4-special-shortcuts' WHERE order_index=404 AND (slug IS NULL OR slug <> '4-0-4-special-shortcuts');

-- Asignar unit_id y nivel basico por rangos
UPDATE public.lessons SET unit_id=(SELECT id FROM public.units WHERE title='Unidad 1: Interacción Básica'), level='basico' WHERE order_index BETWEEN 100 AND 102;
UPDATE public.lessons SET unit_id=(SELECT id FROM public.units WHERE title='Unidad 2: Introducción a CONNECT Mayor'), level='basico' WHERE order_index BETWEEN 200 AND 203;
UPDATE public.lessons SET unit_id=(SELECT id FROM public.units WHERE title='Unidad 3: Exploración del Mouse'), level='basico' WHERE order_index BETWEEN 300 AND 304;
UPDATE public.lessons SET unit_id=(SELECT id FROM public.units WHERE title='Unidad 4: Teclado Básico'), level='basico' WHERE order_index BETWEEN 400 AND 404;

-- Limpiar lecciones erróneas dentro de unidades (fuera del rango esperado)
UPDATE public.lessons SET unit_id=NULL, level=NULL WHERE unit_id=(SELECT id FROM public.units WHERE title='Unidad 1: Interacción Básica') AND order_index NOT BETWEEN 100 AND 102;
UPDATE public.lessons SET unit_id=NULL, level=NULL WHERE unit_id=(SELECT id FROM public.units WHERE title='Unidad 2: Introducción a CONNECT Mayor') AND order_index NOT BETWEEN 200 AND 203;
UPDATE public.lessons SET unit_id=NULL, level=NULL WHERE unit_id=(SELECT id FROM public.units WHERE title='Unidad 3: Exploración del Mouse') AND order_index NOT BETWEEN 300 AND 304;
UPDATE public.lessons SET unit_id=NULL, level=NULL WHERE unit_id=(SELECT id FROM public.units WHERE title='Unidad 4: Teclado Básico') AND order_index NOT BETWEEN 400 AND 404;

COMMIT;

-- Verificaciones sugeridas:
-- SELECT unit_id, order_index, title, slug FROM public.lessons WHERE order_index BETWEEN 100 AND 404 ORDER BY order_index;
-- SELECT id, title, order_index FROM public.units ORDER BY order_index;
-- SELECT slug, count(*) FROM public.lessons GROUP BY slug HAVING count(*)>1;

-- Ajustes futuros:
-- - Si se requieren más lecciones de teclado, continuar con 405+ manteniendo prefijo slug 4-0-N.
-- - Para niveles medio/experto, usar nuevos rangos (500+, 600+).
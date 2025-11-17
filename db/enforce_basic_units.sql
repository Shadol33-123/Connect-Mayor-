-- enforce_basic_units.sql
-- Garantiza que Nivel Básico tenga EXACTAMENTE las lecciones y unidades definidas.
-- Idempotente: corrige títulos/slugs, asigna unit_id y limpia lecciones fuera de los rangos.
-- Unidades y rangos:
--  Unidad 1 (100-102): Uso básico del teclado, Entrenador de click, Movimiento del puntero
--  Unidad 2 (200-203): Página de inicio y creación de usuario, Perfil y configuración, Lecciones y progreso, Ranking y comunidad
--  Unidad 3 (300-304): El Puntero Explorador, El Clic: Toca la Puerta, El Doble Clic: La Llave Maestra, La Rueda Mágica (Scroll), Arrastrar y Soltar
--  Unidad 4 (400-404): La Goma de Borrar (Backspace), La Barra Espaciadora, El Botón de ¡Acción! (Enter), Las Mayúsculas (Shift), Caracteres especiales y atajos

BEGIN;

ALTER TABLE public.lessons ADD COLUMN IF NOT EXISTS slug text;

-- Unidades base
INSERT INTO public.units (title, description, order_index) SELECT 'Unidad 1: Interacción Básica','Uso básico del teclado, entrenador de click y movimiento del puntero.',100 WHERE NOT EXISTS (SELECT 1 FROM public.units WHERE title='Unidad 1: Interacción Básica');
INSERT INTO public.units (title, description, order_index) SELECT 'Unidad 2: Introducción a CONNECT Mayor','Inicio, perfil, progreso, ranking y comunidad.',200 WHERE NOT EXISTS (SELECT 1 FROM public.units WHERE title='Unidad 2: Introducción a CONNECT Mayor');
INSERT INTO public.units (title, description, order_index) SELECT 'Unidad 3: Exploración del Mouse','Puntero, click, doble click, scroll, drag-drop.',300 WHERE NOT EXISTS (SELECT 1 FROM public.units WHERE title='Unidad 3: Exploración del Mouse');
INSERT INTO public.units (title, description, order_index) SELECT 'Unidad 4: Teclado Básico','Backspace, espacio, enter, shift, símbolos y atajos.',400 WHERE NOT EXISTS (SELECT 1 FROM public.units WHERE title='Unidad 4: Teclado Básico');

-- Asegurar lecciones (INSERT si falta por order_index)
INSERT INTO public.lessons (title, description, xp, order_index) SELECT 'Uso básico del teclado','Ejercicio para escribir y borrar con límite de tiempo.',50,100 WHERE NOT EXISTS (SELECT 1 FROM public.lessons WHERE order_index=100);
INSERT INTO public.lessons (title, description, xp, order_index) SELECT 'Entrenador de click','Alterna clicks para completar objetivos gamificados.',50,101 WHERE NOT EXISTS (SELECT 1 FROM public.lessons WHERE order_index=101);
INSERT INTO public.lessons (title, description, xp, order_index) SELECT 'Movimiento del puntero','Mantén el puntero sobre un objetivo en movimiento.',10,102 WHERE NOT EXISTS (SELECT 1 FROM public.lessons WHERE order_index=102);

INSERT INTO public.lessons (title, description, xp, order_index) SELECT 'Página de inicio y creación de usuario','Flujo de registro e inicio de sesión.',30,200 WHERE NOT EXISTS (SELECT 1 FROM public.lessons WHERE order_index=200);
INSERT INTO public.lessons (title, description, xp, order_index) SELECT 'Perfil y configuración','Editar avatar, banner y preferencias.',20,201 WHERE NOT EXISTS (SELECT 1 FROM public.lessons WHERE order_index=201);
INSERT INTO public.lessons (title, description, xp, order_index) SELECT 'Lecciones y progreso','Cómo ver y completar lecciones, XP ganado.',30,202 WHERE NOT EXISTS (SELECT 1 FROM public.lessons WHERE order_index=202);
INSERT INTO public.lessons (title, description, xp, order_index) SELECT 'Ranking y comunidad','Ver ranking global y participar en comunidad.',25,203 WHERE NOT EXISTS (SELECT 1 FROM public.lessons WHERE order_index=203);

INSERT INTO public.lessons (title, description, xp, order_index) SELECT 'El Puntero Explorador','Explora áreas resaltadas siguiendo el puntero.',15,300 WHERE NOT EXISTS (SELECT 1 FROM public.lessons WHERE order_index=300);
INSERT INTO public.lessons (title, description, xp, order_index) SELECT 'El Clic: Toca la Puerta','Ejercicio de precisión con clic simple.',20,301 WHERE NOT EXISTS (SELECT 1 FROM public.lessons WHERE order_index=301);
INSERT INTO public.lessons (title, description, xp, order_index) SELECT 'El Doble Clic: La Llave Maestra','Domina el doble clic en objetivos cronometrados.',25,302 WHERE NOT EXISTS (SELECT 1 FROM public.lessons WHERE order_index=302);
INSERT INTO public.lessons (title, description, xp, order_index) SELECT 'La Rueda Mágica (Scroll)','Navega listas con la rueda del mouse.',15,303 WHERE NOT EXISTS (SELECT 1 FROM public.lessons WHERE order_index=303);
INSERT INTO public.lessons (title, description, xp, order_index) SELECT 'Arrastrar y Soltar','Coloca elementos en zonas objetivo.',30,304 WHERE NOT EXISTS (SELECT 1 FROM public.lessons WHERE order_index=304);

INSERT INTO public.lessons (title, description, xp, order_index) SELECT 'La Goma de Borrar (Backspace)','Practica borrar caracteres correctamente.',20,400 WHERE NOT EXISTS (SELECT 1 FROM public.lessons WHERE order_index=400);
INSERT INTO public.lessons (title, description, xp, order_index) SELECT 'La Barra Espaciadora','Controla el espaciado entre palabras.',15,401 WHERE NOT EXISTS (SELECT 1 FROM public.lessons WHERE order_index=401);
INSERT INTO public.lessons (title, description, xp, order_index) SELECT 'El Botón de ¡Acción! (Enter)','Usa Enter para confirmar y crear saltos.',15,402 WHERE NOT EXISTS (SELECT 1 FROM public.lessons WHERE order_index=402);
INSERT INTO public.lessons (title, description, xp, order_index) SELECT 'Las Mayúsculas (Shift)','Escribe mayúsculas y símbolos.',25,403 WHERE NOT EXISTS (SELECT 1 FROM public.lessons WHERE order_index=403);
INSERT INTO public.lessons (title, description, xp, order_index) SELECT 'Caracteres especiales y atajos','Introduce símbolos y atajos básicos.',30,404 WHERE NOT EXISTS (SELECT 1 FROM public.lessons WHERE order_index=404);

-- Normalizar títulos si ya existen pero difieren
UPDATE public.lessons SET title='Uso básico del teclado' WHERE order_index=100 AND title <> 'Uso básico del teclado';
UPDATE public.lessons SET title='Entrenador de click' WHERE order_index=101 AND title <> 'Entrenador de click';
UPDATE public.lessons SET title='Movimiento del puntero' WHERE order_index=102 AND title <> 'Movimiento del puntero';
UPDATE public.lessons SET title='Página de inicio y creación de usuario' WHERE order_index=200 AND title <> 'Página de inicio y creación de usuario';
UPDATE public.lessons SET title='Perfil y configuración' WHERE order_index=201 AND title <> 'Perfil y configuración';
UPDATE public.lessons SET title='Lecciones y progreso' WHERE order_index=202 AND title <> 'Lecciones y progreso';
UPDATE public.lessons SET title='Ranking y comunidad' WHERE order_index=203 AND title <> 'Ranking y comunidad';
UPDATE public.lessons SET title='El Puntero Explorador' WHERE order_index=300 AND title <> 'El Puntero Explorador';
UPDATE public.lessons SET title='El Clic: Toca la Puerta' WHERE order_index=301 AND title <> 'El Clic: Toca la Puerta';
UPDATE public.lessons SET title='El Doble Clic: La Llave Maestra' WHERE order_index=302 AND title <> 'El Doble Clic: La Llave Maestra';
UPDATE public.lessons SET title='La Rueda Mágica (Scroll)' WHERE order_index=303 AND title <> 'La Rueda Mágica (Scroll)';
UPDATE public.lessons SET title='Arrastrar y Soltar' WHERE order_index=304 AND title <> 'Arrastrar y Soltar';
UPDATE public.lessons SET title='La Goma de Borrar (Backspace)' WHERE order_index=400 AND title <> 'La Goma de Borrar (Backspace)';
UPDATE public.lessons SET title='La Barra Espaciadora' WHERE order_index=401 AND title <> 'La Barra Espaciadora';
UPDATE public.lessons SET title='El Botón de ¡Acción! (Enter)' WHERE order_index=402 AND title <> 'El Botón de ¡Acción! (Enter)';
UPDATE public.lessons SET title='Las Mayúsculas (Shift)' WHERE order_index=403 AND title <> 'Las Mayúsculas (Shift)';
UPDATE public.lessons SET title='Caracteres especiales y atajos' WHERE order_index=404 AND title <> 'Caracteres especiales y atajos';

-- Asignar slugs consistentes
UPDATE public.lessons SET slug='1-0-0-keyboard' WHERE order_index=100 AND (slug IS NULL OR slug <> '1-0-0-keyboard');
UPDATE public.lessons SET slug='1-0-1-clicker' WHERE order_index=101 AND (slug IS NULL OR slug <> '1-0-1-clicker');
UPDATE public.lessons SET slug='1-0-2-pointer' WHERE order_index=102 AND (slug IS NULL OR slug <> '1-0-2-pointer');
UPDATE public.lessons SET slug='2-0-0-home-signup' WHERE order_index=200 AND (slug IS NULL OR slug <> '2-0-0-home-signup');
UPDATE public.lessons SET slug='2-0-1-profile-settings' WHERE order_index=201 AND (slug IS NULL OR slug <> '2-0-1-profile-settings');
UPDATE public.lessons SET slug='2-0-2-lessons-progress' WHERE order_index=202 AND (slug IS NULL OR slug <> '2-0-2-lessons-progress');
UPDATE public.lessons SET slug='2-0-3-ranking-community' WHERE order_index=203 AND (slug IS NULL OR slug <> '2-0-3-ranking-community');
UPDATE public.lessons SET slug='3-0-0-pointer-explorer' WHERE order_index=300 AND (slug IS NULL OR slug <> '3-0-0-pointer-explorer');
UPDATE public.lessons SET slug='3-0-1-click-door' WHERE order_index=301 AND (slug IS NULL OR slug <> '3-0-1-click-door');
UPDATE public.lessons SET slug='3-0-2-double-click-key' WHERE order_index=302 AND (slug IS NULL OR slug <> '3-0-2-double-click-key');
UPDATE public.lessons SET slug='3-0-3-magic-wheel' WHERE order_index=303 AND (slug IS NULL OR slug <> '3-0-3-magic-wheel');
UPDATE public.lessons SET slug='3-0-4-drag-drop' WHERE order_index=304 AND (slug IS NULL OR slug <> '3-0-4-drag-drop');
UPDATE public.lessons SET slug='4-0-0-backspace' WHERE order_index=400 AND (slug IS NULL OR slug <> '4-0-0-backspace');
UPDATE public.lessons SET slug='4-0-1-spacebar' WHERE order_index=401 AND (slug IS NULL OR slug <> '4-0-1-spacebar');
UPDATE public.lessons SET slug='4-0-2-enter' WHERE order_index=402 AND (slug IS NULL OR slug <> '4-0-2-enter');
UPDATE public.lessons SET slug='4-0-3-shift' WHERE order_index=403 AND (slug IS NULL OR slug <> '4-0-3-shift');
UPDATE public.lessons SET slug='4-0-4-special-shortcuts' WHERE order_index=404 AND (slug IS NULL OR slug <> '4-0-4-special-shortcuts');

-- Asignar unit_id y nivel
UPDATE public.lessons SET unit_id=(SELECT id FROM public.units WHERE title='Unidad 1: Interacción Básica'), level='basico' WHERE order_index BETWEEN 100 AND 102;
UPDATE public.lessons SET unit_id=(SELECT id FROM public.units WHERE title='Unidad 2: Introducción a CONNECT Mayor'), level='basico' WHERE order_index BETWEEN 200 AND 203;
UPDATE public.lessons SET unit_id=(SELECT id FROM public.units WHERE title='Unidad 3: Exploración del Mouse'), level='basico' WHERE order_index BETWEEN 300 AND 304;
UPDATE public.lessons SET unit_id=(SELECT id FROM public.units WHERE title='Unidad 4: Teclado Básico'), level='basico' WHERE order_index BETWEEN 400 AND 404;

-- Limpiar: cualquier lección nivel basico fuera de rangos permitidos pierde unit_id/level
UPDATE public.lessons SET unit_id=NULL, level=NULL WHERE level='basico' AND (
  (order_index < 100) OR
  (order_index BETWEEN 103 AND 199) OR
  (order_index BETWEEN 205 AND 299) OR
  (order_index BETWEEN 305 AND 399) OR
  (order_index > 404)
);

-- Opcional: eliminar duplicados por order_index conservando el id más antiguo
-- DO $$
-- DECLARE r record;
-- BEGIN
--   FOR r IN SELECT order_index, array_agg(id ORDER BY created_at, id) AS ids, count(*) c FROM public.lessons GROUP BY order_index HAVING count(*)>1 LOOP
--     EXECUTE format('DELETE FROM public.lessons WHERE id = ANY(%L)', (SELECT array_to_string( (SELECT array_agg(elem) FROM (
--       SELECT unnest(r.ids) elem OFFSET 1) t), ',')) );
--   END LOOP;
-- END $$;

COMMIT;

-- Verificaciones:
-- SELECT order_index,title,slug,unit_id,level FROM public.lessons WHERE order_index BETWEEN 90 AND 410 ORDER BY order_index;
-- SELECT title,order_index FROM public.units ORDER BY order_index;

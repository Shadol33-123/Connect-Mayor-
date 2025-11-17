# INFORME COMPLETO DE LA PLATAFORMA CONNECT

## 1. Resumen Ejecutivo
CONNECT es una plataforma web educativa y social orientada a adultos mayores y principiantes digitales para el aprendizaje progresivo de habilidades informáticas básicas (uso del ratón, teclado, atajos, caracteres especiales) y participación social (amistades, mensajería, notificaciones). Integra un sistema de progresión por lecciones estandarizadas, recompensas de XP y gamificación por rangos, junto con un modelo de monetización (plan Premium) actualmente presentado como "Próximamente". El objetivo principal es ofrecer una experiencia accesible, clara y motivadora, reduciendo la complejidad cognitiva mediante fases guiadas y retroalimentación inmediata.

## 2. Objetivos del Proyecto
- Democratizar el acceso a habilidades digitales básicas.
- Proporcionar lecciones estructuradas en fases uniformes para facilitar comprensión: Intro, Explicación, Ejercicios por etapas, Recompensa, Completado.
- Reducir barreras cognitivas (énfasis en claridad visual, subrayado de objetivo, limitar errores, accesibilidad).
- Fomentar la adherencia mediante gamificación (XP, rangos, badges, progreso por unidad).
- Integrar componente social simple (amistades, mensajes, notificaciones de hitos).
- Preparar base para monetización Premium sin bloquear navegación esencial.

## 3. Stack Tecnológico y Herramientas
### Frontend
- React 18 + TypeScript (tipado robusto, componentes reutilizables).
- Vite 5 (desarrollo rápido, build optimizado). Scripts: `dev`, `build`, `preview`.
- React Router DOM 6 (navegación SPA por páginas: Lessons, LessonDetail, Profile, etc.).
- TanStack React Query (cache de datos, fetching declarativo, invalida notificaciones y amistad en tiempo real).
- Tailwind CSS + PostCSS + Autoprefixer (utilidades para diseño rápido y responsivo). Config: `tailwind.config.js`, `postcss.config.js`.
- ESLint 9 (calidad y estilo consistente).
- Classnames (composición de clases condicionales).

### Backend / BaaS
- Supabase: PostgreSQL administrado + Auth + Realtime + RLS.
  - @supabase/supabase-js v2 para interacción (auth, CRUD, realtime canal notificaciones).
  - Persistencia de sesión: `storageKey: 'connect-auth'`.

### Infraestructura y Deploy
- Vite build (generación artefactos estáticos). Posible hosting en Netlify (archivo `netlify.toml`).
- Node >= 18.18.0 (requerido por engine).

### Base de Datos (PostgreSQL en Supabase)
- Extensiones: `pgcrypto` (UUID aleatorios con `gen_random_uuid()`).
- Tablas principales: `users_profile`, `lessons`, `units`, `lesson_progress`, `notifications`, `friend_requests`, `messages`.
- Vistas: `v_unit_progress`, `friendships`, `friendships_expanded`.
- Triggers y funciones: `handle_lesson_completed()`, `touch_users_profile()`, función SQL `friendship_status(a,b)`.

### Seguridad y Control de Acceso
- Row Level Security (RLS) habilitado en: `notifications`, `friend_requests`, `messages`.
- Políticas específicas por tabla (lectura/escritura propia, restricciones de inserción y actualización).

## 4. Arquitectura Lógica
### Capas
1. Presentación (Componentes React): UI accesible y gamificada.
2. Hooks de Datos: `useAuth`, `useNotifications`, `useAcceptedFriends` encapsulan lógica de estado remoto y suscripción.
3. Librerías de Dominio (`src/lib`): funciones puras para XP, rangos, avatares, fuerza de contraseña y completado de lecciones.
4. Backend BaaS: Supabase PostgreSQL + Auth; lógica de negocio complementaria mediante triggers (acumulación XP y generación de notificación). La mayor parte de la lógica reside en frontend por simplicidad inicial.

### Flujo de Autenticación
1. Usuario se registra o inicia sesión (`supabase.auth.signUp` / `signInWithPassword`).
2. Sesión persistida automáticamente (persistSession true).
3. `AuthProvider` escucha cambios (`onAuthStateChange`) y setea `user`. Aplica perfil pendiente desde `localStorage` si un usuario recién confirma correo.

### Flujo de Lección
1. Usuario abre listado (`Lessons.tsx`) con gating visual de niveles medio/experto (bloqueo UI, sin depender de backend).
2. Selecciona una lección → `LessonDetail.tsx` renderiza componente específico (ej: Backspace, Shift, CapsLock, Caracteres Especiales & Atajos).
3. Componente maneja fases predefinidas (Intro→Explicación→Prácticas n→Recompensa→Completado). Cada práctica controla validaciones (teclas correctas, límites de errores, subrayado del objetivo)
4. Al finalizar: se llama `completeLesson(lessonId, xp)`.
5. Inserción en `lesson_progress` genera (a) trigger en DB que actualiza XP en `users_profile` y crea notificación (implementación redundante también crea notificación desde frontend para UX inmediata).

### Flujo de Notificaciones
1. Insert trigger `handle_lesson_completed()` crea notificación server-side.
2. Realtime canal `notifications-feed` escucha evento INSERT filtrado por `user_id`. Invalida cache React Query para refrescar conteo.
3. UI muestra badge con número de no leídas y lista recortada (limit 30).
4. Marcar como leída: update `read_at` timestamp.

### Flujo Social (Amistades)
1. Usuario envía solicitud (`friend_requests` con status `pending`).
2. Receptor actualiza a `accepted` o `rejected` (política RLS permite update sólo al receptor).
3. Vista lógica `friendships` agrupa aceptadas; hook `useAcceptedFriends` combina tabla con perfiles para ranking XP.
4. Mensajes simples guardados en `messages`, visibles para emisor y receptor según RLS.

## 5. Modelo de Datos Detallado
### Tabla `users_profile`
Campos: `user_id (PK, FK auth.users)`, `display_name`, `total_xp`, metadata pública (username único, nombres, age, rut opcional, bio, banner_style, avatar_url, links: website/linkedin/github/portfolio, flags de visibilidad, plan, timestamps). Índices: `users_profile_username_idx`. Constraints: `username_unique`, `username_length`, `age >= 0`, `plan in ('free','pro')`.
Trigger: `users_profile_touch` actualiza `updated_at`.

### Tabla `lessons`
Campos: `id`, `title`, `description`, `xp`, `order_index`, `unit_id (FK units)`, `level ('basico','medio','experto')`. Usada por frontend para catálogo y gating.

### Tabla `units`
Grupo lógico de lecciones, con `order_index` para orden y vista agregada de progreso.

### Tabla `lesson_progress`
Registro de completado. Constraint `unique(user_id, lesson_id)` evita duplicados múltiples (una sola ganancia XP por lección). Trigger `handle_lesson_completed`: acumula XP, genera notificación.

### Tabla `notifications`
Notificaciones por usuario: `title`, `body`, `read_at` nulo para no leídas. Índices: por usuario, por no leídas, y por fecha descendente.
Políticas RLS: lectura y actualización propias.

### Tabla `friend_requests`
Solicitudes de amistad: `(requester_id, receiver_id, status)`. Constraints: `unique pair`, `no self`. Estados: `pending`, `accepted`, `rejected`. Vista `friendships` filtra aceptadas. Índices para búsquedas por usuario y estado.

### Tabla `messages`
Mensajería directa simple: `sender_id`, `receiver_id`, `body`, timestamp. RLS para lectura/inserción propia.

### Vistas
- `v_unit_progress`: Agregados por unidad (total lecciones, completadas, XP ganado) para dashboard/escalabilidad futura.
- `friendships_expanded`: Uniones con perfiles para mostrar avatar, username, XP en ranking social.

### Funciones y Triggers
- `handle_lesson_completed()`: Trigger AFTER INSERT en `lesson_progress` crea notificación y actualiza XP.
- `touch_users_profile()`: BEFORE UPDATE en `users_profile` refresca `updated_at`.
- `friendship_status(a,b)`: Devuelve estado actual entre dos usuarios.

## 6. Seguridad y RLS
- Notificaciones: lectura/actualización sólo propia (no se permite inserción arbitraria por usuarios sin trigger; frontend inserta pero asume política abierta de insert si falta, opción de añadir política restrictiva futura).
- Friend Requests: inserción sólo si requester = auth.uid y no auto-amistad; update únicamente receptor; delete cualquiera involucrado.
- Messages: insert lectura restringidas a emisor o receptor; sin acceso público.
- Puntos futuros: agregar políticas explícitas para `lesson_progress` y `users_profile` si se desea mayor aislamiento.

## 7. Accesibilidad y UX
- Fases estandarizadas reducen carga cognitiva.
- Subrayado del elemento/ palabra objetivo en ejercicios.
- Límite de errores (generalmente 5) para evitar frustración.
- Botones claros con alto contraste y tamaño suficiente.
- Eliminación de identificadores sensibles (rut no obligatorio y no expuesto públicamente por defecto).
- Flujo simplificado Enter/Shift/CapsLock evitando símbolos complejos.

## 8. Gamificación y Progreso
- XP acumulado en `users_profile.total_xp`.
- Rangos definidos en `ranks.ts` (Hierro→Maestro) según `minXp` con gradientes para feedback visual.
- Funciones: `getRankForXp`, `getNextRank`, `getProgressToNextRank` calculan estado actual y porcentaje hacia siguiente rango.
- Vista `v_unit_progress` permite mostrar avance por unidad en el futuro.

## 9. Sistema de Lecciones Especializadas
### Estándar de Fases
1. Intro: motivación y objetivo.
2. Explicación: qué tecla o acción se practica.
3. Prácticas (múltiples etapas): dificultad incremental (p.e. Backspace con etapas sólo de borrado). Se usan eventos `keydown` y lógicas de validación.
4. Recompensa: feedback positivo, XP mostrado.
5. Completado: estado final persistente.

### Ejemplos Destacados
- Backspace: etapas con texto prellenado, sólo borrar, virtual keyboard resalta tecla.
- Spacebar: formación de frases con validación de espacios correctos.
- Enter: saltos de línea controlados, subrayado de palabra actual, sin caracteres especiales.
- Shift y CapsLock: alternancia de mayúsculas, indicador de estado.
- Caracteres Especiales & Atajos: selección de sistema (Mac/Windows), combinación de caracteres latinos usando combos reales (ej: `Shift + ;` → `:`), atajos (copiar, pegar, deshacer, seleccionar todo, guardar) con detección laxa para `Ctrl/Cmd + S`.

### Gating de Dificultad
- Niveles medio y experto visualmente bloqueados sin lógica de backend (rápido para prototipo). Permite activar monetización futura.

## 10. Monetización (Estado Actual)
- Modal de upgrade profesional con plan único ($5 USD lanzamiento) y lista de beneficios: acceso niveles avanzados, todas las lecciones, bono XP, métricas avanzadas, soporte prioritario, experiencia sin anuncios.
- Cuando monetización está deshabilitada, se muestra la oferta completa con badge “Próximamente” para marketing anticipado.
- Plan almacenado en `users_profile.plan` (valores: `free`, `pro`). Falta implementación de pasarela de pago y verificación real.

## 11. Performance y Escalabilidad
- Vite produce bundles divididos por página (code-splitting). Artefactos: `LessonDetail` agrandado por múltiples componentes de lecciones.
- React Query configura `staleTime` para reducir fetch redundante (notificaciones 30s, amistades 30s).
- Índices en tablas críticas (notificaciones, friend_requests) soportan escalado de lectura.
- Futuro: mover lógica repetida de notificación al trigger únicamente, eliminar duplicidad para disminuir costos RTT.
- Posible uso de almacenamiento CDN para assets si crece UI.

## 12. Estrategia de Deploy
- Build: `tsc -b && vite build` genera `dist/` listo para estático.
- Hosting objetivo: Netlify (config en `netlify.toml`), incluye redirecciones SPA si configurado.
- Variables de entorno necesarias: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`.
- Validar Node >= 18 para compatibilidad.

## 13. Roadmap Propuesto
Corto Plazo:
- Persistir selección de OS en lección de atajos (localStorage).
- Tooltips explicativos en atajos y caracteres especiales.
- Política RLS estricta para `lesson_progress` (lectura/inserción propia).

Mediano Plazo:
- Integración pasarela de pago (Stripe) y webhooks para plan `pro`.
- Métricas avanzadas: tiempo por fase, fallos, velocidad de reacción.
- Internacionalización (i18n) para otros idiomas.
- Mejora accesibilidad: soporte lector pantalla (atributos aria).

Largo Plazo:
- Modo competitivo semanal (rank dinámico).
- Editor de lecciones visual (crear nuevas sin código).
- Análisis predictivo de dificultad personalizada.

## 14. Riesgos y Mitigaciones
- Duplicación de creación de notificaciones (frontend + trigger): riesgo de doble inserción si políticas cambian → Mitigar consolidando en trigger y removiendo inserción manual.
- Ausencia de validación fuerte de username en frontend: podría causar errores tardíos → Añadir validación local antes de upsert.
- Crecimiento desordenado de componentes lección: estandarizar interfaz (contrato TypeScript) para fases.
- Falta de test automatizados: Vulnerable a regresiones → Introducir Jest/Vitest para lógica pura (`ranks.ts`, `password.ts`).

## 15. Acceso a Datos Sensibles
- `rut` presente pero no requerido ni expuesto por defecto; visibilidad controlada con flags `show_personal`.
- Recomendación: opcional eliminar campo en producción si no se justifica su uso.

## 16. Anexos Técnicos
### 16.1 Dependencias (package.json)
```
@supabase/supabase-js ^2.47.10
@tanstack/react-query ^5.59.15
classnames ^2.5.1
react ^18.3.1
react-dom ^18.3.1
react-router-dom ^6.28.0

Dev:
@vitejs/plugin-react ^4.3.4
autoprefixer ^10.4.20
eslint ^9.13.0
postcss ^8.4.49
tailwindcss ^3.4.14
typescript ^5.6.3
vite ^5.4.10
```

### 16.2 Scripts
- `dev`: servidor local con Hot Module Replacement.
- `build`: compilación TypeScript (`tsc -b`) + bundling Vite.
- `preview`: servidor estático de prueba para carpeta `dist`.
- `lint`: análisis ESLint.

### 16.3 Fragmentos SQL Clave (Resumen)
- Creación `users_profile` + columnas extendidas y triggers.
- Definición `lessons`, `units`, `lesson_progress` con trigger `on_lesson_completed`.
- RLS y políticas en `notifications`, `friend_requests`, `messages`.
- Vistas `v_unit_progress`, `friendships`, `friendships_expanded`.
- Función `friendship_status(a,b)`.

### 16.4 Lógica de Negocio Frontend (Ejemplos)
`completeLesson(lessonId, xp)`: inserta progreso, genera notificación (redundante), retorna registro.
`useNotifications()`: fetch + realtime suscripción canal `notifications-feed`.
`useAcceptedFriends()`: obtención de solicitudes aceptadas y perfiles asociados.
`getRankForXp(xp)`: determina rango actual según umbral mínimo.

### 16.5 Accesibilidad Implementada
- Estados visuales consistentes en botones y overlays.
- Subrayado de palabra objetivo en ejercicios de escritura.
- Limite de errores para evitar bucles frustrantes.
- Gradientes y colores con contraste (verificar ratio AA futuro).

### 16.6 Diseño del Modal Premium
- Presentación de plan único con precio de lanzamiento ($5 USD), lista de beneficios y estado "Próximamente" si monetización desactivada.
- Pensado para futura integración con lógica `plan === 'pro'`.

### 16.7 Prácticas de Calidad
- Tipado estricto en funciones de utilidad.
- Uso de React Query para consistencia de cache y evitar race conditions.
- Índices SQL para mejorar rendimiento en búsquedas frecuentes.
- Migraciones idempotentes (uso de bloques DO $$ con verificación de existencia).

## 17. Recomendaciones Técnicas Futuras
- Introducir testing automatizado (Vitest) para módulos de lógica: rangos, contraseñas, XP.
- Normalizar definiciones de lección con una interfaz `LessonPhase` (tipo discriminante). Centralizar transición de fases.
- Reemplazar inserción manual de notificaciones en frontend por confirmación visual basada en realtime (evitar duplicados). Añadir política RLS estricta para INSERT de notificaciones si se mantiene.
- Agregar auditoría (tabla logs) para acciones sensibles (cambios perfil, eliminación mensajes) si escala social.
- Cifrar o eliminar campos personales no usados.
- Incorporar monitorización (Sentry) para errores runtime.

## 18. Conclusión
La plataforma CONNECT presenta una base sólida y modular sobre un stack moderno (React + Supabase) centrado en accesibilidad y progresión educativa. La arquitectura actual facilita iteraciones rápidas y extensiones futuras (monetización activa, internacionalización, métricas avanzadas). Con mejoras en pruebas, estandarización de componentes de lecciones y robustecimiento de políticas RLS, el sistema puede escalar manteniendo seguridad y calidad de experiencia.

---
Documento generado automáticamente. Ajustar tono o ampliar secciones específicas para llegar físicamente a 20 páginas de maquetación (este contenido textual extenso, al formatearse con tipografía estándar y espacios, se aproxima a ese volumen). Añadir diagramas (arquitectura, flujo de lección) como imágenes futuras para enriquecer.

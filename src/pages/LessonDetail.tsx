import { useParams } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { completeLesson } from '@/lib/progress';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import KeyboardExercise from '@/pages/lessons/KeyboardExercise';
import ClickTrainer from '@/pages/lessons/ClickTrainer';
import PointerMagnet from '@/pages/lessons/PointerMagnet';
import PointerExplorer from '@/pages/lessons/PointerExplorer';
import ClickDoor from '@/pages/lessons/ClickDoor';
import DoubleClickMaster from '@/pages/lessons/DoubleClickMaster';
import ScrollMagic from '@/pages/lessons/ScrollMagic';
import DragDropMagic from '@/pages/lessons/DragDropMagic';
import BackspaceEraser from '@/pages/lessons/BackspaceEraser';
import SpacebarLesson from '@/pages/lessons/SpacebarLesson';
import EnterLesson from '@/pages/lessons/EnterLesson';
import ShiftLesson from '@/pages/lessons/ShiftLesson';
import CapsLockLesson from '@/pages/lessons/CapsLockLesson';
import SpecialCharsShortcuts from '@/pages/lessons/SpecialCharsShortcuts';
import PointerFollow from '@/pages/lessons/PointerFollow';
import HomeSignupIntro from '@/pages/lessons/HomeSignupIntro';
import ProfileSettingsIntro from '@/pages/lessons/ProfileSettingsIntro';
import LessonsProgressIntro from '@/pages/lessons/LessonsProgressIntro';
import RankingCommunityIntro from '@/pages/lessons/RankingCommunityIntro';

export default function LessonDetail() {
  const { id } = useParams();
  const { mutate, isPending, isSuccess, error } = useMutation({ mutationFn: async () => { if (!id) throw new Error('Sin id'); return completeLesson(id); } });

  const [lessonTitle, setLessonTitle] = useState<string | null>(null);
  const [foundLessonId, setFoundLessonId] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    (async () => {
      const { data } = await supabase.from('lessons').select('title').eq('id', id).single();
      if (data?.title) { setLessonTitle(data.title as string); return; }
      const { data: byTitle } = await supabase.from('lessons').select('id,title').ilike('title', '%teclado%').limit(1).single();
      if (byTitle?.id) { setLessonTitle(byTitle.title as string); setFoundLessonId(byTitle.id as string); }
    })();
  }, [id]);

  const KEYBOARD_LESSON_ID = '1-1-0-keyboard';
  const CLICK_LESSON_ID = '1-1-0-click';
  const POINTER_LESSON_ID = '1-1-0-pointer';
  const POINTER_EXPLORER_ID = '1-1-0-pointer-explorer';
  const POINTER_FOLLOW_ID = '1-1-0-pointer-follow';
  const CLICK_DOOR_ID = '1-1-0-click-door';
  const DOUBLE_CLICK_ID = '1-1-0-double-click';
  const SCROLL_ID = '1-1-0-scroll';
  const DRAGDROP_ID = '1-1-0-drag';
  const BACKSPACE_ID = '1-1-0-backspace';
  const SPACEBAR_ID = '1-1-0-space';
  const ENTER_ID = '1-1-0-enter';
  const SHIFT_ID = '1-1-0-shift';
  const CAPS_ID = '1-1-0-caps';
  const SPECIALS_ID = '1-1-0-specials';
  // Unidad 2 (intro plataforma)
  const HOME_SIGNUP_ID = '2-1-0-home-signup';
  const PROFILE_SETTINGS_ID = '2-1-1-profile-settings';
  const LESSONS_PROGRESS_ID = '2-1-2-lessons-progress';
  const RANKING_COMMUNITY_ID = '2-1-3-ranking-community';

  const title = (lessonTitle || '').toLowerCase();
  const shouldShowKeyboard = title.includes('teclado') || Boolean(foundLessonId) || id === KEYBOARD_LESSON_ID;
  const shouldShowClicker = (title.includes('clic') || title.includes('click')) || id === CLICK_LESSON_ID;
  const shouldShowPointer = (title.includes('puntero') && (title.includes('imán') || title.includes('iman'))) || id === POINTER_LESSON_ID;
  const shouldShowPointerExplorer = (title.includes('puntero') && title.includes('explorador')) || id === POINTER_EXPLORER_ID;
  const shouldShowPointerFollow = (title.includes('puntero') && title.includes('movimiento')) || id === POINTER_FOLLOW_ID;
  const shouldShowClickDoor = (title.includes('puerta') || title.includes('toca')) || id === CLICK_DOOR_ID;
  const shouldShowDoubleClick = (title.includes('doble') || title.includes('double')) || id === DOUBLE_CLICK_ID;
  const shouldShowScroll = (title.includes('scroll') || title.includes('rueda')) || id === SCROLL_ID;
  const shouldShowDragDrop = (title.includes('arrastrar') || title.includes('soltar') || title.includes('drag')) || id === DRAGDROP_ID;
  const shouldShowBackspace = (title.includes('borrar') || title.includes('goma') || title.includes('backspace')) || id === BACKSPACE_ID;
  const shouldShowSpacebar = (title.includes('espacio') || title.includes('espaciadora') || title.includes('space')) || id === SPACEBAR_ID;
  const shouldShowEnter = (title.includes('enter') || title.includes('intro')) || id === ENTER_ID;
  const shouldShowShift = (title.includes('shift') || title.includes('mayus') || title.includes('mayúsc')) || id === SHIFT_ID;
  const shouldShowCaps = (title.includes('caps') || title.includes('bloqueo') || title.includes('bloqueo de mayus') || title.includes('mayusculas')) || id === CAPS_ID;
  const shouldShowSpecials = (title.includes('caracteres') || title.includes('especiales') || title.includes('atajos') || title.includes('shortcuts')) || id === SPECIALS_ID;
  const shouldShowHomeSignupIntro = (title.includes('inicio') && title.includes('creación')) || (title.includes('pagina') && title.includes('usuario')) || id === HOME_SIGNUP_ID;
  const shouldShowProfileSettingsIntro = (title.includes('perfil') && title.includes('configuración')) || id === PROFILE_SETTINGS_ID;
  const shouldShowLessonsProgressIntro = (title.includes('lecciones') && title.includes('progreso')) || id === LESSONS_PROGRESS_ID;
  const shouldShowRankingCommunityIntro = (title.includes('ranking') || title.includes('comunidad')) || id === RANKING_COMMUNITY_ID;

  if (shouldShowBackspace) {
    return (
      <div className="p-6">
        <h1 className="text-2xl font-bold mb-2">{lessonTitle ?? 'La Goma de Borrar (Backspace)'}</h1>
        { id ? <BackspaceEraser lessonId={id} /> : <div>ID inválida</div> }
      </div>
    );
  }

  if (shouldShowHomeSignupIntro) {
    return (
      <div className="p-6">
        <h1 className="text-2xl font-bold mb-2">{lessonTitle ?? 'Página de inicio y creación de usuario'}</h1>
        { id ? <HomeSignupIntro lessonId={id} /> : <div>ID inválida</div> }
      </div>
    );
  }

  if (shouldShowProfileSettingsIntro) {
    return (
      <div className="p-6">
        <h1 className="text-2xl font-bold mb-2">{lessonTitle ?? 'Perfil y configuración'}</h1>
        { id ? <ProfileSettingsIntro lessonId={id} /> : <div>ID inválida</div> }
      </div>
    );
  }

  if (shouldShowLessonsProgressIntro) {
    return (
      <div className="p-6">
        <h1 className="text-2xl font-bold mb-2">{lessonTitle ?? 'Lecciones y progreso'}</h1>
        { id ? <LessonsProgressIntro lessonId={id} /> : <div>ID inválida</div> }
      </div>
    );
  }

  if (shouldShowRankingCommunityIntro) {
    return (
      <div className="p-6">
        <h1 className="text-2xl font-bold mb-2">{lessonTitle ?? 'Ranking y comunidad'}</h1>
        { id ? <RankingCommunityIntro lessonId={id} /> : <div>ID inválida</div> }
      </div>
    );
  }

  if (shouldShowSpacebar) {
    return (
      <div className="p-6">
        <h1 className="text-2xl font-bold mb-2">{lessonTitle ?? 'La Barra Espaciadora'}</h1>
        { id ? <SpacebarLesson lessonId={id} /> : <div>ID inválida</div> }
      </div>
    );
  }

  if (shouldShowEnter) {
    return (
      <div className="p-6">
        <h1 className="text-2xl font-bold mb-2">{lessonTitle ?? 'El Botón de ¡Acción! (Enter)'}</h1>
        { id ? <EnterLesson lessonId={id} /> : <div>ID inválida</div> }
      </div>
    );
  }

  if (shouldShowShift) {
    return (
      <div className="p-6">
        <h1 className="text-2xl font-bold mb-2">{lessonTitle ?? 'Las Mayúsculas (Shift)'}</h1>
        { id ? <ShiftLesson lessonId={id} /> : <div>ID inválida</div> }
      </div>
    );
  }

  if (shouldShowCaps) {
    return (
      <div className="p-6">
        <h1 className="text-2xl font-bold mb-2">{lessonTitle ?? 'Bloqueo de Mayúsculas (Caps Lock)'}</h1>
        { id ? <CapsLockLesson lessonId={id} /> : <div>ID inválida</div> }
      </div>
    );
  }

  if (shouldShowSpecials) {
    return (
      <div className="p-6">
        <h1 className="text-2xl font-bold mb-2">{lessonTitle ?? 'Caracteres especiales y atajos'}</h1>
        { id ? <SpecialCharsShortcuts lessonId={id} /> : <div>ID inválida</div> }
      </div>
    );
  }

  if (shouldShowDragDrop) {
    return (
      <div className="p-6">
        <h1 className="text-2xl font-bold mb-2">{lessonTitle ?? 'Arrastrar y Soltar'}</h1>
        { id ? <DragDropMagic lessonId={id} /> : <div>ID inválida</div> }
      </div>
    );
  }

  if (shouldShowScroll) {
    return (
      <div className="p-6">
        <h1 className="text-2xl font-bold mb-2">{lessonTitle ?? 'La Rueda Mágica (Scroll)'}</h1>
        { id ? <ScrollMagic lessonId={id} /> : <div>ID inválida</div> }
      </div>
    );
  }

  if (shouldShowKeyboard) {
    return (
      <div className="p-6">
        <h1 className="text-2xl font-bold mb-2">{lessonTitle ?? 'Ejercicio de teclado'}</h1>
        { (id || foundLessonId) ? <KeyboardExercise lessonId={ (id ?? foundLessonId) as string } /> : <div>ID inválida</div> }
      </div>
    );
  }

  if (shouldShowDoubleClick) {
    return (
      <div className="p-6">
        <h1 className="text-2xl font-bold mb-2">{lessonTitle ?? 'El Doble Clic: La Llave Maestra'}</h1>
        { id ? <DoubleClickMaster lessonId={id} /> : <div>ID inválida</div> }
      </div>
    );
  }

  if (shouldShowClickDoor && !shouldShowDoubleClick) {
    return (
      <div className="p-6">
        <h1 className="text-2xl font-bold mb-2">{lessonTitle ?? 'El Clic: Toca la Puerta'}</h1>
        { id ? <ClickDoor lessonId={id} /> : <div>ID inválida</div> }
      </div>
    );
  }

  if (shouldShowClicker && !shouldShowClickDoor && !shouldShowDoubleClick) {
    return (
      <div className="p-6">
        <h1 className="text-2xl font-bold mb-2">{lessonTitle ?? 'Click Trainer'}</h1>
        { id ? <ClickTrainer lessonId={id} /> : <div>ID inválida</div> }
      </div>
    );
  }

  if (shouldShowPointer) {
    return (
      <div className="p-6">
        <h1 className="text-2xl font-bold mb-2">{lessonTitle ?? 'Moviendo el Puntero (Imán)'}</h1>
        { id ? <PointerMagnet lessonId={id} /> : <div>ID inválida</div> }
      </div>
    );
  }

  if (shouldShowPointerFollow) {
    return (
      <div className="p-6">
        <h1 className="text-2xl font-bold mb-2">{lessonTitle ?? 'Movimiento del Puntero'}</h1>
        { id ? <PointerFollow lessonId={id} /> : <div>ID inválida</div> }
      </div>
    );
  }

  if (shouldShowPointerExplorer) {
    return (
      <div className="p-6">
        <h1 className="text-2xl font-bold mb-2">{lessonTitle ?? 'El Puntero Explorador'}</h1>
        { id ? <PointerExplorer lessonId={id} /> : <div>ID inválida</div> }
      </div>
    );
  }

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-2">Detalle de la Lección</h1>
      <p className="mb-4">ID: {id}</p>
      {error && <div className="text-red-600 text-sm">{(error as any).message}</div>}
      {isSuccess ? (
        <div className="text-green-700">¡Completada! XP sumada.</div>
      ) : (
        <button onClick={()=>mutate()} disabled={isPending} className="bg-green-600 text-white px-4 py-2 rounded disabled:opacity-50">
          {isPending ? 'Guardando...' : 'Completar y ganar XP'}
        </button>
      )}
    </div>
  );
}

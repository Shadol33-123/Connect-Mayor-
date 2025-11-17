import { useEffect, useRef, useState } from 'react';
import Button from '@/components/ui/Button';
import { useNavigate } from 'react-router-dom';
import { completeLesson } from '@/lib/progress';
import { supabase } from '@/lib/supabaseClient';

export default function ScrollMagic({ lessonId }: { lessonId: string }) {
  const navigate = useNavigate();
  const [phase, setPhase] = useState<'intro'|'explain'|'practice'|'reward'|'done'>('intro');
  const [claiming, setClaiming] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const boxRef = useRef<HTMLDivElement | null>(null);
  const [progress, setProgress] = useState(0);
  const [reachedBottom, setReachedBottom] = useState(false);
  const [reachedTopAgain, setReachedTopAgain] = useState(false);

  useEffect(() => {
    const el = boxRef.current;
    if (!el || phase !== 'practice') return;
    const onScroll = () => {
      const max = el.scrollHeight - el.clientHeight;
      const pct = Math.min(100, Math.round((el.scrollTop / max) * 100));
      setProgress(pct);
      if (pct >= 100) setReachedBottom(true);
      if (reachedBottom && pct <= 10) setReachedTopAgain(true);
    };
    el.addEventListener('scroll', onScroll);
    onScroll();
    return () => el.removeEventListener('scroll', onScroll);
  }, [phase, reachedBottom]);

  const claim = async () => {
    setClaiming(true);
    try {
      await completeLesson(lessonId);
      setFeedback('¡XP registrada!');
      setPhase('done');
    } catch (e: any) {
      setFeedback(e?.message || 'Error al registrar XP');
    } finally { setClaiming(false); }
  };

  if (phase === 'intro') {
    return (
      <div className="p-6 max-w-3xl mx-auto">
        <div className="bg-white border rounded-2xl p-6 shadow-sm">
          <h2 className="text-2xl font-extrabold mb-2">La Rueda Mágica (Scroll)</h2>
          <p className="text-slate-700">La ruedita que está en el medio del ratón sirve para “subir” y “bajar” en páginas largas, como si desenrollaras un pergamino.</p>
          <div className="mt-5 flex gap-3">
            <Button onClick={() => setPhase('explain')}>Continuar</Button>
            <Button variant="ghost" onClick={() => navigate('/lessons')}>Volver</Button>
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'explain') {
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <div className="bg-white border rounded-2xl p-6 shadow-sm">
          <h3 className="text-xl font-bold mb-2">¿Qué es el scroll?</h3>
          <p className="text-slate-700 mb-4">“Scroll” significa desplazarse hacia arriba o abajo en un contenido que no cabe en la pantalla. Usamos la <strong>rueda del ratón</strong> para hacerlo. Gira la rueda hacia ti para <strong>bajar</strong> y al lado contrario para <strong>subir</strong>.</p>
          <div className="grid md:grid-cols-2 gap-6 items-center">
            <div className="relative border rounded-xl bg-slate-50 p-4">
              <div className="text-sm text-slate-600 mb-2">Demostración</div>
              <div className="relative h-64 overflow-hidden bg-white border rounded-lg">
                <div className="absolute inset-0 p-4 space-y-3 text-sm text-slate-600 animate-[scrollDemo_6s_linear_infinite]">
                  {Array.from({length: 18}).map((_,i)=> (
                    <p key={i} className="leading-6">Línea de ejemplo #{i+1}: contenido de una página larga…</p>
                  ))}
                </div>
                <style>{`@keyframes scrollDemo { 0%{ transform: translateY(0); } 50%{ transform: translateY(-40%);} 100%{ transform: translateY(0);} }`}</style>
                <div className="absolute inset-0 pointer-events-none">
                  <div className="absolute left-0 right-0 h-24 bg-gradient-to-b from-white to-transparent" />
                  <div className="absolute left-0 right-0 bottom-0 h-24 bg-gradient-to-t from-white to-transparent" />
                </div>
                <div className="absolute right-3 top-3 w-10 h-16 bg-slate-100 rounded-xl border grid place-items-center">
                  <div className="w-1 h-8 bg-slate-400 rounded animate-bounce" />
                </div>
              </div>
              <div className="mt-3 text-xs text-slate-500">Observa cómo el contenido se desliza al “girar” la rueda.</div>
            </div>
            <div className="text-sm text-slate-700 space-y-2">
              <div className="flex items-start gap-2"><span className="text-lg">🖱️</span><p>Rueda hacia abajo: el contenido baja y ves lo que está <strong>más abajo</strong>.</p></div>
              <div className="flex items-start gap-2"><span className="text-lg">🖱️</span><p>Rueda hacia arriba: el contenido sube y vuelves a lo de <strong>arriba</strong>.</p></div>
              <div className="flex items-start gap-2"><span className="text-lg">💡</span><p>También puedes usar la barra lateral o las teclas <strong>Arriba/Abajo</strong>.</p></div>
              <div className="pt-2">
                <Button onClick={() => { setReachedBottom(false); setReachedTopAgain(false); setProgress(0); setPhase('practice'); }}>Probar</Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'practice') {
    const canNext = reachedBottom && reachedTopAgain;
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <div className="bg-white border rounded-2xl p-6 shadow-sm">
          <h3 className="text-xl font-bold mb-2">Practica: baja y vuelve a subir</h3>
          <p className="text-slate-700 mb-4">Baja hasta el <strong>100%</strong> y luego sube de vuelta hasta alrededor del <strong>10%</strong>.</p>
          <div
            ref={boxRef}
            className="h-72 overflow-y-auto border rounded-xl bg-white shadow-inner p-4"
            aria-label="Área de práctica del scroll"
          >
            {Array.from({length: 60}).map((_,i)=> (
              <p key={i} className="leading-7 text-slate-700">Párrafo #{i+1}. Este texto es de práctica para desplazarte con la rueda del ratón.</p>
            ))}
          </div>
          <div className="mt-3 text-sm text-slate-600">Progreso: <strong>{progress}%</strong> {reachedBottom ? '• Llegaste al final' : ''} {reachedTopAgain ? '• Volviste arriba' : ''}</div>
          <div className="mt-5 flex gap-3">
            <Button onClick={() => setPhase('reward')} disabled={!canNext}>Siguiente</Button>
            <Button variant="ghost" onClick={() => setPhase('explain')}>Volver</Button>
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'reward') {
    return (
      <div className="p-6 max-w-3xl mx-auto text-center">
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-6">
          <h3 className="text-2xl font-bold text-emerald-800 mb-2">¡Bien hecho!</h3>
          <p className="text-slate-700 mb-3">Has practicado el desplazamiento hacia abajo y arriba. Ahora puedes reclamar tu XP.</p>
          <div className="flex items-center justify-center gap-3">
            <Button onClick={claim} disabled={claiming}>{claiming ? 'Registrando…' : 'Reclamar XP'}</Button>
            <Button variant="ghost" onClick={() => navigate('/lessons')}>Volver a lecciones</Button>
          </div>
          {feedback && <div className="mt-3 text-emerald-700 text-sm">{feedback}</div>}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-3xl mx-auto text-center">
      <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-6">
        <h3 className="text-2xl font-bold text-emerald-800 mb-2">¡Completado!</h3>
        <p className="text-slate-700">XP registrada. ¡Buen trabajo!</p>
        <div className="mt-4 flex items-center justify-center gap-3">
          <Button onClick={()=>navigate('/lessons')}>Volver a lecciones</Button>
        </div>
        {feedback && <div className="mt-3 text-emerald-700 text-sm">{feedback}</div>}
      </div>
    </div>
  );
}

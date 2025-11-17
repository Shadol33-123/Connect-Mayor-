import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '@/components/ui/Button';
import { completeLesson } from '@/lib/progress';
import { supabase } from '@/lib/supabaseClient';

type Props = { lessonId: string };

// Lección: El Puntero Explorador
// Estructura: Intro → Ejercicio (20s, 5 intentos) → Recompensa
export default function PointerExplorer({ lessonId }: Props) {
  const navigate = useNavigate();
  const [phase, setPhase] = useState<'intro'|'running'|'done'|'timeout'>('intro');
  const [timeLeft, setTimeLeft] = useState(20);
  const [attemptsLeft, setAttemptsLeft] = useState(5);
  const [collected, setCollected] = useState<Set<number>>(new Set());
  const [claiming, setClaiming] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const areaRef = useRef<HTMLDivElement | null>(null);

  const totalTargets = 8;
  const targets = useMemo(() => {
    // posiciones relativas (0..1, 0..1) para repartir puntos en la zona
    const base = [
      [0.15, 0.25], [0.35, 0.15], [0.55, 0.28], [0.80, 0.22],
      [0.20, 0.70], [0.45, 0.55], [0.68, 0.75], [0.82, 0.58],
    ];
    return base.slice(0, totalTargets).map(([rx, ry]) => ({ rx, ry }));
  }, [totalTargets]);

  useEffect(() => {
    if (phase !== 'running') return;
    if (timeLeft <= 0) { setPhase('timeout'); return; }
    const t = setInterval(() => setTimeLeft(t => t - 1), 1000);
    return () => clearInterval(t);
  }, [phase, timeLeft]);

  useEffect(() => {
    if (collected.size >= totalTargets) setPhase('done');
  }, [collected, totalTargets]);

  const start = () => {
    setPhase('running');
    setTimeLeft(20);
    setCollected(new Set());
  };

  const tryAgain = () => {
    setAttemptsLeft(a => Math.max(0, a - 1));
    setPhase('intro');
    setTimeLeft(20);
    setCollected(new Set());
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (phase !== 'running') return;
    const el = areaRef.current; if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left; // px
    const y = e.clientY - rect.top;
    const hitRadius = Math.max(16, Math.min(32, Math.floor(rect.width * 0.03))); // adaptable
    const next = new Set(collected);
    targets.forEach((t, idx) => {
      if (next.has(idx)) return;
      const tx = t.rx * rect.width;
      const ty = t.ry * rect.height;
      const dx = x - tx;
      const dy = y - ty;
      if (dx*dx + dy*dy <= hitRadius*hitRadius) {
        next.add(idx);
      }
    });
    if (next.size !== collected.size) setCollected(next);
  };

  const claim = async () => {
    setClaiming(true);
    try {
      await completeLesson(lessonId);
      // navegar a siguiente lección de la misma unidad
      const { data: current } = await supabase.from('lessons').select('unit_id, order_index').eq('id', lessonId).single();
      if (current?.unit_id) {
        const { data: next } = await supabase
          .from('lessons')
          .select('id')
          .eq('unit_id', current.unit_id)
          .gt('order_index', current.order_index)
          .order('order_index', { ascending: true })
          .limit(1)
          .single();
        if (next?.id) {
          setTimeout(() => {
            (window as any).__navigateToNext?.(next.id) || window.location.assign(`/lessons/${next.id}`);
          }, 500);
        }
      }
      setFeedback('¡XP registrada!');
    } catch (err: any) {
      setFeedback(err?.message || 'Error al registrar la XP.');
    } finally { setClaiming(false); }
  };

  if (phase === 'intro') {
    return (
      <div className="p-6 max-w-3xl mx-auto text-center">
        <div className="rounded-2xl p-6 shadow-sm border bg-white">
          <h2 className="text-2xl font-extrabold mb-2">El Puntero Explorador</h2>
          <p className="text-slate-700 mb-4">Esta flecha se llama <strong>puntero</strong>. Intenta mover tu ratón (mouse) y verás cómo la flecha sigue tu mano. ¡Es tu mano dentro de la pantalla!</p>
          <div className="text-sm text-slate-600 mb-5">Objetivo: pasa el puntero por los puntos brillantes antes de que termine el tiempo. Tienes <strong>20 segundos</strong> y <strong>5 intentos</strong>.</div>
          <div className="flex items-center justify-center gap-3">
            <Button onClick={start}>Comenzar</Button>
            <Button className="bg-blue-600 text-white hover:bg-blue-700 focus:ring-blue-400" onClick={()=>navigate('/lessons')}>Volver a lecciones</Button>
          </div>
          <div className="mt-3 text-xs text-slate-500">Intentos restantes: {attemptsLeft}</div>
        </div>
      </div>
    );
  }

  if (phase === 'timeout') {
    return (
      <div className="p-6 max-w-2xl mx-auto text-center">
        <h2 className="text-xl font-bold mb-2 text-red-600">Se acabó el tiempo</h2>
        <p className="mb-4">Puedes intentarlo nuevamente. Intentos restantes: <strong>{attemptsLeft}</strong></p>
        <div className="flex items-center justify-center gap-3">
          <Button onClick={() => (attemptsLeft > 0 ? tryAgain() : setPhase('intro'))} disabled={attemptsLeft <= 0}>
            {attemptsLeft > 0 ? 'Intentar otra vez' : 'Sin intentos'}
          </Button>
          <Button variant="ghost" onClick={()=>setPhase('intro')}>Volver</Button>
        </div>
      </div>
    );
  }

  if (phase === 'done') {
    return (
      <div className="p-6 max-w-2xl mx-auto text-center">
        <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-6">
          <h2 className="text-2xl font-bold mb-2 text-emerald-800">¡Completado!</h2>
          <p className="mb-2">Exploraste todos los puntos con el puntero. ¡Excelente control!</p>
          <div className="flex items-center justify-center gap-3 mt-3">
            <Button onClick={claim} disabled={claiming}>{claiming ? 'Registrando...' : 'Reclamar XP'}</Button>
            <Button variant="ghost" onClick={()=>setPhase('intro')}>Volver</Button>
          </div>
          {feedback && <div className="mt-3 text-emerald-700">{feedback}</div>}
        </div>
      </div>
    );
  }

  // running
  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-4">
        <div>Tiempo: <strong>{timeLeft}s</strong></div>
        <div>Progreso: {collected.size}/{totalTargets}</div>
        <div>Intentos: {attemptsLeft}</div>
      </div>
      <div
        ref={areaRef}
        onPointerMove={onPointerMove}
        className="mx-auto rounded-2xl bg-white border shadow-inner relative"
        style={{ width: '100%', maxWidth: 720, height: 360 }}
      >
        {/* targets */}
        {targets.map((t, idx) => (
          <span
            key={idx}
            className={`absolute block rounded-full transition-all duration-200 ${collected.has(idx) ? 'bg-emerald-400' : 'bg-violet-400'} shadow`}
            style={{
              width: 18,
              height: 18,
              left: `calc(${t.rx*100}% - 9px)`,
              top: `calc(${t.ry*100}% - 9px)`,
              opacity: collected.has(idx) ? 0.85 : 1,
            }}
          />
        ))}
        {/* helper text */}
        <div className="absolute inset-x-0 bottom-3 text-center text-xs text-slate-500">Mueve el puntero por los puntos para marcarlos</div>
      </div>
    </div>
  );
}

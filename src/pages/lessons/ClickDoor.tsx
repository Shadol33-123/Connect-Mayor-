import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '@/components/ui/Button';
import { completeLesson } from '@/lib/progress';
import { supabase } from '@/lib/supabaseClient';

type Props = { lessonId: string };

// Lección: El Clic: Toca la Puerta
export default function ClickDoor({ lessonId }: Props) {
  const navigate = useNavigate();
  const [phase, setPhase] = useState<'intro'|'running'|'done'|'timeout'>('intro');
  const [timeLeft, setTimeLeft] = useState(20);
  const [attemptsLeft, setAttemptsLeft] = useState(5);
  const [openedCount, setOpenedCount] = useState(0);
  const [claiming, setClaiming] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const areaRef = useRef<HTMLDivElement | null>(null);

  const totalDoors = 10;
  const doors = useMemo(() => {
    return Array.from({ length: totalDoors }).map((_, i) => ({ id: i, open: false }));
  }, []);
  const [stateDoors, setStateDoors] = useState(doors);

  useEffect(() => {
    if (phase !== 'running') return;
    if (timeLeft <= 0) { setPhase('timeout'); return; }
    const t = setInterval(() => setTimeLeft(t => t - 1), 1000);
    return () => clearInterval(t);
  }, [phase, timeLeft]);

  useEffect(() => {
    if (openedCount >= totalDoors) setPhase('done');
  }, [openedCount]);

  const start = () => {
    setPhase('running');
    setTimeLeft(20);
    setOpenedCount(0);
    setStateDoors(doors.map(d => ({ ...d, open: false })));
  };

  const tryAgain = () => {
    setAttemptsLeft(a => Math.max(0, a - 1));
    setPhase('intro');
    setTimeLeft(20);
    setOpenedCount(0);
    setStateDoors(doors.map(d => ({ ...d, open: false })));
  };

  const onDoorClick = (idx: number, e: React.MouseEvent) => {
    if (phase !== 'running') return;
    // Solo clic izquierdo
    if ((e as any).button !== 0) {
      setFeedback('Usa el botón izquierdo (clic).');
      setTimeout(() => setFeedback(null), 900);
      return;
    }
    setStateDoors(prev => {
      if (prev[idx]?.open) return prev;
      const next = [...prev];
      next[idx] = { ...next[idx], open: true };
      return next;
    });
    setOpenedCount(c => c + 1);
  };

  const claim = async () => {
    setClaiming(true);
    try {
      await completeLesson(lessonId);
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
          <h2 className="text-2xl font-extrabold mb-2">El Clic: Toca la Puerta</h2>
          <p className="text-slate-700 mb-4">El botón izquierdo del ratón es como tocar algo con el dedo. Sirve para <strong>seleccionar</strong> o <strong>accionar</strong>. A esto le llamamos <strong>hacer clic</strong>.</p>
          <div className="text-sm text-slate-600 mb-5">Objetivo: abre todas las puertas usando <strong>clic izquierdo</strong> antes de que termine el tiempo. Tienes <strong>20 segundos</strong> y <strong>5 intentos</strong>.</div>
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
          <p className="mb-2">Abriste todas las puertas con clic izquierdo. ¡Buen control!</p>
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
        <div>Puertas abiertas: {openedCount}/{totalDoors}</div>
        <div>Intentos: {attemptsLeft}</div>
      </div>
      <div ref={areaRef} className="mx-auto rounded-2xl bg-white border shadow-inner relative p-6" style={{ width: '100%', maxWidth: 720, minHeight: 320 }}>
        <div className="grid grid-cols-5 gap-4">
          {stateDoors.map((d, idx) => (
            <button
              key={d.id}
              onClick={(e)=>onDoorClick(idx, e)}
              className={`relative aspect-[3/4] rounded-xl border transition shadow-sm ${d.open ? 'bg-emerald-50 border-emerald-200' : 'bg-slate-50 border-slate-200 hover:bg-slate-100'}`}
            >
              <div className="absolute inset-0 flex items-center justify-center">
                {d.open ? (
                  <span className="text-emerald-600 text-sm font-semibold">Abierta</span>
                ) : (
                  <span className="text-slate-600 text-sm">Puerta</span>
                )}
              </div>
            </button>
          ))}
        </div>
        {feedback && <div className="mt-3 text-sm text-amber-700">{feedback}</div>}
      </div>
    </div>
  );
}

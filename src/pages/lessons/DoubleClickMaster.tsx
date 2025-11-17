import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '@/components/ui/Button';
import { completeLesson } from '@/lib/progress';
import { supabase } from '@/lib/supabaseClient';

export default function DoubleClickMaster({ lessonId }: { lessonId: string }) {
  const navigate = useNavigate();
  const [phase, setPhase] = useState<'intro'|'running'|'done'|'timeout'>('intro');
  const [timeLeft, setTimeLeft] = useState(40);
  const [doubles, setDoubles] = useState(0);
  const [fails, setFails] = useState(0);
  const [claiming, setClaiming] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const areaRef = useRef<HTMLDivElement | null>(null);
  const [target, setTarget] = useState<{x:number;y:number;r:number}>({ x: 140, y: 140, r: 36 });
  const singleClickTimer = useRef<number | null>(null);

  const goal = 10;
  const maxFails = 5; // ajustado a 5

  useEffect(() => {
    if (phase !== 'running') return;
    if (timeLeft <= 0) { setPhase('timeout'); return; }
    const t = setInterval(() => setTimeLeft(t => t - 1), 1000);
    return () => clearInterval(t);
  }, [phase, timeLeft]);

  useEffect(() => {
    if (doubles >= goal) setPhase('done');
    if (fails >= maxFails) setPhase('timeout');
  }, [doubles, fails]);

  const start = () => {
    setPhase('running');
    setTimeLeft(40);
    setDoubles(0);
    setFails(0);
    randomizeTarget();
  };

  const randomizeTarget = () => {
    const el = areaRef.current; if (!el) return;
    const rect = el.getBoundingClientRect();
    const margin = 48;
    const x = Math.floor(Math.random() * (rect.width - margin*2)) + margin;
    const y = Math.floor(Math.random() * (rect.height - margin*2)) + margin;
    const r = 34 + Math.floor(Math.random()*10);
    setTarget({ x, y, r });
  };

  // calcula si un punto (x,y) está dentro del círculo
  const isInsideCircle = (px: number, py: number) => {
    const dx = px - target.x;
    const dy = py - target.y;
    return (dx*dx + dy*dy) <= (target.r*target.r);
  };

  const registerSingleClickFail = () => {
    setFails(f => f + 1);
    setFeedback('Clic sencillo. Debes hacer doble clic dentro del círculo.');
    window.setTimeout(() => setFeedback(null), 900);
  };

  const onAreaClick = (e: React.MouseEvent) => {
    if (phase !== 'running') return;
    const el = areaRef.current; if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    // cualquier clic sencillo cuenta como fallo (incluido dentro del círculo)
    if (singleClickTimer.current) window.clearTimeout(singleClickTimer.current);
    singleClickTimer.current = window.setTimeout(() => {
      registerSingleClickFail();
      singleClickTimer.current = null;
    }, 250);
  };

  const onAreaDoubleClick = (e: React.MouseEvent) => {
    if (phase !== 'running') return;
    const el = areaRef.current; if (!el) return;
    // cancelar el fallo del clic sencillo si es parte de doble clic
    if (singleClickTimer.current) {
      window.clearTimeout(singleClickTimer.current);
      singleClickTimer.current = null;
    }
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    if (isInsideCircle(x, y)) {
      setDoubles(v => v + 1);
      setFeedback('¡Bien! Doble clic dentro.');
      window.setTimeout(()=>setFeedback(null), 900);
      randomizeTarget(); // mover solo al acertar
    } else {
      // doble clic fuera del círculo: cuenta como 1 fallo
      setFails(f => f + 1);
      setFeedback('Doble clic fuera del círculo.');
      window.setTimeout(()=>setFeedback(null), 900);
    }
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
          setTimeout(() => { (window as any).__navigateToNext?.(next.id) || window.location.assign(`/lessons/${next.id}`); }, 500);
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
          <h2 className="text-2xl font-extrabold mb-2">Doble Clic: Llave Maestra</h2>
          <p className="text-slate-700 mb-4">El <strong>éxito</strong> solo cuenta con <strong>doble clic dentro del círculo</strong>. Cualquier <strong>clic sencillo</strong> en el área cuenta como <strong>fallo</strong>.</p>
          <div className="text-sm text-slate-600 mb-5">Objetivo: <strong>10</strong> aciertos (doble clic en el círculo). Tiempo: <strong>40s</strong>. Fallos permitidos: <strong>5</strong>.</div>
          <div className="flex items-center justify-center gap-3">
            <Button onClick={start}>Comenzar</Button>
            <Button className="bg-blue-600 text-white hover:bg-blue-700 focus:ring-blue-400" onClick={()=>navigate('/lessons')}>Volver a lecciones</Button>
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'timeout') {
    return (
      <div className="p-6 max-w-2xl mx-auto text-center">
        <h2 className="text-xl font-bold mb-2 text-red-600">Se acabó el tiempo</h2>
        <p className="mb-4">Doble clics conseguidos: <strong>{doubles}/{goal}</strong>. Fallos: <strong>{fails}/{maxFails}</strong></p>
        <div className="flex items-center justify-center gap-3">
          <Button onClick={()=>setPhase('intro')}>Volver</Button>
          <Button variant="ghost" onClick={()=>setPhase('intro')}>Intentar de nuevo</Button>
        </div>
      </div>
    );
  }

  if (phase === 'done') {
    return (
      <div className="p-6 max-w-2xl mx-auto text-center">
        <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-6">
          <h2 className="text-2xl font-bold mb-2 text-emerald-800">¡Completado!</h2>
          <p className="mb-2">Lograste {doubles} doble clics. ¡Excelente coordinación!</p>
          <div className="flex items-center justify-center gap-3 mt-3">
            <Button onClick={claim} disabled={claiming}>{claiming ? 'Registrando...' : 'Reclamar XP'}</Button>
            <Button variant="ghost" onClick={()=>setPhase('intro')}>Volver</Button>
          </div>
          {feedback && <div className="mt-3 text-emerald-700">{feedback}</div>}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-4xl mx-auto select-none">
      <div className="flex items-center justify-between mb-4 text-lg">
        <div>Tiempo: <strong>{timeLeft}s</strong></div>
        <div>Progreso: {doubles}/{goal}</div>
        <div>Fallos: {fails}/{maxFails}</div>
      </div>
      <div
        ref={areaRef}
        onClick={onAreaClick}
        onDoubleClick={onAreaDoubleClick}
        className="mx-auto rounded-2xl bg-white border shadow-inner relative"
        style={{ width: '100%', maxWidth: 720, height: 360, cursor: 'crosshair' }}
      >
        <span
          className="absolute rounded-full bg-indigo-500 shadow-lg transition-all duration-400"
          style={{ left: target.x - target.r, top: target.y - target.r, width: target.r*2, height: target.r*2 }}
        />
        <div className="absolute inset-x-0 bottom-3 text-center text-base text-slate-600">Necesitas <strong>doble clic</strong> dentro del círculo. Clic sencillo cuenta como <strong>fallo</strong>.</div>
      </div>
    </div>
  );
}

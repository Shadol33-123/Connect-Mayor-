import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '@/components/ui/Button';
import { completeLesson } from '@/lib/progress';
import { supabase } from '@/lib/supabaseClient';

type Props = { lessonId: string };

// Pointer Follow: sigue el círculo dentro del rectángulo y mantenlo por 10s
export default function PointerFollow({ lessonId }: Props) {
  const [phase, setPhase] = useState<'intro'|'running'|'done'|'timeout'>('intro');
  const [timeLeft, setTimeLeft] = useState(30);
  const [attemptsLeft, setAttemptsLeft] = useState(5);
  const [holdSec, setHoldSec] = useState(0);
  const requiredHold = 10;
  const [claiming, setClaiming] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Animación: el objetivo se mueve con velocidad constante rebotando en los bordes del rectángulo
  const rafRef = useRef<number | null>(null);
  const lastTsRef = useRef<number | null>(null);
  const centerRef = useRef({ x: 0, y: 0, r: 24 }); // coordenadas locales al rectángulo
  const velRef = useRef({ vx: 90, vy: 60 }); // px/seg (un poco más lento)
  const holdMsRef = useRef(0); // acumulador en milisegundos
  const areaRef = useRef<HTMLDivElement | null>(null);
  const cursorRef = useRef<{x:number,y:number}|null>(null);
  const insideRef = useRef(false);
  const leaveTimeoutRef = useRef<number | null>(null);
  const navigate = useNavigate();

  useEffect(()=>{
    if (phase !== 'running') return;
    if (timeLeft <= 0) { setPhase('timeout'); return; }
    const t = setInterval(()=> setTimeLeft(s=>s-1), 1000);
    return ()=> clearInterval(t);
  },[phase,timeLeft]);

  const start = () => {
    setPhase('running');
    setTimeLeft(30);
    setAttemptsLeft(5);
    setHoldSec(0);
    setCompleted(false);
    setFeedback(null);
  };

  const step = (ts: number) => {
    const el = areaRef.current;
    if (!el) { rafRef.current = requestAnimationFrame(step); return; }
    const rect = el.getBoundingClientRect();
    const w = rect.width; const h = rect.height;

    // Inicializar
    if (lastTsRef.current == null) {
      lastTsRef.current = ts;
      // posicion inicial centrada en el rectángulo
      centerRef.current = { x: w/2, y: h/2, r: 26 };
    }

    // delta tiempo con clamp para evitar saltos si la pestaña estuvo inactiva
  const dt = Math.min((ts - (lastTsRef.current || ts)) / 1000, 0.05);
    lastTsRef.current = ts;

    // Actualizar posición (coordenadas locales)
    let { x, y, r } = centerRef.current;
    let { vx, vy } = velRef.current;
    x += vx * dt; y += vy * dt;

    // Rebote en bordes con padding del radio
    if (x <= r) { x = r; vx = Math.abs(vx); }
    else if (x >= w - r) { x = w - r; vx = -Math.abs(vx); }
    if (y <= r) { y = r; vy = Math.abs(vy); }
    else if (y >= h - r) { y = h - r; vy = -Math.abs(vy); }
    centerRef.current = { x, y, r };
    velRef.current = { vx, vy };

    // evaluar cursor si tenemos última posición (convertir a coords locales)
  let insideNow = false;
  if (cursorRef.current) insideNow = evaluate(cursorRef.current.x, cursorRef.current.y);

    // acumular tiempo de permanencia dentro
    if (insideNow) {
      holdMsRef.current += dt * 1000;
    }
    const newHoldSec = Math.floor(holdMsRef.current / 1000);
    setHoldSec((prev)=> (prev === newHoldSec ? prev : newHoldSec));

    rafRef.current = requestAnimationFrame(step);
  };

  const evaluate = (clientX: number, clientY: number): boolean => {
    const el = areaRef.current;
    if (!el) return false;
    const rect = el.getBoundingClientRect();
    // convertir a coordenadas locales del rectángulo
    const localX = clientX - rect.left;
    const localY = clientY - rect.top;
    const { x, y, r } = centerRef.current;
    const dx = localX - x; const dy = localY - y;
    const inside = (dx*dx + dy*dy) <= (r*r);
    if (inside) {
      if (leaveTimeoutRef.current) { window.clearTimeout(leaveTimeoutRef.current); leaveTimeoutRef.current = null; }
      if (!insideRef.current) insideRef.current = true;
    } else {
      if (!leaveTimeoutRef.current) {
        leaveTimeoutRef.current = window.setTimeout(()=> {
          leaveTimeoutRef.current = null;
          if (!insideRef.current) {
            setAttemptsLeft(a => {
              const next = a - 1;
              if (next <= 0) {
                setFeedback('Se acabaron los intentos. Reintenta.');
                setTimeout(()=>setFeedback(null), 1200);
                setPhase('timeout');
                return 0;
              }
              setFeedback(`Saliste del objetivo. Intentos restantes: ${next}`);
              setTimeout(()=>setFeedback(null), 1000);
              return next;
            });
            // reiniciar progreso continuo
            holdMsRef.current = 0;
            setHoldSec(0);
          }
        }, 800);
      }
      insideRef.current = false;
    }
    return inside;
  };

  const handleLeave = () => {
    if (phase !== 'running') return;
    // Mueve el cursor virtualmente muy lejos para considerarlo fuera
    cursorRef.current = { x: -1e6, y: -1e6 };
    evaluate(-1e6, -1e6);
  };

  const handleMove = (e: React.PointerEvent) => {
    if (phase !== 'running') return;
    cursorRef.current = { x: e.clientX, y: e.clientY };
    evaluate(e.clientX, e.clientY);
  };

  useEffect(()=>{
    if (holdSec >= requiredHold) setPhase('done');
  },[holdSec]);

  useEffect(()=>{
    if (phase === 'running') {
      lastTsRef.current = null; // reiniciar temporizador
      holdMsRef.current = 0;
      setHoldSec(0);
      rafRef.current = requestAnimationFrame(step);
    } else {
      if (rafRef.current) { cancelAnimationFrame(rafRef.current); rafRef.current = null; }
      if (leaveTimeoutRef.current) { window.clearTimeout(leaveTimeoutRef.current); leaveTimeoutRef.current = null; }
    }
    return ()=> {
      if (rafRef.current) { cancelAnimationFrame(rafRef.current); rafRef.current = null; }
      if (leaveTimeoutRef.current) { window.clearTimeout(leaveTimeoutRef.current); leaveTimeoutRef.current = null; }
    };
  },[phase]);

  const claim = async () => {
    setClaiming(true);
    try {
      await completeLesson(lessonId);
      setCompleted(true);
      const { data: current } = await supabase.from('lessons').select('unit_id, order_index').eq('id', lessonId).single();
      if (current?.unit_id) {
        const { data: next } = await supabase.from('lessons').select('id').eq('unit_id', current.unit_id).gt('order_index', current.order_index).order('order_index', { ascending: true }).limit(1).single();
        if (next?.id) setTimeout(()=> { (window as any).__navigateToNext?.(next.id) || window.location.assign(`/lessons/${next.id}`); }, 700);
      }
    } catch (err: any) { setFeedback(err?.message || 'Error al registrar XP.'); }
    finally { setClaiming(false); }
  };

  if (phase === 'intro') {
    return (
      <div className="p-6 max-w-3xl mx-auto text-center">
        <div className="bg-gradient-to-r from-emerald-400 to-green-500 text-white rounded-2xl p-6 shadow-md">
          <h2 className="text-2xl font-extrabold mb-2">Movimiento del Puntero</h2>
          <p className="mb-4 opacity-90">Sigue el círculo dentro del rectángulo y mantén el puntero encima por <strong>{requiredHold} segundos</strong>. Tienes {attemptsLeft} intentos y <strong>30 segundos</strong>.</p>
          <div className="flex items-center justify-center gap-3">
            <Button onClick={start}>Comenzar</Button>
            <Button className="bg-blue-600 text-white hover:bg-blue-700 focus:ring-blue-400" onClick={()=>navigate('/lessons')}>Volver a lecciones</Button>
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'timeout') return (
    <div className="p-6 max-w-2xl mx-auto text-center">
      <h2 className="text-xl font-bold mb-2 text-red-600">Se acabó el tiempo</h2>
      <p className="mb-4">No te preocupes — puedes intentarlo de nuevo.</p>
      <div className="flex items-center justify-center gap-3">
        <Button onClick={()=>setPhase('intro')}>Volver</Button>
        <Button onClick={start} variant="ghost">Intentar otra vez</Button>
      </div>
    </div>
  );

  if (phase === 'done') return (
    <div className="p-6 max-w-2xl mx-auto text-center">
      <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-6">
        <h2 className="text-2xl font-bold mb-2 text-emerald-800">¡Completado!</h2>
        <p className="mb-2">Has logrado mantener el puntero por {requiredHold} segundos. ¡Excelente!</p>
        <div className="flex items-center justify-center gap-3 mt-3">
          <Button onClick={claim} disabled={claiming || completed}>{claiming ? 'Registrando...' : (completed ? 'Reclamado' : 'Reclamar XP')}</Button>
          <Button variant="ghost" onClick={()=>setPhase('intro')}>Volver</Button>
        </div>
        {feedback && <div className="mt-3 text-red-600">{feedback}</div>}
        {completed && <div className="mt-3 text-green-600">XP registrada.</div>}
      </div>
    </div>
  );

  // running
  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-4">
        <div>Tiempo restante: <strong>{timeLeft}s</strong></div>
        <div>Progreso: {holdSec} / {requiredHold}s</div>
      </div>

      <div className="mb-4 p-4 bg-slate-50 rounded">
        <div className="mb-3 text-sm text-slate-600">Sigue el círculo con el puntero. Si sales del objetivo, perderás intentos y se reiniciará el conteo.</div>
        <div
          ref={areaRef as any}
          onPointerMove={handleMove}
          onPointerLeave={handleLeave}
          className="mx-auto mt-6 rounded-lg bg-white shadow-inner border border-slate-200 relative overflow-hidden"
          style={{ width: '80%', height: 360, cursor: 'crosshair' }}
        >
          {/* Círculo objetivo posicionándose via CSS transform desde coordenadas de ventana */}
          <TargetVisual getCenter={()=>centerRef.current} />
          <div className="absolute text-xs bottom-3 right-3 text-slate-500">Intentos: {attemptsLeft}</div>
        </div>
        {feedback && <div className="mt-2 text-sm text-amber-700">{feedback}</div>}
      </div>

      <div className="text-xs text-slate-500">Consejo: mantén el cursor estable sobre el objetivo.</div>
    </div>
  );
}

function TargetVisual({ getCenter }: { getCenter: () => { x:number; y:number; r:number } }) {
  // Renderiza el círculo; se refresca en intervalos cortos para seguir el movimiento
  const [, force] = useState(0);
  useEffect(()=>{
    const id = setInterval(()=> force(x=>x+1), 100);
    return ()=> clearInterval(id);
  },[]);
  const { x, y, r } = getCenter();
  const style: React.CSSProperties = {
    position: 'absolute',
    width: r*2,
    height: r*2,
    left: x - r,
    top: y - r,
    background: '#0ea5e9',
    borderRadius: '9999px',
    boxShadow: '0 6px 16px rgba(0,0,0,0.15)'
  };
  return <div style={style} aria-hidden />;
}

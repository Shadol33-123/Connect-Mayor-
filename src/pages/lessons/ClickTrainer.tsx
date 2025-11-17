import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '@/components/ui/Button';
import { completeLesson } from '@/lib/progress';
import { supabase } from '@/lib/supabaseClient';

type Props = { lessonId: string };

export default function ClickTrainer({ lessonId }: Props) {
  const [phase, setPhase] = useState<'intro'|'running'|'done'|'timeout'>('intro');
  const [timeLeft, setTimeLeft] = useState(30);
  const [points, setPoints] = useState(0);
  const [pos, setPos] = useState({ x: 0, y: 0 }); // position in px relative center
  const [ripples, setRipples] = useState<Array<{id:number,left:number,top:number}>>([]);
  const [targetCount] = useState(15); // target clicks to win
  const [attemptsLeft, setAttemptsLeft] = useState(5);
  const [blocked, setBlocked] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [animState, setAnimState] = useState<'idle'|'success'|'fail'>('idle');
  const [claiming, setClaiming] = useState(false);
  const [completed, setCompleted] = useState(false);
  const navigate = useNavigate();

  // small WebAudio helper
  const playTone = (freq: number, dur = 0.1) => {
    try {
      const Ctx = (window as any).AudioContext || (window as any).webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx();
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.value = freq;
      g.gain.value = 0.0001;
      o.connect(g);
      g.connect(ctx.destination);
      const now = ctx.currentTime;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(0.08, now + 0.01);
      o.start(now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      o.stop(now + dur + 0.02);
      setTimeout(()=>{ try { ctx.close(); } catch{} }, (dur+0.05)*1000);
    } catch (err) {
      // ignore
    }
  };

  useEffect(()=>{
    if (phase !== 'running') return;
    if (timeLeft <= 0) { setPhase('timeout'); return; }
    const t = setInterval(()=> setTimeLeft(t=>t-1), 1000);
    return ()=> clearInterval(t);
  },[phase,timeLeft]);

  const start = () => {
    setPhase('running');
    setTimeLeft(30);
    setPoints(0);
    setAttemptsLeft(5);
    setBlocked(false);
    setFeedback(null);
    setCompleted(false);
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    if (phase !== 'running') return;
    // pointer.button: 0 left, 2 right
    const btn = (e as any).button;
    const isRight = btn === 2;
    const isLeft = btn === 0;
    if (!isLeft && !isRight) return;

    // Expect left on even, right on odd
    const expectRight = (points % 2) === 1;
    const usedRight = isRight;

    // spawn ripple at pointer location relative to center
    try {
      const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
      const left = Math.round(e.clientX - rect.left - rect.width / 2);
      const top = Math.round(e.clientY - rect.top - rect.height / 2);
      const id = Date.now() + Math.floor(Math.random()*1000);
      setRipples(r => [...r, { id, left, top }]);
      setTimeout(() => setRipples(r => r.filter(x => x.id !== id)), 700);
    } catch (err) {
      // ignore
    }

    if (expectRight === usedRight) {
      setPoints(p => p + 1);
      setAnimState('success');
      setFeedback('Buen click');
      // sound + haptic
      try { playTone(880, 0.06); if (navigator.vibrate) navigator.vibrate(50); } catch {}
      // move circle to a new random position within the area bounds
      try {
        const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
        const clamp = (v:number, m:number) => Math.max(-m, Math.min(m, v));
        const maxX = Math.min(160, Math.max(40, Math.floor(rect.width / 2) - 40));
        const maxY = Math.min(160, Math.max(40, Math.floor(rect.height / 2) - 40));
        const nextX = clamp(Math.floor(Math.random() * (maxX*2) - maxX), maxX);
        const nextY = clamp(Math.floor(Math.random() * (maxY*2) - maxY), maxY);
        setPos({ x: nextX, y: nextY });
      } catch {
        const nextX = Math.floor(Math.random() * 320 - 160);
        const nextY = Math.floor(Math.random() * 320 - 160);
        setPos({ x: nextX, y: nextY });
      }
      setTimeout(()=>{ setAnimState('idle'); setFeedback(null); },500);
    } else {
  setAnimState('fail');
  try { playTone(220, 0.1); if (navigator.vibrate) navigator.vibrate(30); } catch {}
      setTimeout(()=>setAnimState('idle'),400);
      setAttemptsLeft(a => {
        const next = a - 1;
        if (next <= 0) {
          setBlocked(true);
          setFeedback('Se acabaron los intentos para este objetivo. Inténtalo de nuevo.');
          setTimeout(()=>setFeedback(null),1200);
          return 0;
        }
        setFeedback(`Incorrecto — intentos restantes: ${next}`);
        setTimeout(()=>setFeedback(null),900);
        return next;
      });
    }
  };

  // prevent context menu on right-click inside the area
  const handleContext = (e: React.MouseEvent) => {
    e.preventDefault();
  };

  useEffect(()=>{
    if (points >= targetCount) setPhase('done');
  },[points,targetCount]);

  const claim = async () => {
    setClaiming(true);
    try {
      await completeLesson(lessonId);
      setCompleted(true);
      // buscar siguiente lesson en la misma unidad por order_index > current
      const { data: current } = await supabase.from('lessons').select('unit_id, order_index').eq('id', lessonId).single();
      if (current?.unit_id) {
        const { data: next } = await supabase.from('lessons').select('id').eq('unit_id', current.unit_id).gt('order_index', current.order_index).order('order_index', { ascending: true }).limit(1).single();
        if (next?.id) {
          // navegar a la siguiente lección
          setTimeout(()=> {
            // small delay so user sees success
            (window as any).__navigateToNext?.(next.id) || window.location.assign(`/lessons/${next.id}`);
          }, 700);
        }
      }
    } catch (err: any) {
      setFeedback(err?.message || 'Error al registrar XP. Asegúrate de estar autenticado.');
    } finally { setClaiming(false); }
  };

  if (phase === 'intro') {
    return (
      <div className="p-6 max-w-3xl mx-auto text-center">
        <div className="bg-gradient-to-r from-emerald-400 to-green-500 text-white rounded-2xl p-6 shadow-md">
          <h2 className="text-2xl font-extrabold mb-2">Click Trainer: Red & Blue</h2>
          <p className="mb-4 opacity-90">AZUL = Click Izquierdo | ROJO = Click Derecho. Tendrás <strong>30 segundos</strong> para alcanzar {targetCount} puntos. Si fallas, pierdes intentos. Si se acaban los intentos o el tiempo, podrás reintentar.</p>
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
        <p className="mb-2">Has conseguido {points} puntos. ¡Buen trabajo!</p>
        <div className="flex items-center justify-center gap-3 mt-3">
          <Button onClick={claim} disabled={claiming || completed}>{claiming ? 'Registrando...' : (completed ? 'Reclamado' : 'Reclamar XP')}</Button>
          <Button variant="ghost" onClick={()=>setPhase('intro')}>Volver</Button>
        </div>
        {feedback && <div className="mt-3 text-red-600">{feedback}</div>}
        {completed && <div className="mt-3 text-green-600">XP registrada.</div>}
      </div>
    </div>
  );

  // running UI
  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-4">
        <div>Tiempo restante: <strong>{timeLeft}s</strong></div>
        <div>Puntos: {points} / {targetCount}</div>
      </div>

      <div className="mb-4 p-4 bg-slate-50 rounded">
        <div className="mb-3 text-sm text-slate-600">Haz click en el rectángulo: usa click izquierdo para AZUL y click derecho para ROJO. Alterna objetivo cada punto.</div>
        <div className="flex items-center justify-center mb-2">
          {/* objetivo badge */}
          <div className={`px-3 py-1 rounded-full text-sm font-semibold ${((points % 2) === 0) ? 'bg-blue-500 text-white' : 'bg-red-500 text-white'} animate-pulse`}>
            Objetivo: {((points % 2) === 0) ? 'AZUL' : 'ROJO'}
          </div>
        </div>
        <div
          onPointerDown={handlePointerDown}
          onContextMenu={handleContext}
          className="mx-auto mt-6 rounded-lg bg-white shadow-inner border border-slate-200"
          style={{ width: '80%', height: 360, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
        >
          <div className="relative w-full h-full flex items-center justify-center">
              <div
                className={`w-20 h-20 rounded-full shadow-lg transform transition-all duration-500 ${animState === 'success' ? 'scale-110' : ''} ${animState === 'fail' ? 'translate-y-1' : ''}`}
                style={{
                  background: (points % 2) === 0 ? '#0ea5e9' : '#ef4444',
                  boxShadow: animState === 'fail' ? '0 6px 12px rgba(0,0,0,0.12)' : undefined,
                  transform: `translate(${pos.x}px, ${pos.y}px) ${animState === 'success' ? 'scale(1.08)' : ''}`
                }}
              />
              {ripples.map(r => (
                <span key={r.id} className="absolute block rounded-full bg-white/40" style={{ width: 80, height: 80, left: `calc(50% + ${r.left}px - 40px)`, top: `calc(50% + ${r.top}px - 40px)`, transformOrigin: 'center', animation: 'ripple 700ms ease-out' }} />
              ))}
              <style>{`@keyframes ripple { from { opacity: 0.9; transform: scale(0.2); } to { opacity: 0; transform: scale(1.6); } }`}</style>
          </div>
        </div>

        <div className="mt-4 text-sm text-slate-600">Intentos restantes: <strong>{attemptsLeft}</strong></div>
        {feedback && <div className="mt-2 text-sm text-amber-700">{feedback}</div>}

        {blocked && (
          <div className="mt-3 flex items-center gap-2">
            <Button onClick={() => { setAttemptsLeft(5); setBlocked(false); setFeedback(null); }}>Reintentar</Button>
            <Button variant="ghost" onClick={() => { setBlocked(false); setAttemptsLeft(5); setPoints(p => Math.min(p+1,targetCount)); }}>Saltar objetivo</Button>
          </div>
        )}

      </div>

      <div className="text-xs text-slate-500">Precisión aproximada: {points === 0 ? '0%' : Math.round((points/(points + (5 - attemptsLeft || 0))) * 100)}%</div>
    </div>
  );
}

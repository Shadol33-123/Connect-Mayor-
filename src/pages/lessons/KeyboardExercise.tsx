import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '@/components/ui/Button';
import { completeLesson } from '@/lib/progress';

type Props = { lessonId: string };

const WORDS = [
  'casa','gato','arbol','sol','mesa','libro','puerta','botella','silla','bicicleta','ventana','cielo'
];

export default function KeyboardExercise({ lessonId }: Props) {
  const [phase, setPhase] = useState<'intro'|'running'|'done'|'timeout'>('intro');
  const [timeLeft, setTimeLeft] = useState(60);
  const navigate = useNavigate();
  const words = useMemo(() => {
    // pick 8 random distinct words
    const shuffled = [...WORDS].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, 8);
  }, []);
  const [index, setIndex] = useState(0);
  const [input, setInput] = useState('');
  const [correctCount, setCorrectCount] = useState(0);
  const [attemptsLeft, setAttemptsLeft] = useState(5);
  const [blocked, setBlocked] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [claiming, setClaiming] = useState(false);
  const [claimError, setClaimError] = useState<string | null>(null);

  useEffect(() => {
    if (phase !== 'running') return;
    if (timeLeft <= 0) {
      setPhase('timeout');
      return;
    }
    const t = setInterval(() => setTimeLeft(t => t - 1), 1000);
    return () => clearInterval(t);
  }, [phase, timeLeft]);

  useEffect(() => {
    if (correctCount >= words.length) {
      setPhase('done');
    }
  }, [correctCount, words.length]);

  const start = () => {
    setPhase('running');
    setTimeLeft(60);
    setIndex(0);
    setInput('');
    setCorrectCount(0);
    setCompleted(false);
  };

  const handleSubmit = (e?: any) => {
    if (e) e.preventDefault();
    if (blocked) {
      setFeedback('Pulsa Reintentar para intentar de nuevo.');
      setTimeout(()=>setFeedback(null),900);
      return;
    }
    const target = words[index];
    if (input.trim().toLowerCase() === target.toLowerCase()) {
      setCorrectCount(c => c + 1);
      setIndex(i => Math.min(i + 1, words.length - 1));
      setInput('');
      setAttemptsLeft(5);
      setFeedback('Correcto');
      setTimeout(()=>setFeedback(null),900);
      return;
    }
    // incorrect
    setAttemptsLeft(a => {
      const next = a - 1;
      if (next <= 0) {
        // block the user for this word and ask to retry
        setBlocked(true);
        setInput('');
        setFeedback('Se acabaron los intentos para esta palabra. Inténtalo de nuevo.');
        setTimeout(()=>setFeedback(null),1200);
        return 0; // show 0 attempts until user retries
      }
      setFeedback(`Incorrecto — intentos restantes: ${next}`);
      setTimeout(()=>setFeedback(null),900);
      return next;
    });
  };

  const claim = async () => {
    setClaimError(null);
    setClaiming(true);
    try {
      await completeLesson(lessonId);
      setCompleted(true);
    } catch (err: any) {
      console.error(err);
      setClaimError(err?.message || 'Error al registrar XP. Asegúrate de estar autenticado.');
    } finally {
      setClaiming(false);
    }
  };

  if (phase === 'intro') {
    return (
      <div className="p-6 max-w-2xl mx-auto text-center">
        <div className="bg-gradient-to-r from-emerald-400 to-green-500 text-white rounded-2xl p-6 shadow-md">
          <h2 className="text-2xl font-extrabold mb-2">¡Bienvenido al ejercicio de teclado!</h2>
          <p className="mb-4 opacity-90">En este ejercicio practicarás escribir palabras sencillas para ganar agilidad con el teclado. Tendrás <strong>60 segundos</strong> y <strong>8 palabras</strong>. Cuando estés listo, pulsa Comenzar.</p>
          <div className="flex items-center justify-center gap-3">
            <Button onClick={start}>Comenzar</Button>
            <Button className="bg-blue-600 text-white hover:bg-blue-700 focus:ring-blue-400" onClick={() => navigate('/lessons')}>Volver a lecciones</Button>
          </div>
        </div>
        <div className="mt-4 text-sm text-slate-600">Consejo: escribe con calma y sin usar copiar/pegar.</div>
      </div>
    );
  }

  if (phase === 'timeout') return (
    <div className="p-6 max-w-2xl mx-auto text-center">
      <h2 className="text-xl font-bold mb-2 text-red-600">Se acabó el tiempo</h2>
      <p className="mb-4">No te preocupes — puedes intentarlo de nuevo.</p>
      <div className="flex items-center justify-center gap-3">
        <Button onClick={() => setPhase('intro')}>Volver</Button>
        <Button onClick={start} variant="ghost">Intentar otra vez</Button>
      </div>
    </div>
  );

  if (phase === 'done') return (
    <div className="p-6 max-w-2xl mx-auto text-center">
      <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-6">
        <h2 className="text-2xl font-bold mb-2 text-emerald-800">¡Completado!</h2>
        <p className="mb-2">Has escrito las {words.length} palabras correctamente. ¡Buen trabajo!</p>
        <div className="flex items-center justify-center gap-3 mt-3">
          <Button onClick={claim} className="mb-2" disabled={claiming || completed}>
            {claiming ? 'Registrando...' : (completed ? 'Reclamado' : 'Reclamar XP')}
          </Button>
          <Button variant="ghost" onClick={() => setPhase('intro')}>Volver</Button>
        </div>
        {claimError && <div className="mt-3 text-red-600">{claimError}</div>}
        {completed && <div className="mt-3 text-green-600">XP registrada.</div>}
      </div>
    </div>
  );

  // running
  return (
    <div className="p-6 max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-4">
        <div>Tiempo: <strong>{timeLeft}s</strong></div>
        <div>Progreso: {correctCount}/{words.length}</div>
      </div>
      <div className="mb-4 p-4 bg-slate-50 rounded">
        <div className="text-sm text-slate-600 mb-2">Escribe la palabra:</div>
        <div className="text-2xl font-mono mb-2">{words[index]}</div>
        <form onSubmit={handleSubmit} className="flex gap-2">
          <input autoFocus value={input} onChange={e=>setInput(e.target.value)} className="flex-1 border px-3 py-2 rounded" disabled={blocked} />
          <Button type="submit" disabled={blocked}>Enviar</Button>
        </form>
        <div className="mt-2 text-sm text-slate-600">Intentos restantes: <strong>{attemptsLeft}</strong></div>
        {feedback && <div className="mt-2 text-sm text-amber-700">{feedback}</div>}
        {blocked && (
          <div className="mt-3 flex items-center gap-2">
            <Button onClick={() => {
              setAttemptsLeft(5);
              setBlocked(false);
              setInput('');
              setFeedback(null);
            }}>Reintentar</Button>
            <Button variant="ghost" onClick={() => {
              // allow skipping the word and continue
              setBlocked(false);
              setIndex(i => Math.min(i + 1, words.length - 1));
              setAttemptsLeft(5);
              setInput('');
            }}>Saltar palabra</Button>
          </div>
        )}
      </div>
      <div className="text-xs text-slate-500">Si terminas todas las palabras antes del tiempo, podrás reclamar la XP.</div>
    </div>
  );
}

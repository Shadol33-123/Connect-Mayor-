import { useEffect, useState } from 'react';
import Button from '@/components/ui/Button';
import { completeLesson } from '@/lib/progress';
import { useNavigate } from 'react-router-dom';

// Virtual keyboard supporting Enter highlight
const KEY_ROWS = [
  ['Esc','F1','F2','F3','F4','F5','F6','F7','F8','F9','F10','F11','F12'],
  ['`','1','2','3','4','5','6','7','8','9','0','-','=','Backspace'],
  ['Tab','Q','W','E','R','T','Y','U','I','O','P','[',']','\\'],
  ['Caps','A','S','D','F','G','H','J','K','L',';','"','Enter'],
  ['Shift','Z','X','C','V','B','N','M',',','.','/','Shift'],
  ['Ctrl','Alt','Space','Alt','Ctrl'],
];

function VirtualKeyboard({ activeKey }: { activeKey: string | null }) {
  return (
    <div className="space-y-1 select-none text-[10px] sm:text-xs">
      {KEY_ROWS.map((row,i) => (
        <div key={i} className="flex gap-1 justify-center">
          {row.map(k => {
            const isEnter = k.toLowerCase() === 'enter';
            const isActive = activeKey && k.toLowerCase() === activeKey.toLowerCase();
            return (
              <div
                key={k}
                className={`px-2 py-2 rounded bg-slate-100 border text-slate-700 shadow-sm min-w-[30px] text-center ${isEnter? 'bg-amber-50 border-amber-300' : ''} ${isActive? 'ring-2 ring-emerald-500 scale-105' : ''}`}
              >
                {isEnter? 'Enter' : k}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

export default function EnterLesson({ lessonId }: { lessonId: string }) {
  const navigate = useNavigate();
  const [phase, setPhase] = useState<'intro'|'explain'|'practice1'|'practice2'|'practice3'|'reward'|'done'>('intro');
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [text, setText] = useState('');
  const [lines, setLines] = useState<string[]>(['']);
  const [ok1, setOk1] = useState(false);
  const [ok2, setOk2] = useState(false);
  const [ok3, setOk3] = useState(false);
  const expectedP3 = ['HOLA','MUNDO','AMIGO'];
  const [claiming, setClaiming] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const reset = () => { setText(''); setLines(['']); setActiveKey(null); };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      setActiveKey(e.key);
      if (!phase.startsWith('practice')) return;
      if (e.key === 'Backspace') {
        if (phase === 'practice2' || phase === 'practice3') {
          // delete from multi-line buffer
          e.preventDefault();
          setLines(prev => {
            const copy = [...prev];
            const last = copy[copy.length - 1] ?? '';
            if (last.length > 0) copy[copy.length - 1] = last.slice(0, -1);
            else if (copy.length > 1) copy.pop();
            return copy;
          });
          return;
        }
        setText(t => t.slice(0, -1));
        e.preventDefault();
        return;
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        if (phase === 'practice1') {
          // confirm action
          setOk1(true);
          return;
        }
        if (phase === 'practice2' || phase === 'practice3') {
          setLines(prev => [...prev, '']);
          return;
        }
      }
      if (e.key.length === 1 && /[a-zA-Z0-9 ]/.test(e.key)) {
        if (phase === 'practice2' || phase === 'practice3') {
          setLines(prev => {
            const copy = [...prev];
            copy[copy.length - 1] = (copy[copy.length - 1] ?? '') + e.key.toUpperCase();
            return copy;
          });
        } else {
          setText(t => t + e.key.toUpperCase());
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase]);

  useEffect(() => {
    if (phase === 'practice2') {
      // Goal: write "HOLA" then press Enter to go to next line (so lines length >= 2 and first line equals target)
      setOk2(lines.length >= 2 && lines[0] === 'HOLA');
    }
    if (phase === 'practice3') {
      // Goal: create 3 non-empty lines: HOLA, MUNDO, AMIGO
      const nonEmpty = lines.filter(l => l.trim().length > 0);
      const ok = nonEmpty.length >= 3 && nonEmpty[0] === 'HOLA' && nonEmpty[1] === 'MUNDO' && nonEmpty[2] === 'AMIGO';
      setOk3(ok);
    }
  }, [lines, phase]);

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
          <div className="text-xs uppercase tracking-wider text-slate-500">Lección</div>
          <h2 className="text-2xl font-extrabold mb-2">El Botón de ¡Acción! (Enter)</h2>
          <p className="text-slate-700">Concepto: la tecla <strong>Enter</strong> o <strong>Intro</strong>.</p>
          <p className="text-slate-700 mt-2">La tecla "Enter" o "Intro" (la grande con forma de L al revés) es como decir "¡Listo!" o "¡Adelante!". Se usa para confirmar o para bajar a una nueva línea.</p>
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
          <div className="text-xs uppercase tracking-wider text-slate-500">Explicación</div>
          <h3 className="text-xl font-bold mb-3">¿Cómo se usa Enter?</h3>
          <p className="text-slate-700 text-sm mb-4">Enter confirma acciones (como enviar) o baja a una nueva línea cuando estás escribiendo textos.</p>
          <div className="mb-4">
            <VirtualKeyboard activeKey={activeKey} />
            <div className="mt-2 text-xs text-slate-500">Pulsa Enter y observa cómo se ilumina.</div>
          </div>
          <div className="flex gap-3">
            <Button onClick={() => { reset(); setPhase('practice1'); }}>Practicar</Button>
            <Button variant="ghost" onClick={() => navigate('/lessons')}>Volver</Button>
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'practice1') {
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <div className="bg-white border rounded-2xl p-6 shadow-sm">
          <div className="mb-4">
            <div className="text-xs uppercase tracking-wider text-slate-500">Sección 1</div>
            <h3 className="text-xl font-bold">Confirmar con Enter</h3>
            <p className="text-slate-700 text-sm">Escribe algo y luego presiona Enter para confirmar.</p>
          </div>
          <VirtualKeyboard activeKey={activeKey} />
          <div className="mt-4 bg-slate-50 border rounded-xl p-4">
            <div className="text-xs text-slate-500 mb-1">Área de escritura</div>
            <div className="text-lg font-mono tracking-wider min-h-[32px]">{text}</div>
          </div>
          <div className="mt-3 text-sm text-slate-600">Progreso: {ok1 ? '✔ Confirmado' : 'Presiona Enter para confirmar'}</div>
          <div className="mt-5 flex gap-3">
            <Button onClick={() => { if (ok1) { reset(); setPhase('practice2'); } }} disabled={!ok1}>Siguiente</Button>
            <Button variant="secondary" onClick={reset}>Reiniciar</Button>
            <Button variant="ghost" onClick={() => setPhase('explain')}>Volver</Button>
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'practice2') {
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <div className="bg-white border rounded-2xl p-6 shadow-sm">
          <div className="mb-4">
            <div className="text-xs uppercase tracking-wider text-slate-500">Sección 2</div>
            <h3 className="text-xl font-bold">Nueva línea</h3>
            <p className="text-slate-700 text-sm">Objetivo: escribe <span className="underline decoration-emerald-600 underline-offset-4 font-semibold">HOLA</span> y presiona Enter para crear una nueva línea.</p>
          </div>
          <VirtualKeyboard activeKey={activeKey} />
          <div className="mt-4 bg-slate-50 border rounded-xl p-4">
            <div className="text-xs text-slate-500 mb-1">Área multilínea</div>
            <div className="text-lg font-mono tracking-wider min-h-[72px] whitespace-pre-wrap">{lines.join('\n')}</div>
          </div>
          <div className="mt-3 text-sm text-slate-600">Progreso: {ok2 ? '✔ Completado' : 'Escribe HOLA y presiona Enter'}</div>
          <div className="mt-5 flex gap-3">
            <Button onClick={() => { if (ok2) { reset(); setPhase('practice3'); } }} disabled={!ok2}>Siguiente</Button>
            <Button variant="secondary" onClick={reset}>Reiniciar</Button>
            <Button variant="ghost" onClick={() => { reset(); setPhase('practice1'); }}>Volver</Button>
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'practice3') {
    const nonEmpty = lines.filter(l => l.trim().length > 0);
    let currentIndex = 0;
    if (nonEmpty[0] === 'HOLA') currentIndex = 1; else currentIndex = 0;
    if (nonEmpty[0] === 'HOLA' && nonEmpty[1] === 'MUNDO') currentIndex = 2;
    if (nonEmpty[0] === 'HOLA' && nonEmpty[1] === 'MUNDO' && nonEmpty[2] === 'AMIGO') currentIndex = 3;
    const displayTargets = expectedP3.map((w, i) => (
      <span key={w} className={i === currentIndex ? 'underline decoration-emerald-600 underline-offset-4 font-semibold' : ''}>{w}{i < expectedP3.length-1 ? ', ' : ''}</span>
    ));
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <div className="bg-white border rounded-2xl p-6 shadow-sm">
          <div className="mb-4">
            <div className="text-xs uppercase tracking-wider text-slate-500">Sección 3</div>
            <h3 className="text-xl font-bold">Varias líneas</h3>
            <p className="text-slate-700 text-sm">Objetivo: crea 3 líneas: {displayTargets} usando la tecla Enter.</p>
          </div>
          <VirtualKeyboard activeKey={activeKey} />
          <div className="mt-4 bg-slate-50 border rounded-xl p-4">
            <div className="text-xs text-slate-500 mb-1">Área multilínea</div>
            <div className="text-lg font-mono tracking-wider min-h-[96px] whitespace-pre-wrap">{lines.join('\n')}</div>
          </div>
          <div className="mt-3 text-sm text-slate-600">Progreso: {ok3 ? '✔ Completado' : `Paso ${Math.min(currentIndex+1, 3)} de 3`}</div>
          <div className="mt-5 flex gap-3">
            <Button onClick={() => setPhase('reward')} disabled={!ok3}>Siguiente</Button>
            <Button variant="secondary" onClick={reset}>Reiniciar</Button>
            <Button variant="ghost" onClick={() => { reset(); setPhase('practice2'); }}>Volver</Button>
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
          <p className="text-slate-700 mb-3">Has aprendido a usar Enter para confirmar y crear nuevas líneas. Ahora puedes reclamar tu XP.</p>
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
      </div>
    </div>
  );
}

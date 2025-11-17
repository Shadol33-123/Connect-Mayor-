import { useEffect, useState } from 'react';
import Button from '@/components/ui/Button';
import { completeLesson } from '@/lib/progress';
import { useNavigate } from 'react-router-dom';

const KEY_ROWS = [
  ['Esc','F1','F2','F3','F4','F5','F6','F7','F8','F9','F10','F11','F12'],
  ['`','1','2','3','4','5','6','7','8','9','0','-','=','Backspace'],
  ['Tab','Q','W','E','R','T','Y','U','I','O','P','[',']','\\'],
  ['Caps','A','S','D','F','G','H','J','K','L',';','"','Enter'],
  ['Shift','Z','X','C','V','B','N','M',',','.','/','Shift'],
  ['Ctrl','Alt','Space','Alt','Ctrl'],
];

function VirtualKeyboard({ activeKey, capsOn }: { activeKey: string | null, capsOn: boolean }) {
  return (
    <div className="space-y-1 select-none text-[10px] sm:text-xs">
      {KEY_ROWS.map((row,i) => (
        <div key={i} className="flex gap-1 justify-center">
          {row.map(k => {
            const isCaps = k.toLowerCase() === 'caps';
            const isActive = activeKey && k.toLowerCase() === activeKey.toLowerCase();
            return (
              <div
                key={k}
                className={`px-2 py-2 rounded border text-slate-700 shadow-sm min-w-[30px] text-center ${isCaps? (capsOn? 'bg-emerald-50 border-emerald-300' : 'bg-amber-50 border-amber-300') : 'bg-slate-100'} ${isActive? 'ring-2 ring-emerald-500 scale-105' : ''}`}
              >
                {k}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

export default function CapsLockLesson({ lessonId }: { lessonId: string }) {
  const navigate = useNavigate();
  const [phase, setPhase] = useState<'intro'|'explain'|'practice1'|'practice2'|'practice3'|'reward'|'done'>('intro');
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [capsOn, setCapsOn] = useState(false);
  const [text, setText] = useState('');
  const [ok1, setOk1] = useState(false);
  const [ok2, setOk2] = useState(false);
  const [ok3, setOk3] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const target1 = 'HOLA';
  const target2 = 'ana';
  const target3 = 'MUNDO';

  const reset = () => { setText(''); setActiveKey(null); };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      setActiveKey(e.key);
      if (e.key.toLowerCase() === 'capslock') {
        // Toggle caps state visual; browsers don't expose e.getModifierState here so we toggle manually
        setCapsOn(prev => !prev);
      }
      if (!phase.startsWith('practice')) return;
      if (e.key === 'Backspace') {
        setText(t => t.slice(0, -1));
        e.preventDefault();
        return;
      }
      if (e.key.length === 1 && /[a-zA-Z ]/.test(e.key)) {
        const isSpace = e.key === ' ';
        if (isSpace) { setText(t => t + ' '); return; }
        // Apply caps logic: when capsOn true, letters uppercase unless Shift modifies; keep simple for training
        const letter = capsOn ? e.key.toUpperCase() : e.key.toLowerCase();
        setText(t => t + letter);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, capsOn]);

  useEffect(() => {
    if (phase === 'practice1') setOk1(text === target1);
    if (phase === 'practice2') setOk2(text === target2);
    if (phase === 'practice3') setOk3(text === target3);
  }, [text, phase]);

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
          <h2 className="text-2xl font-extrabold mb-2">Bloqueo de Mayúsculas (Caps Lock)</h2>
          <p className="text-slate-700">Concepto: activar/desactivar <strong>Caps Lock</strong> para escribir todo en mayúsculas o minúsculas.</p>
          <p className="text-slate-700 mt-2">La tecla "Caps Lock" deja las letras en mayúsculas mientras esté activada. Vuelve a presionarla para desactivarla.</p>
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
          <h3 className="text-xl font-bold mb-3">¿Qué hace Caps Lock?</h3>
          <p className="text-slate-700 text-sm mb-4">Al activarse, todas las letras se escriben en mayúsculas. Desactívalo para volver a minúsculas. Observa el color de la tecla "Caps" abajo.</p>
          <div className="mb-4">
            <VirtualKeyboard activeKey={activeKey} capsOn={capsOn} />
            <div className="mt-2 text-xs text-slate-500">Pulsa Caps Lock para ver cómo cambia el indicador (verde = activado).</div>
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
            <h3 className="text-xl font-bold">Todo en mayúsculas</h3>
            <p className="text-slate-700 text-sm">Activa Caps Lock y escribe <span className="underline decoration-emerald-600 underline-offset-4 font-semibold">{target1}</span>.</p>
          </div>
          <VirtualKeyboard activeKey={activeKey} capsOn={capsOn} />
          <div className="mt-4 bg-slate-50 border rounded-xl p-4">
            <div className="text-xs text-slate-500 mb-1">Área de escritura</div>
            <div className="text-lg font-mono tracking-wider min-h-[32px]">{text}</div>
          </div>
          <div className="mt-3 text-sm text-slate-600">Progreso: {ok1 ? '✔ Completado' : `Escribe ${target1}`}</div>
          <div className="mt-5 flex gap-3">
            <Button onClick={() => { reset(); setPhase('practice2'); }} disabled={!ok1}>Siguiente</Button>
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
            <h3 className="text-xl font-bold">Minúsculas</h3>
            <p className="text-slate-700 text-sm">Desactiva Caps Lock y escribe <span className="underline decoration-emerald-600 underline-offset-4 font-semibold">{target2}</span>.</p>
          </div>
          <VirtualKeyboard activeKey={activeKey} capsOn={capsOn} />
          <div className="mt-4 bg-slate-50 border rounded-xl p-4">
            <div className="text-xs text-slate-500 mb-1">Área de escritura</div>
            <div className="text-lg font-mono tracking-wider min-h-[32px]">{text}</div>
          </div>
          <div className="mt-3 text-sm text-slate-600">Progreso: {ok2 ? '✔ Completado' : `Escribe ${target2}`}</div>
          <div className="mt-5 flex gap-3">
            <Button onClick={() => { reset(); setPhase('practice3'); }} disabled={!ok2}>Siguiente</Button>
            <Button variant="secondary" onClick={reset}>Reiniciar</Button>
            <Button variant="ghost" onClick={() => setPhase('practice1')}>Volver</Button>
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'practice3') {
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <div className="bg-white border rounded-2xl p-6 shadow-sm">
          <div className="mb-4">
            <div className="text-xs uppercase tracking-wider text-slate-500">Sección 3</div>
            <h3 className="text-xl font-bold">Otra palabra en mayúsculas</h3>
            <p className="text-slate-700 text-sm">Activa Caps Lock y escribe <span className="underline decoration-emerald-600 underline-offset-4 font-semibold">{target3}</span>.</p>
          </div>
          <VirtualKeyboard activeKey={activeKey} capsOn={capsOn} />
          <div className="mt-4 bg-slate-50 border rounded-xl p-4">
            <div className="text-xs text-slate-500 mb-1">Área de escritura</div>
            <div className="text-lg font-mono tracking-wider min-h-[32px]">{text}</div>
          </div>
          <div className="mt-3 text-sm text-slate-600">Progreso: {ok3 ? '✔ Completado' : `Escribe ${target3}`}</div>
          <div className="mt-5 flex gap-3">
            <Button onClick={() => setPhase('reward')} disabled={!ok3}>Siguiente</Button>
            <Button variant="secondary" onClick={reset}>Reiniciar</Button>
            <Button variant="ghost" onClick={() => setPhase('practice2')}>Volver</Button>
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
          <p className="text-slate-700 mb-3">Controlaste Caps Lock para escribir mayúsculas y minúsculas. Ahora puedes reclamar tu XP.</p>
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

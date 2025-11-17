import { useEffect, useState } from 'react';
import Button from '@/components/ui/Button';
import { completeLesson } from '@/lib/progress';
import { useNavigate } from 'react-router-dom';

// Virtual keyboard layout (simplified) for highlighting Backspace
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
            const isBackspace = k.toLowerCase() === 'backspace';
            const isActive = activeKey && k.toLowerCase() === activeKey.toLowerCase();
            return (
              <div
                key={k}
                className={`px-2 py-2 rounded bg-slate-100 border text-slate-700 shadow-sm min-w-[30px] text-center ${isBackspace? 'bg-amber-50 border-amber-300' : ''} ${isActive? 'ring-2 ring-emerald-500 scale-105' : ''}`}
              >
                {isBackspace? '← Backspace' : k}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

export default function BackspaceEraser({ lessonId }: { lessonId: string }) {
  const navigate = useNavigate();
  const [phase, setPhase] = useState<'intro'|'explain'|'practice1'|'practice2'|'practice3'|'practice4'|'practice5'|'practice6'|'reward'|'done'>('intro');
  const [claiming, setClaiming] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [activeKey, setActiveKey] = useState<string | null>(null);

  // Practice states
  const [text, setText] = useState('');
  const [targetWord1] = useState('SOL');
  const [targetWord2] = useState('CASA');
  const [targetPhrase] = useState('FAMILIA');
  const [errorsMade, setErrorsMade] = useState(0);
  const [stage1Done, setStage1Done] = useState(false);
  const [stage2Done, setStage2Done] = useState(false);
  const [stage3Done, setStage3Done] = useState(false);
  const [deleteStage1Done, setDeleteStage1Done] = useState(false);
  const [deleteStage2Done, setDeleteStage2Done] = useState(false);
  const [deleteStage3Done, setDeleteStage3Done] = useState(false);
  const [prefillWord, setPrefillWord] = useState('');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      setActiveKey(e.key);
      if (!phase.startsWith('practice')) return;
      if (e.key === 'Backspace') {
        setText(t => t.slice(0, -1));
        e.preventDefault();
        return;
      }
      if (e.key.length === 1 && /[a-zA-Z]/.test(e.key)) {
        setText(t => t + e.key.toUpperCase());
      } else if (e.key === 'Enter') {
        // ignore
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase]);

  useEffect(() => {
    if (phase === 'practice1') {
      // Need to type SOL exactly (allow mistakes corrected with backspace)
      if (text === targetWord1) setStage1Done(true);
      else setStage1Done(false);
    }
    if (phase === 'practice2') {
      if (text === targetWord2) setStage2Done(true);
      else setStage2Done(false);
    }
    if (phase === 'practice3') {
      if (text === targetPhrase) setStage3Done(true); else setStage3Done(false);
    }
    if (phase === 'practice4') {
      // Completed when fully erased
      if (text.length === 0) setDeleteStage1Done(true); else setDeleteStage1Done(false);
    }
    if (phase === 'practice5') {
      if (text.length === 0) setDeleteStage2Done(true); else setDeleteStage2Done(false);
    }
    if (phase === 'practice6') {
      if (text.length === 0) setDeleteStage3Done(true); else setDeleteStage3Done(false);
    }
  }, [text, phase, targetWord1, targetWord2, targetPhrase]);

  const resetTyping = () => {
    setText('');
    setErrorsMade(0);
    setActiveKey(null);
  };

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
          <h2 className="text-2xl font-extrabold mb-2">La Goma de Borrar (Tecla "Borrar")</h2>
          <p className="text-slate-700">Concepto: la tecla <strong>Borrar / Backspace</strong>.</p>
          <p className="text-slate-700 mt-2">Teoría: ¿Te equivocaste? ¡No hay problema! La tecla "Borrar" (arriba a la derecha, con una flecha ←) es tu goma de borrar mágica. Borra lo que está antes.</p>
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
          <h3 className="text-xl font-bold mb-3">¿Cómo funciona "Borrar"?</h3>
          <p className="text-slate-700 text-sm mb-4">Cuando presionas la tecla <strong>Backspace</strong>, eliminas el último carácter que escribiste. Si mantienes la tecla presionada, seguirá borrando hacia atrás. Úsala para corregir errores de forma rápida.</p>
          <div className="mb-4">
            <VirtualKeyboard activeKey={activeKey} />
            <div className="mt-2 text-xs text-slate-500">Pulsa algunas teclas y observa la iluminación. La tecla Backspace está resaltada.</div>
          </div>
          <div className="flex gap-3">
            <Button onClick={() => { resetTyping(); setPhase('practice1'); }}>Practicar</Button>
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
            <h3 className="text-xl font-bold">Escribe la palabra y corrige</h3>
            <p className="text-slate-700 text-sm">Objetivo: escribe <strong>{targetWord1}</strong>. Si te equivocas, usa Backspace para borrar.</p>
          </div>
          <VirtualKeyboard activeKey={activeKey} />
          <div className="mt-4 bg-slate-50 border rounded-xl p-4">
            <div className="text-xs text-slate-500 mb-1">Área de escritura</div>
            <div className="text-lg font-mono tracking-wider min-h-[32px]">{text}</div>
          </div>
          <div className="mt-3 text-sm text-slate-600">Progreso: {stage1Done ? '✔ Completado' : `Escribe ${targetWord1}`}</div>
          <div className="mt-5 flex gap-3">
            <Button onClick={() => { resetTyping(); setPhase('practice2'); }} disabled={!stage1Done}>Siguiente</Button>
            <Button variant="secondary" onClick={resetTyping}>Reiniciar</Button>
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
            <h3 className="text-xl font-bold">Palabra un poco más larga</h3>
            <p className="text-slate-700 text-sm">Objetivo: escribe <strong>{targetWord2}</strong>. Practica borrar errores si ocurren.</p>
          </div>
          <VirtualKeyboard activeKey={activeKey} />
          <div className="mt-4 bg-slate-50 border rounded-xl p-4">
            <div className="text-xs text-slate-500 mb-1">Área de escritura</div>
            <div className="text-lg font-mono tracking-wider min-h-[32px]">{text}</div>
          </div>
          <div className="mt-3 text-sm text-slate-600">Progreso: {stage2Done ? '✔ Completado' : `Escribe ${targetWord2}`}</div>
          <div className="mt-5 flex gap-3">
            <Button onClick={() => { resetTyping(); setPhase('practice3'); }} disabled={!stage2Done}>Siguiente</Button>
            <Button variant="secondary" onClick={resetTyping}>Reiniciar</Button>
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
            <h3 className="text-xl font-bold">Frase final</h3>
            <p className="text-slate-700 text-sm">Objetivo: escribe <strong>{targetPhrase}</strong> correctamente usando Backspace si hay errores.</p>
          </div>
          <VirtualKeyboard activeKey={activeKey} />
          <div className="mt-4 bg-slate-50 border rounded-xl p-4">
            <div className="text-xs text-slate-500 mb-1">Área de escritura</div>
            <div className="text-lg font-mono tracking-wider min-h-[32px]">{text}</div>
          </div>
          <div className="mt-3 text-sm text-slate-600">Progreso: {stage3Done ? '✔ Completado' : `Escribe ${targetPhrase}`}</div>
          <div className="mt-5 flex gap-3">
            <Button onClick={() => { if(stage3Done){ setPrefillWord('SOL'); setText('SOL'); setPhase('practice4'); } }} disabled={!stage3Done}>Siguiente</Button>
            <Button variant="secondary" onClick={resetTyping}>Reiniciar</Button>
            <Button variant="ghost" onClick={() => setPhase('practice2')}>Volver</Button>
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'practice4') {
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <div className="bg-white border rounded-2xl p-6 shadow-sm">
          <div className="mb-4">
            <div className="text-xs uppercase tracking-wider text-slate-500">Sección 4 (Borrar)</div>
            <h3 className="text-xl font-bold">Borrar palabra corta</h3>
            <p className="text-slate-700 text-sm">Objetivo: Usa solo <strong>Backspace</strong> para borrar completamente la palabra mostrada.</p>
          </div>
          <VirtualKeyboard activeKey={activeKey} />
          <div className="mt-4 bg-amber-50 border border-amber-200 rounded-xl p-4">
            <div className="text-xs text-slate-500 mb-1">Palabra a borrar</div>
            <div className="text-lg font-mono tracking-wider min-h-[32px]">{text}</div>
          </div>
          <div className="mt-3 text-sm text-slate-600">Progreso: {deleteStage1Done ? '✔ Completado' : 'Borra toda la palabra'}</div>
          <div className="mt-5 flex gap-3">
            <Button onClick={() => { if(deleteStage1Done){ setPrefillWord('CASA'); setText('CASA'); setPhase('practice5'); } }} disabled={!deleteStage1Done}>Siguiente</Button>
            <Button variant="secondary" onClick={() => { setText(prefillWord); }}>Reponer</Button>
            <Button variant="ghost" onClick={() => { setText(''); setPhase('practice3'); }}>Volver</Button>
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'practice5') {
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <div className="bg-white border rounded-2xl p-6 shadow-sm">
          <div className="mb-4">
            <div className="text-xs uppercase tracking-wider text-slate-500">Sección 5 (Borrar)</div>
            <h3 className="text-xl font-bold">Borrar palabra mediana</h3>
            <p className="text-slate-700 text-sm">Objetivo: Borra completamente la palabra usando Backspace.</p>
          </div>
          <VirtualKeyboard activeKey={activeKey} />
          <div className="mt-4 bg-amber-50 border border-amber-200 rounded-xl p-4">
            <div className="text-xs text-slate-500 mb-1">Palabra a borrar</div>
            <div className="text-lg font-mono tracking-wider min-h-[32px]">{text}</div>
          </div>
          <div className="mt-3 text-sm text-slate-600">Progreso: {deleteStage2Done ? '✔ Completado' : 'Borra toda la palabra'}</div>
          <div className="mt-5 flex gap-3">
            <Button onClick={() => { if(deleteStage2Done){ setPrefillWord('FAMILIA'); setText('FAMILIA'); setPhase('practice6'); } }} disabled={!deleteStage2Done}>Siguiente</Button>
            <Button variant="secondary" onClick={() => { setText(prefillWord); }}>Reponer</Button>
            <Button variant="ghost" onClick={() => { setText('CASA'); setPhase('practice4'); }}>Volver</Button>
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'practice6') {
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <div className="bg-white border rounded-2xl p-6 shadow-sm">
          <div className="mb-4">
            <div className="text-xs uppercase tracking-wider text-slate-500">Sección 6 (Borrar)</div>
            <h3 className="text-xl font-bold">Borrar palabra larga</h3>
            <p className="text-slate-700 text-sm">Objetivo: Borra la palabra completa solo con Backspace para terminar.</p>
          </div>
          <VirtualKeyboard activeKey={activeKey} />
          <div className="mt-4 bg-amber-50 border border-amber-200 rounded-xl p-4">
            <div className="text-xs text-slate-500 mb-1">Palabra a borrar</div>
            <div className="text-lg font-mono tracking-wider min-h-[32px]">{text}</div>
          </div>
          <div className="mt-3 text-sm text-slate-600">Progreso: {deleteStage3Done ? '✔ Completado' : 'Borra toda la palabra'}</div>
          <div className="mt-5 flex gap-3">
            <Button onClick={() => { if(deleteStage3Done){ setPhase('reward'); } }} disabled={!deleteStage3Done}>Siguiente</Button>
            <Button variant="secondary" onClick={() => { setText(prefillWord); }}>Reponer</Button>
            <Button variant="ghost" onClick={() => { setText('FAMILIA'); setPhase('practice5'); }}>Volver</Button>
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
          <p className="text-slate-700 mb-3">Has practicado la tecla Backspace y corregido texto. Ahora puedes reclamar tu XP.</p>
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

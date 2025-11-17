import { useEffect, useMemo, useState } from 'react';
import Button from '@/components/ui/Button';
import { completeLesson } from '@/lib/progress';
import { useNavigate } from 'react-router-dom';

type Phase =
  | 'intro'
  | 'shortcutsExplain'
  | 'shortcutsPractice'
  | 'shortcutsPractice2'
  | 'charsExplain'
  | 'charsPractice'
  | 'reward'
  | 'done';

function Key({ label, accent = false }: { label: string; accent?: boolean }) {
  return (
    <div className={`px-3 py-2 rounded-lg border shadow-sm bg-white text-slate-800 text-sm font-medium inline-flex items-center gap-1 ${accent ? 'border-emerald-300 bg-emerald-50' : ''}`}>
      {label}
    </div>
  );
}

function Combo({ keys }: { keys: string[] }) {
  return (
    <div className="flex items-center gap-2 flex-wrap">
      {keys.map((k, i) => (
        <>
          <Key key={k + i} label={k} />
          {i < keys.length - 1 && <span className="text-slate-500 text-sm">+</span>}
        </>
      ))}
    </div>
  );
}

export default function SpecialCharsShortcuts({ lessonId }: { lessonId: string }) {
  const navigate = useNavigate();
  const [phase, setPhase] = useState<Phase>('intro');
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [os, setOs] = useState<'mac'|'windows'>(() => (/Mac/i.test(navigator.platform) ? 'mac' : 'windows'));

  // Shortcuts practice state
  const [srcText, setSrcText] = useState('TEXTO EJEMPLO');
  const [clipboard, setClipboard] = useState<string>('');
  const [destText, setDestText] = useState('');
  const [shortcutStep, setShortcutStep] = useState(1); // 1 copy, 2 cut, 3 paste, 4 undo
  const [undoStack, setUndoStack] = useState<string[]>([]);

  // Characters practice state (Latin American keyboard typical chars)
  const importantChars = useMemo(() => ['(', ')', '.', ',', ';', ':', '-', '_', '?', '¿', '[', ']', '/', '#', '!'], []);
  // Helper: returns key combo (array of key labels) for given char on LATAM keyboard (approximate)
  const getCharCombo = (ch: string, currentOs: 'mac' | 'windows'): string[] | null => {
    // Base combos (non exhaustive) focusing on shifted chars; OS differences minimal here
    const shift = 'Shift';
    const combos: Record<string, string[]> = {
      '(': [shift, '8'],
      ')': [shift, '9'],
      ';': [';'], // direct key
      ':': [shift, ';'],
      '.': ['.'],
      ',': [','],
      '-': ['-'],
      '_': [shift, '-'],
      '?': [shift, '¿'], // On some layouts Shift + ¿ gives ?
      '¿': ['¿'],
      '[': [shift, '['], // Some LATAM layouts use AltGr; simplified
      ']': [shift, ']'],
      '/': ['/'],
      '#': [shift, '3'],
      '!': [shift, '1'],
    };
    return combos[ch] || null;
  };
  const [typedChars, setTypedChars] = useState<string>('');
  // Extended shortcuts practice (Select All, Save)
  const [shortcutStep2, setShortcutStep2] = useState(1); // 1 select-all, 2 save, 3 done
  const [selectedAll, setSelectedAll] = useState(false);
  const [savedDoc, setSavedDoc] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      setActiveKey(e.key);
      // First shortcuts practice
      if (phase === 'shortcutsPractice') {
        const pushUndo = (val: string) => setUndoStack(prev => [...prev, val]);
        const modifierPressed = os === 'mac' ? e.metaKey : e.ctrlKey;
        if (modifierPressed) {
          const key = e.key.toLowerCase();
          if (shortcutStep === 1 && key === 'c') {
            setClipboard(srcText);
            e.preventDefault();
            setShortcutStep(2);
            return;
          }
          if (shortcutStep === 2 && key === 'x') {
            setClipboard(srcText);
            setSrcText('');
            e.preventDefault();
            setShortcutStep(3);
            return;
          }
          if (shortcutStep === 3 && key === 'v') {
            pushUndo(destText);
            setDestText(prev => prev + clipboard);
            e.preventDefault();
            setShortcutStep(4);
            return;
          }
          if (shortcutStep === 4 && key === 'z') {
            e.preventDefault();
            setDestText(prev => (undoStack.length ? undoStack[undoStack.length - 1] : prev));
            setUndoStack(prev => prev.slice(0, -1));
            setShortcutStep(5);
            return;
          }
        }
      }
      // Second shortcuts practice (Select all / Save)
      if (phase === 'shortcutsPractice2') {
        const modifierPressed = os === 'mac' ? e.metaKey : e.ctrlKey;
        if (modifierPressed) {
          const key = e.key.toLowerCase();
          if (shortcutStep2 === 1 && key === 'a') {
            e.preventDefault();
            setSelectedAll(true);
            setShortcutStep2(2);
            return;
          }
          if (shortcutStep2 === 2 && (key === 's' || key.length === 1)) {
            e.preventDefault();
            setSavedDoc(true);
            setShortcutStep2(3);
            return;
          }
        }
      }
      // Characters practice – record each unique char
      if (phase === 'charsPractice') {
        if (importantChars.includes(e.key)) {
          setTypedChars(prev => (prev.includes(e.key) ? prev : prev + e.key));
          e.preventDefault();
          return;
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, os, shortcutStep, shortcutStep2, srcText, destText, clipboard, importantChars, undoStack]);

  const resetShortcuts = () => {
    setSrcText('TEXTO EJEMPLO');
    setClipboard('');
    setDestText('');
    setUndoStack([]);
    setShortcutStep(1);
  };

  const allCharsDone = importantChars.every(ch => typedChars.includes(ch));

  const claim = async () => {
    await completeLesson(lessonId);
    setPhase('done');
  };

  if (phase === 'intro') {
    return (
      <div className="p-6 max-w-3xl mx-auto">
        <div className="bg-white border rounded-2xl p-6 shadow-sm">
          <div className="text-xs uppercase tracking-wider text-slate-500">Lección</div>
          <h2 className="text-2xl font-extrabold mb-2">Caracteres especiales y atajos</h2>
          <p className="text-slate-700">Cierre de unidad: aprenderemos atajos básicos del teclado y cómo escribir los caracteres especiales más usados en teclado latinoamericano.</p>
          <div className="mt-5 flex gap-3">
            <Button onClick={() => setPhase('shortcutsExplain')}>Comenzar</Button>
            <Button variant="ghost" onClick={() => navigate('/lessons')}>Volver</Button>
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'shortcutsExplain') {
    const modKey = os === 'mac' ? '⌘' : 'Ctrl';
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <div className="bg-white border rounded-2xl p-6 shadow-sm">
          <div className="text-xs uppercase tracking-wider text-slate-500">Atajos básicos</div>
          <h3 className="text-xl font-bold mb-3">Copiar, pegar, cortar y deshacer</h3>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <span className="text-sm text-slate-600">Elige tu sistema:</span>
            <div className="inline-flex rounded-lg border overflow-hidden">
              <button className={`px-3 py-1 text-sm ${os==='mac'?'bg-emerald-50 text-emerald-700':'bg-white'}`} onClick={()=>setOs('mac')}>Mac</button>
              <button className={`px-3 py-1 text-sm border-l ${os==='windows'?'bg-emerald-50 text-emerald-700':'bg-white'}`} onClick={()=>setOs('windows')}>Windows</button>
            </div>
          </div>
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3 p-3 rounded-lg bg-slate-50 border">
              <div>
                <div className="font-semibold">Copiar</div>
                <div className="text-sm text-slate-600">Duplica el texto sin quitarlo de su lugar.</div>
              </div>
              <Combo keys={[modKey, 'C']} />
            </div>
            <div className="flex items-center justify-between gap-3 p-3 rounded-lg bg-slate-50 border">
              <div>
                <div className="font-semibold">Cortar</div>
                <div className="text-sm text-slate-600">Quita el texto del lugar y lo deja listo para pegar.</div>
              </div>
              <Combo keys={[modKey, 'X']} />
            </div>
            <div className="flex items-center justify-between gap-3 p-3 rounded-lg bg-slate-50 border">
              <div>
                <div className="font-semibold">Pegar</div>
                <div className="text-sm text-slate-600">Inserta el texto que copiaste o cortaste.</div>
              </div>
              <Combo keys={[modKey, 'V']} />
            </div>
            <div className="flex items-center justify-between gap-3 p-3 rounded-lg bg-slate-50 border">
              <div>
                <div className="font-semibold">Deshacer</div>
                <div className="text-sm text-slate-600">Vuelve un paso atrás si te equivocaste.</div>
              </div>
              <Combo keys={[modKey, 'Z']} />
            </div>
            <div className="flex items-center justify-between gap-3 p-3 rounded-lg bg-slate-50 border">
              <div>
                <div className="font-semibold">Seleccionar todo</div>
                <div className="text-sm text-slate-600">Selecciona todo el texto o contenido de un área.</div>
              </div>
              <Combo keys={[modKey, 'A']} />
            </div>
            <div className="flex items-center justify-between gap-3 p-3 rounded-lg bg-slate-50 border">
              <div>
                <div className="font-semibold">Guardar</div>
                <div className="text-sm text-slate-600">Guarda tu documento o cambios.</div>
              </div>
              <Combo keys={[modKey, 'S']} />
            </div>
          </div>
          <div className="mt-5 flex gap-3">
            <Button onClick={() => { resetShortcuts(); setPhase('shortcutsPractice'); }}>Practicar atajos (1)</Button>
            <Button variant="ghost" onClick={() => navigate('/lessons')}>Volver</Button>
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'shortcutsPractice') {
  const modKey = os === 'mac' ? '⌘' : 'Ctrl';
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <div className="bg-white border rounded-2xl p-6 shadow-sm">
          <div className="text-xs uppercase tracking-wider text-slate-500">Práctica de atajos</div>
          <h3 className="text-xl font-bold mb-3">Paso {Math.min(shortcutStep,4)} de 4</h3>
          <div className="grid md:grid-cols-2 gap-4">
            <div className="bg-slate-50 border rounded-xl p-4">
              <div className="text-xs text-slate-500 mb-1">Origen</div>
              <div className="font-mono">{srcText || <span className="text-slate-400">(vacío)</span>}</div>
            </div>
            <div className="bg-slate-50 border rounded-xl p-4">
              <div className="text-xs text-slate-500 mb-1">Destino</div>
              <div className="font-mono min-h-[24px]">{destText}</div>
            </div>
          </div>
          <div className="mt-4 text-sm text-slate-700">
            {shortcutStep === 1 && <div>Presiona <strong>{modKey} + C</strong> para copiar el texto origen.</div>}
            {shortcutStep === 2 && <div>Presiona <strong>{modKey} + X</strong> para cortar el texto origen.</div>}
            {shortcutStep === 3 && <div>Presiona <strong>{modKey} + V</strong> para pegar en destino.</div>}
            {shortcutStep === 4 && <div>Presiona <strong>{modKey} + Z</strong> para deshacer el pegado.</div>}
            {shortcutStep > 4 && <div className="text-emerald-700 font-medium">¡Atajos listos! Continúa a caracteres especiales.</div>}
          </div>
          <div className="mt-5 flex gap-3">
            <Button onClick={() => { setShortcutStep2(1); setSelectedAll(false); setSavedDoc(false); setPhase('shortcutsPractice2'); }} disabled={shortcutStep <= 4}>Siguiente</Button>
            <Button variant="secondary" onClick={resetShortcuts}>Reiniciar</Button>
            <Button variant="ghost" onClick={() => setPhase('shortcutsExplain')}>Volver</Button>
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'shortcutsPractice2') {
    const modKey = os === 'mac' ? '⌘' : 'Ctrl';
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <div className="bg-white border rounded-2xl p-6 shadow-sm">
          <div className="text-xs uppercase tracking-wider text-slate-500">Práctica de atajos (2)</div>
          <h3 className="text-xl font-bold mb-3">Paso {Math.min(shortcutStep2,2)} de 2</h3>
          <div className="grid md:grid-cols-2 gap-4">
            <div className="bg-slate-50 border rounded-xl p-4">
              <div className="text-xs text-slate-500 mb-1">Estado</div>
              <div className="text-sm text-slate-700">Seleccionado todo: {selectedAll ? 'Sí' : 'No'}</div>
              <div className="text-sm text-slate-700">Guardado: {savedDoc ? 'Sí' : 'No'}</div>
            </div>
            <div className="bg-slate-50 border rounded-xl p-4">
              <div className="text-xs text-slate-500 mb-1">Instrucciones</div>
              <div className="text-sm text-slate-700">
                {shortcutStep2 === 1 && <>Presiona <strong>{modKey} + A</strong> para seleccionar todo.</>}
                {shortcutStep2 === 2 && <>
                  Presiona <strong>{modKey} + S</strong> para guardar.
                  <div className="text-xs text-slate-500 mt-1">Si no funciona en tu navegador, cualquier combinación con {modKey} también sirve para continuar.</div>
                </>}
                {shortcutStep2 > 2 && <span className="text-emerald-700 font-medium">¡Atajos extra listos! Vamos a caracteres especiales.</span>}
              </div>
            </div>
          </div>
          <div className="mt-5 flex gap-3">
            <Button onClick={() => setPhase('charsExplain')} disabled={!selectedAll}>Siguiente</Button>
            <Button variant="secondary" onClick={() => { setShortcutStep2(1); setSelectedAll(false); setSavedDoc(false); }}>Reiniciar</Button>
            <Button variant="ghost" onClick={() => setPhase('shortcutsExplain')}>Volver</Button>
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'charsExplain') {
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <div className="bg-white border rounded-2xl p-6 shadow-sm">
          <div className="text-xs uppercase tracking-wider text-slate-500">Caracteres especiales</div>
          <h3 className="text-xl font-bold mb-3">Teclado Latinoamericano: los más usados</h3>
          <p className="text-slate-700 text-sm">Vamos a practicar: {importantChars.join(' ')}</p>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mt-4">
            {importantChars.map(ch => {
              const combo = getCharCombo(ch, os);
              return (
                <div key={ch} className="flex items-center justify-between p-3 bg-slate-50 border rounded-lg">
                  <span className="font-mono text-lg">{ch}</span>
                  {combo ? (
                    <div className="flex items-center gap-1">
                      {combo.map((part, i) => (
                        <span key={part + i} className="inline-flex items-center gap-1">
                          <span className="px-1.5 py-0.5 rounded bg-white border text-[10px] uppercase tracking-wide font-semibold">{part}</span>
                          {i < combo.length - 1 && <span className="text-[10px] text-slate-500">+</span>}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <Key label="Directa" accent />
                  )}
                </div>
              );
            })}
          </div>
          <div className="mt-5 flex gap-3">
            <Button onClick={() => { setTypedChars(''); setPhase('charsPractice'); }}>Practicar caracteres</Button>
            <Button variant="ghost" onClick={() => navigate('/lessons')}>Volver</Button>
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'charsPractice') {
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <div className="bg-white border rounded-2xl p-6 shadow-sm">
          <div className="text-xs uppercase tracking-wider text-slate-500">Práctica de caracteres</div>
          <h3 className="text-xl font-bold mb-3">Escribe los caracteres mostrados</h3>
          <div className="bg-slate-50 border rounded-xl p-4">
            <div className="text-xs text-slate-500 mb-1">Objetivo</div>
            <div className="font-mono text-lg break-words">{importantChars.join(' ')}</div>
          </div>
          <div className="mt-3 bg-slate-50 border rounded-xl p-4">
            <div className="text-xs text-slate-500 mb-1">Tu entrada</div>
            <div className="font-mono text-lg min-h-[28px] break-words">{typedChars}</div>
          </div>
          <div className="mt-3 text-sm">Progreso: {allCharsDone ? '✔ Completo' : `${typedChars.length} / ${importantChars.length} distintos`}</div>
          <div className="mt-5 flex gap-3">
            <Button onClick={() => setPhase('reward')} disabled={!allCharsDone}>Siguiente</Button>
            <Button variant="secondary" onClick={() => setTypedChars('')}>Reiniciar</Button>
            <Button variant="ghost" onClick={() => setPhase('charsExplain')}>Volver</Button>
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'reward') {
    return (
      <div className="p-6 max-w-3xl mx-auto text-center">
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-6">
          <h3 className="text-2xl font-bold text-emerald-800 mb-2">¡Unidad completada!</h3>
          <p className="text-slate-700 mb-3">Dominaste atajos y caracteres especiales. Reclama tu XP para cerrar esta unidad.</p>
          <div className="flex items-center justify-center gap-3">
            <Button onClick={claim}>Reclamar XP</Button>
            <Button variant="ghost" onClick={() => navigate('/lessons')}>Volver a lecciones</Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-3xl mx-auto text-center">
      <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-6">
        <h3 className="text-2xl font-bold text-emerald-800 mb-2">¡Completado!</h3>
        <p className="text-slate-700">XP registrada. ¡Excelente trabajo!</p>
        <div className="mt-4 flex items-center justify-center gap-3">
          <Button onClick={()=>navigate('/lessons')}>Volver a lecciones</Button>
        </div>
      </div>
    </div>
  );
}

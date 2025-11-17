import { useMemo, useRef, useState } from 'react';
import Button from '@/components/ui/Button';
import { useNavigate } from 'react-router-dom';
import { completeLesson } from '@/lib/progress';

// Drag & Drop lesson with progressive sections for accessibility and clarity
export default function DragDropMagic({ lessonId }: { lessonId: string }) {
  const navigate = useNavigate();
  const [phase, setPhase] = useState<'intro'|'explain'|'practice1'|'practice2'|'practice3'|'reward'|'done'>('intro');
  const [claiming, setClaiming] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const items = useMemo(() => ([
    { id: 'item-1', label: 'Documento' },
    { id: 'item-2', label: 'Foto' },
    { id: 'item-3', label: 'Carpeta' },
  ]), []);

  // Items colocados correctamente en la etapa actual
  const [dropped, setDropped] = useState<string[]>([]);
  const [draggingId, setDraggingId] = useState<string | null>(null);

  // Dropzones por etapa
  const dropRef = useRef<HTMLDivElement | null>(null);        // grande (S1)
  const dropRefSmall = useRef<HTMLDivElement | null>(null);    // pequeña (S2)
  const dropLeftRef = useRef<HTMLDivElement | null>(null);     // izquierda (S3)
  const dropRightRef = useRef<HTMLDivElement | null>(null);    // derecha (S3)

  const onDragStart = (id: string) => (e: React.DragEvent) => {
    setDraggingId(id);
    e.dataTransfer.setData('text/plain', id);
    e.dataTransfer.effectAllowed = 'move';
  };

  const onDragOverDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDropInto = (target: 'big'|'small'|'left'|'right', id: string) => {
    const item = items.find(i => i.id === id);
    if (!item) return;

    // Lógica de clasificación solo en sección 3
    if (phase === 'practice3') {
      const goesLeft = item.label === 'Carpeta' || item.label === 'Documento';
      const ok = (target === 'left' && goesLeft) || (target === 'right' && !goesLeft);
      if (!ok) return; // incorrecto, ignoramos
    }

    setDropped(prev => (prev.includes(id) ? prev : [...prev, id]));
  };

  const onDropBig = (e: React.DragEvent) => {
    e.preventDefault();
    const id = e.dataTransfer.getData('text/plain');
    if (!id) return;
    handleDropInto('big', id);
    setDraggingId(null);
  };

  const onDropSmall = (e: React.DragEvent) => {
    e.preventDefault();
    const id = e.dataTransfer.getData('text/plain');
    if (!id) return;
    handleDropInto('small', id);
    setDraggingId(null);
  };

  const onDropLeft = (e: React.DragEvent) => {
    e.preventDefault();
    const id = e.dataTransfer.getData('text/plain');
    if (!id) return;
    handleDropInto('left', id);
    setDraggingId(null);
  };

  const onDropRight = (e: React.DragEvent) => {
    e.preventDefault();
    const id = e.dataTransfer.getData('text/plain');
    if (!id) return;
    handleDropInto('right', id);
    setDraggingId(null);
  };

  // Soporte click-sostenido sin drag nativo
  const startManualDrag = (id: string, getPoint: (ev: MouseEvent | Touch) => { x: number; y: number }) => {
    const el = document.getElementById(id);
    if (!el) return;
    setDraggingId(id);

    const move = (ev: MouseEvent | Touch) => {
      el.style.position = 'fixed';
      el.style.zIndex = '50';
      el.style.pointerEvents = 'none';
      const p = getPoint(ev);
      el.style.left = `${p.x - el.offsetWidth / 2}px`;
      el.style.top = `${p.y - el.offsetHeight / 2}px`;
    };

    const up = (ev: MouseEvent | Touch) => {
      document.removeEventListener('mousemove', onMouseMove as any);
      document.removeEventListener('mouseup', onMouseUp as any);
      document.removeEventListener('touchmove', onTouchMove as any);
      document.removeEventListener('touchend', onTouchEnd as any);
      el.style.position = '';
      el.style.left = '';
      el.style.top = '';
      el.style.pointerEvents = '';
      el.style.zIndex = '';

      // hit test contra zonas activas
      const pt = getPoint(ev);
      const pX = pt.x, pY = pt.y;
      const inside = (ref: React.RefObject<HTMLDivElement>) => {
        const r = ref.current?.getBoundingClientRect();
        return !!r && pX >= r.left && pX <= r.right && pY >= r.top && pY <= r.bottom;
      };

      if (phase === 'practice3') {
        const left = inside(dropLeftRef);
        const right = inside(dropRightRef);
        if (left || right) {
          const item = items.find(i => i.id === id);
          if (item) {
            const goesLeft = item.label === 'Carpeta' || item.label === 'Documento';
            const ok = (left && goesLeft) || (right && !goesLeft);
            if (ok) setDropped(prev => (prev.includes(id) ? prev : [...prev, id]));
          }
        }
      } else if (phase === 'practice2') {
        if (inside(dropRefSmall)) setDropped(prev => (prev.includes(id) ? prev : [...prev, id]));
      } else {
        if (inside(dropRef)) setDropped(prev => (prev.includes(id) ? prev : [...prev, id]));
      }

      setDraggingId(null);
    };

    const onMouseMove = (e: MouseEvent) => move(e);
    const onMouseUp = (e: MouseEvent) => up(e);
    const onTouchMove = (e: TouchEvent) => { if (e.touches[0]) move(e.touches[0]); };
    const onTouchEnd = (e: TouchEvent) => { const t = e.changedTouches[0]; if (t) up(t); };

    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
    document.addEventListener('touchmove', onTouchMove, { passive: false });
    document.addEventListener('touchend', onTouchEnd);
  };

  const onMouseDown = (id: string) => (e: React.MouseEvent) => {
    startManualDrag(id, (ev) => ({ x: (ev as MouseEvent).clientX, y: (ev as MouseEvent).clientY }));
  };

  const onTouchStart = (id: string) => (e: React.TouchEvent) => {
    e.preventDefault();
    const t = e.touches[0];
    if (!t) return;
    startManualDrag(id, (ev) => {
      const touch = ev as Touch;
      return { x: touch.clientX, y: touch.clientY };
    });
  };

  const claim = async () => {
    setClaiming(true);
    try {
      await completeLesson(lessonId);
      setFeedback('¡XP registrada!');
      setPhase('done');
    } catch (e: any) {
      setFeedback(e?.message || 'Error al registrar XP');
    } finally {
      setClaiming(false);
    }
  };

  const resetPractice = () => {
    setDropped([]);
    setDraggingId(null);
  };

  // Intro
  if (phase === 'intro') {
    return (
      <div className="p-6 max-w-3xl mx-auto">
        <div className="bg-white border rounded-2xl p-6 shadow-sm">
          <div className="text-xs uppercase tracking-wider text-slate-500">Lección</div>
          <h2 className="text-2xl font-extrabold mb-2">Arrastrar y Soltar</h2>
          <p className="text-slate-700">Concepto: <strong>clic sostenido</strong> para mover objetos.</p>
          <p className="text-slate-700 mt-2">Teoría: Puedes "tomar" cosas en la pantalla. Mantén presionado el botón izquierdo sobre un objeto, muévelo a otro lugar, y luego "suelta" el botón.</p>
          <div className="mt-5 flex gap-3">
            <Button onClick={() => setPhase('explain')}>Continuar</Button>
            <Button variant="ghost" onClick={() => navigate('/lessons')}>Volver</Button>
          </div>
        </div>
      </div>
    );
  }

  // Explain
  if (phase === 'explain') {
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <div className="bg-white border rounded-2xl p-6 shadow-sm">
          <div className="text-xs uppercase tracking-wider text-slate-500">Explicación</div>
          <h3 className="text-xl font-bold mb-2">¿Cómo se usa?</h3>
          <div className="text-slate-700 space-y-2 text-sm">
            <p>1) Coloca el puntero sobre el objeto.</p>
            <p>2) Mantén presionado el <strong>botón izquierdo</strong> del ratón.</p>
            <p>3) Sin soltar, <strong>mueve</strong> el objeto al lugar deseado.</p>
            <p>4) <strong>Suelta</strong> el botón para dejar el objeto.</p>
          </div>
          <div className="mt-4 flex gap-3">
            <Button onClick={() => { resetPractice(); setPhase('practice1'); }}>Probar</Button>
            <Button variant="ghost" onClick={() => navigate('/lessons')}>Volver</Button>
          </div>
        </div>
      </div>
    );
  }

  // Practice 1 - 1 item, zona grande
  if (phase === 'practice1') {
    const targetItems = items.slice(0, 1);
    const done = dropped.filter(id => targetItems.some(t => t.id === id)).length;
    const canNext = done >= targetItems.length;
    return (
      <div className="p-6 max-w-5xl mx-auto">
        <div className="bg-white border rounded-2xl p-6 shadow-sm">
          <div className="mb-4">
            <div className="text-xs uppercase tracking-wider text-slate-500">Sección 1</div>
            <h3 className="text-xl font-bold">Arrastra 1 objeto</h3>
            <p className="text-slate-700">Toma la tarjeta y suéltala en la zona punteada.</p>
          </div>
          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <div className="text-sm text-slate-600 mb-2">Objetos</div>
              <div className="flex flex-wrap gap-3">
                {targetItems.map(it => {
                  const isDone = dropped.includes(it.id);
                  return (
                    <div
                      key={it.id}
                      id={it.id}
                      role="button"
                      aria-pressed={draggingId === it.id}
                      tabIndex={0}
                      draggable={!isDone}
                      onDragStart={onDragStart(it.id)}
                      onMouseDown={onMouseDown(it.id)}
                      onTouchStart={onTouchStart(it.id)}
                      className={`select-none px-4 py-3 rounded-xl border text-slate-800 bg-slate-50 shadow-sm outline-none focus:ring-2 focus:ring-emerald-400 cursor-${isDone ? 'default' : 'grab'} ${isDone ? 'opacity-50' : ''}`}
                    >
                      {isDone ? '✓ ' : ''}{it.label}
                    </div>
                  );
                })}
              </div>
            </div>
            <div>
              <div className="text-sm text-slate-600 mb-2">Zona de destino</div>
              <div
                ref={dropRef}
                onDragOver={onDragOverDrop}
                onDrop={onDropBig}
                className="min-h-48 h-60 border-2 border-dashed rounded-2xl grid place-items-center bg-emerald-50/40"
                aria-label="Zona para soltar objetos"
              >
                <div className="text-slate-600 text-sm">Suelta aquí</div>
              </div>
              <div className="mt-3 text-sm text-slate-600">Completados: <strong>{done}/{targetItems.length}</strong></div>
            </div>
          </div>
          <div className="mt-5 flex gap-3">
            <Button onClick={() => setPhase('practice2')} disabled={!canNext}>Siguiente</Button>
            <Button variant="secondary" onClick={resetPractice}>Reiniciar</Button>
            <Button variant="ghost" onClick={() => setPhase('explain')}>Volver</Button>
          </div>
        </div>
      </div>
    );
  }

  // Practice 2 - 2 items, zona pequeña
  if (phase === 'practice2') {
    const targetItems = items.slice(0, 2);
    const done = dropped.filter(id => targetItems.some(t => t.id === id)).length;
    const canNext = done >= targetItems.length;
    return (
      <div className="p-6 max-w-5xl mx-auto">
        <div className="bg-white border rounded-2xl p-6 shadow-sm">
          <div className="mb-4">
            <div className="text-xs uppercase tracking-wider text-slate-500">Sección 2</div>
            <h3 className="text-xl font-bold">Arrastra 2 objetos (zona más pequeña)</h3>
            <p className="text-slate-700">La zona de destino es más pequeña. Intenta soltar dentro.</p>
          </div>
          <div className="grid md:grid-cols-2 gap-6 items-start">
            <div>
              <div className="text-sm text-slate-600 mb-2">Objetos</div>
              <div className="flex flex-wrap gap-3">
                {targetItems.map(it => {
                  const isDone = dropped.includes(it.id);
                  return (
                    <div
                      key={it.id}
                      id={it.id}
                      role="button"
                      aria-pressed={draggingId === it.id}
                      tabIndex={0}
                      draggable={!isDone}
                      onDragStart={onDragStart(it.id)}
                      onMouseDown={onMouseDown(it.id)}
                      onTouchStart={onTouchStart(it.id)}
                      className={`select-none px-4 py-3 rounded-xl border text-slate-800 bg-slate-50 shadow-sm outline-none focus:ring-2 focus:ring-emerald-400 cursor-${isDone ? 'default' : 'grab'} ${isDone ? 'opacity-50' : ''}`}
                    >
                      {isDone ? '✓ ' : ''}{it.label}
                    </div>
                  );
                })}
              </div>
            </div>
            <div>
              <div className="text-sm text-slate-600 mb-2">Zona de destino</div>
              <div
                ref={dropRefSmall}
                onDragOver={onDragOverDrop}
                onDrop={onDropSmall}
                className="h-40 w-full md:w-72 mx-auto border-2 border-dashed rounded-2xl grid place-items-center bg-emerald-50/40"
                aria-label="Zona pequeña para soltar objetos"
              >
                <div className="text-slate-600 text-sm">Suelta aquí</div>
              </div>
              <div className="mt-3 text-sm text-slate-600">Completados: <strong>{done}/{targetItems.length}</strong></div>
            </div>
          </div>
          <div className="mt-5 flex gap-3">
            <Button onClick={() => setPhase('practice3')} disabled={!canNext}>Siguiente</Button>
            <Button variant="secondary" onClick={resetPractice}>Reiniciar</Button>
            <Button variant="ghost" onClick={() => setPhase('practice1')}>Volver</Button>
          </div>
        </div>
      </div>
    );
  }

  // Practice 3 - Clasificación en dos zonas
  if (phase === 'practice3') {
    const targetItems = items;
    const done = dropped.filter(id => targetItems.some(t => t.id === id)).length;
    const canNext = done >= targetItems.length;
    return (
      <div className="p-6 max-w-5xl mx-auto">
        <div className="bg-white border rounded-2xl p-6 shadow-sm">
          <div className="mb-4">
            <div className="text-xs uppercase tracking-wider text-slate-500">Sección 3</div>
            <h3 className="text-xl font-bold">Clasifica arrastrando (2 zonas)</h3>
            <p className="text-slate-700">Coloca <strong>Documento</strong> y <strong>Carpeta</strong> a la izquierda, y <strong>Foto</strong> a la derecha.</p>
          </div>
          <div className="grid md:grid-cols-3 gap-6 items-start">
            <div className="md:col-span-1">
              <div className="text-sm text-slate-600 mb-2">Objetos</div>
              <div className="flex flex-wrap gap-3">
                {targetItems.map(it => {
                  const isDone = dropped.includes(it.id);
                  return (
                    <div
                      key={it.id}
                      id={it.id}
                      role="button"
                      aria-pressed={draggingId === it.id}
                      tabIndex={0}
                      draggable={!isDone}
                      onDragStart={onDragStart(it.id)}
                      onMouseDown={onMouseDown(it.id)}
                      onTouchStart={onTouchStart(it.id)}
                      className={`select-none px-4 py-3 rounded-xl border text-slate-800 bg-slate-50 shadow-sm outline-none focus:ring-2 focus:ring-emerald-400 cursor-${isDone ? 'default' : 'grab'} ${isDone ? 'opacity-50' : ''}`}
                    >
                      {isDone ? '✓ ' : ''}{it.label}
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="md:col-span-2 grid grid-cols-2 gap-4">
              <div>
                <div className="text-sm text-slate-600 mb-2">Zona izquierda (Documento, Carpeta)</div>
                <div
                  ref={dropLeftRef}
                  onDragOver={onDragOverDrop}
                  onDrop={onDropLeft}
                  className="h-44 border-2 border-dashed rounded-2xl grid place-items-center bg-emerald-50/40"
                  aria-label="Zona izquierda para soltar"
                >
                  <div className="text-slate-600 text-sm">Suelta aquí</div>
                </div>
              </div>
              <div>
                <div className="text-sm text-slate-600 mb-2">Zona derecha (Foto)</div>
                <div
                  ref={dropRightRef}
                  onDragOver={onDragOverDrop}
                  onDrop={onDropRight}
                  className="h-44 border-2 border-dashed rounded-2xl grid place-items-center bg-emerald-50/40"
                  aria-label="Zona derecha para soltar"
                >
                  <div className="text-slate-600 text-sm">Suelta aquí</div>
                </div>
              </div>
            </div>
          </div>
          <div className="mt-3 text-sm text-slate-600">Completados: <strong>{done}/{targetItems.length}</strong></div>
          <div className="mt-5 flex gap-3">
            <Button onClick={() => setPhase('reward')} disabled={!canNext}>Siguiente</Button>
            <Button variant="secondary" onClick={resetPractice}>Reiniciar</Button>
            <Button variant="ghost" onClick={() => setPhase('practice2')}>Volver</Button>
          </div>
        </div>
      </div>
    );
  }

  // Reward
  if (phase === 'reward') {
    return (
      <div className="p-6 max-w-3xl mx-auto text-center">
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-6">
          <h3 className="text-2xl font-bold text-emerald-800 mb-2">¡Bien hecho!</h3>
          <p className="text-slate-700 mb-3">Has aprendido a arrastrar y soltar. Ahora puedes reclamar tu XP.</p>
          <div className="flex items-center justify-center gap-3">
            <Button onClick={claim} disabled={claiming}>{claiming ? 'Registrando…' : 'Reclamar XP'}</Button>
            <Button variant="ghost" onClick={() => navigate('/lessons')}>Volver a lecciones</Button>
          </div>
          {feedback && <div className="mt-3 text-emerald-700 text-sm">{feedback}</div>}
        </div>
      </div>
    );
  }

  // Done
  return (
    <div className="p-6 max-w-3xl mx-auto text-center">
      <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-6">
        <h3 className="text-2xl font-bold text-emerald-800 mb-2">¡Completado!</h3>
        <p className="text-slate-700">XP registrada. ¡Buen trabajo!</p>
        <div className="mt-4 flex items-center justify-center gap-3">
          <Button onClick={() => navigate('/lessons')}>Volver a lecciones</Button>
        </div>
        {feedback && <div className="mt-3 text-emerald-700 text-sm">{feedback}</div>}
      </div>
    </div>
  );
}

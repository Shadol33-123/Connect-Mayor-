import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabaseClient';
import { Link } from 'react-router-dom';
import { Card } from '@/components/ui/Card';
import { getUserProgress } from '@/lib/progress';
import { ProgressBar } from '@/components/ui/ProgressBar';
import UNIDAD_1_1, { UnidadLesson } from '../data/unidad1_1';
import { UpgradePlanModal } from '@/components/UpgradePlanModal';

interface Lesson { id: string; title: string; description: string | null; xp: number; level?: 'basico'|'medio'|'experto'|null; order_index?: number; unit_id?: string | null; }
interface UnitRow { id: string; title: string; description: string | null; order_index: number; }
interface LevelSummary { id: 'basico' | 'medio' | 'experto'; title: string; description: string; topics: number; lessons: number; xpTotal: number; gradient: string; icon: string; completed: number; percent: number; }

export default function Lessons() {
  const [search, setSearch] = useState('');
  const [sortKey, setSortKey] = useState<'order'|'title'|'xp'>('order');
  const [unitBand, setUnitBand] = useState<'all'|100|200|300|400>('all');
  const [status, setStatus] = useState<'all'|'pending'|'done'>('all');

  const { data } = useQuery({
    queryKey: ['lessons'],
    queryFn: async () => {
      const { data, error } = await supabase.from('lessons').select('id,title,description,xp,level,order_index,unit_id').order('order_index');
      if (error) throw error;
      return data as Lesson[];
    },
  });
  const unitsQuery = useQuery({
    queryKey: ['units-basic'],
    queryFn: async () => {
      const { data, error } = await supabase.from('units').select('id,title,description,order_index').order('order_index');
      if (error) throw error;
      return data as UnitRow[];
    }
  });
  const progressQuery = useQuery({ queryKey: ['progress'], queryFn: () => getUserProgress() });

  const [openLevels, setOpenLevels] = useState<Record<'basico'|'medio'|'experto', boolean>>({ basico: true, medio: false, experto: false });
  const toggleLevel = (lvl: 'basico'|'medio'|'experto') => setOpenLevels(o => ({ ...o, [lvl]: !o[lvl] }));

  const completedSet = useMemo(() => new Set(progressQuery.data?.map(p => p.lesson_id) || []), [progressQuery.data]);

  const grouped = useMemo(() => {
    const base: Record<'basico'|'medio'|'experto', Lesson[]> = { basico: [], medio: [], experto: [] };
    data?.forEach(l => { if (l.level) base[l.level].push(l); });
    return base;
  }, [data]);

  const levelSummaries: LevelSummary[] = useMemo(() => {
    const mk = (id: LevelSummary['id'], title: string, description: string, gradient: string, icon: string): LevelSummary => {
      const lessonsArr = grouped[id];
      const xpTotal = lessonsArr.reduce((a,b)=>a+b.xp,0);
      const completed = lessonsArr.filter(l => completedSet.has(l.id)).length;
      const percent = lessonsArr.length ? Math.round((completed / lessonsArr.length) * 100) : 0;
      return { id, title, description, topics: 0, lessons: lessonsArr.length, xpTotal, gradient, icon, completed, percent };
    };
    return [
      mk('basico','Nivel Básico','Fundamentos esenciales para usar una computadora','from-emerald-400 to-green-500','🌱'),
      mk('medio','Nivel Medio','Habilidades intermedias para ser más productivo','from-indigo-500 to-blue-500','🚀'),
      mk('experto','Nivel Avanzado','Dominio completo y técnicas avanzadas','from-pink-500 to-violet-500','🎯'),
    ];
  }, [grouped, completedSet]);

  function generateDemoLessons(level: 'basico'|'medio'|'experto', count = 9): Lesson[] {
    const baseTitle = level === 'basico' ? 'Básico' : level === 'medio' ? 'Intermedio' : 'Avanzado';
    return Array.from({ length: count }).map((_, i) => ({
      id: `demo-${level}-${i+1}`,
      title: `${baseTitle} — Lección ${i+1}: ${['Introducción','Navegación','Configuración','Comunicación','Seguridad','Archivos','Multimedia','Conectividad','Atajos','Revisión'][i % 10]}`,
      description: `Descripción breve de la lección ${i+1} para el nivel ${baseTitle}.`,
      xp: 10 + (i % 3) * 5,
      level
    }));
  }

  const summary = useMemo(() => ({
    niveles: 3,
    temas: 12,
    lecciones: data?.length || 0,
    xp: data?.reduce((a,b)=>a+b.xp,0) || 0,
  }), [data]);

  const nextLesson = useMemo(() => {
    const arr = grouped.basico;
    if (!arr || !arr.length) return null;
    return arr.find(l => !completedSet.has(l.id)) || null;
  }, [grouped, completedSet]);

  const [upgradeOpen, setUpgradeOpen] = useState(false);

  // Nueva lógica simplificada: medio y experto SIEMPRE bloqueados
  const isLessonLocked = (levelId: 'basico'|'medio'|'experto') => levelId !== 'basico';

  return (
    <div className="max-w-6xl mx-auto">
      {/* Header */}
      <header className="mb-10 text-center relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-emerald-50 via-sky-50 to-indigo-50" />
        <div className="relative px-6 py-10 md:py-12">
          <h1 className="text-3xl md:text-4xl font-black mb-3 tracking-tight">Lecciones CONNECT Mayor</h1>
          <p className="text-slate-600 max-w-2xl mx-auto">Aprende paso a paso: contenido claro, metas visibles y progreso medible.</p>
          <div className="mt-6 flex flex-col md:flex-row items-stretch md:items-center justify-center gap-3">
            <div className="flex items-center gap-2 bg-white border rounded-xl px-3 py-2 shadow-sm w-full md:w-[420px]">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><circle cx="11" cy="11" r="7" stroke="#64748b" strokeWidth="1.5"/><path d="M20 20l-3.5-3.5" stroke="#64748b" strokeWidth="1.5" strokeLinecap="round"/></svg>
              <input
                value={search}
                onChange={e=>setSearch(e.target.value)}
                placeholder="Buscar lecciones (título, descripción)"
                className="w-full outline-none text-sm placeholder:text-slate-400"
              />
            </div>
            <div className="flex items-center gap-2 bg-white border rounded-xl px-3 py-2 shadow-sm">
              <span className="text-xs text-slate-500">Ordenar por</span>
              <select value={sortKey} onChange={e=>setSortKey(e.target.value as any)} className="text-sm bg-transparent outline-none">
                <option value="order">Orden</option>
                <option value="title">Título</option>
                <option value="xp">XP</option>
              </select>
            </div>
            {nextLesson && (
              <Link to={`/lessons/${nextLesson.id}`} className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 text-white text-sm px-4 py-2 shadow hover:bg-emerald-700">
                Continuar
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="M13 5l7 7-7 7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/><path d="M20 12H4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg>
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
        <Card className="relative overflow-hidden rounded-2xl py-6 text-center">
          <div className="text-3xl font-black">{summary.niveles}</div>
          <div className="text-xs uppercase tracking-wide text-slate-600">Niveles</div>
        </Card>
        <Card className="relative overflow-hidden rounded-2xl py-6 text-center">
          <div className="text-3xl font-black">{summary.temas}</div>
          <div className="text-xs uppercase tracking-wide text-slate-600">Temas</div>
        </Card>
        <Card className="relative overflow-hidden rounded-2xl py-6 text-center">
          <div className="text-3xl font-black text-violet-600">{summary.lecciones}</div>
          <div className="text-xs uppercase tracking-wide text-slate-600">Lecciones</div>
        </Card>
        <Card className="relative overflow-hidden rounded-2xl py-6 text-center">
          <div className="text-3xl font-black flex items-center justify-center gap-1"><span className="text-amber-500">⚡</span>{summary.xp}+</div>
          <div className="text-xs uppercase tracking-wide text-slate-600">XP Total</div>
        </Card>
      </div>

      <div className="px-6 space-y-6">
        {levelSummaries.map(lvl => {
          const isOpen = openLevels[lvl.id];
          return (
            <div key={lvl.id} className="rounded-2xl bg-white shadow-sm border overflow-hidden relative">
              {/* Header card clickable */}
              <button
                type="button"
                onClick={() => toggleLevel(lvl.id)}
                className="w-full relative text-left group"
                aria-expanded={isOpen}
              >
                <div className={`absolute inset-0 bg-gradient-to-r ${lvl.gradient} opacity-95`} />
                <div className="relative p-6 text-white flex flex-col gap-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="text-xl font-bold flex items-center gap-2">{lvl.icon} {lvl.title}</h3>
                      <p className="text-xs opacity-95 max-w-lg">{lvl.description}</p>
                    </div>
                    <div className="text-right text-xs font-medium">
                      <div className="text-lg font-semibold">{lvl.percent}%</div>
                      <div className="opacity-80">{lvl.completed}/{lvl.lessons} lecciones</div>
                    </div>
                  </div>
                  <ProgressBar value={lvl.percent} className="h-2 bg-white/30" />
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="opacity-90">XP Total: {lvl.xpTotal}</span>
                    <span className="inline-flex items-center gap-1 opacity-95">{isOpen ? 'Ocultar' : 'Ver'} lecciones <span>{isOpen ? '▲' : '▼'}</span></span>
                  </div>
                </div>
              </button>
              {/* Panel de lecciones */}
              <div className={`transition-all duration-300 ${isOpen ? 'max-h-[4000px] opacity-100' : 'max-h-0 opacity-0 pointer-events-none'} bg-gradient-to-b from-slate-50 to-white relative ${lvl.id !== 'basico' ? 'pointer-events-none select-none opacity-60' : ''}`}> 
                <div className="p-6 space-y-6">
                  {/* Quick filters for basic level */}
                  {lvl.id === 'basico' && (
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="flex items-center gap-2 bg-white border rounded-xl px-3 py-2 shadow-sm text-xs">
                        <span className="text-slate-500">Unidad</span>
                        {[{v:'all',label:'Todas'},{v:100,label:'1'},{v:200,label:'2'},{v:300,label:'3'},{v:400,label:'4'}].map(opt => (
                          <button key={opt.v as any} onClick={()=>setUnitBand(opt.v as any)} className={`px-2 py-1 rounded-lg ${unitBand===opt.v ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}>{opt.label}</button>
                        ))}
                      </div>
                      <div className="flex items-center gap-2 bg-white border rounded-xl px-3 py-2 shadow-sm text-xs">
                        <span className="text-slate-500">Estado</span>
                        {[{v:'all',label:'Todos'},{v:'pending',label:'Pendientes'},{v:'done',label:'Completados'}].map(opt => (
                          <button key={opt.v} onClick={()=>setStatus(opt.v as any)} className={`px-2 py-1 rounded-lg ${status===opt.v ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}>{opt.label}</button>
                        ))}
                      </div>
                    </div>
                  )}
                  {/* Dividir en 3 unidades por nivel */}
                  {(() => {
                    if (lvl.id === 'basico') {
                      // prefer DB lessons if present, otherwise use UNIDAD_1_1 fallback
                      let baseLessons: Lesson[] = grouped.basico.length ? grouped.basico : UNIDAD_1_1.map((u: UnidadLesson) => ({
                        id: u.id,
                        title: u.title,
                        description: (u.theory || u.exercise || '') as string,
                        xp: u.xp,
                        level: 'basico'
                      }));
                      // Apply search filter
                      if (search.trim()) {
                        const q = search.toLowerCase();
                        baseLessons = baseLessons.filter(l => (l.title||'').toLowerCase().includes(q) || (l.description||'').toLowerCase().includes(q));
                      }
                      // Apply status filter
                      if (status !== 'all') {
                        baseLessons = baseLessons.filter(l => status === 'done' ? completedSet.has(l.id) : !completedSet.has(l.id));
                      }
                      // Apply unit band filter
                      if (unitBand !== 'all') {
                        baseLessons = baseLessons.filter(l => typeof l.order_index === 'number' && l.order_index >= unitBand && l.order_index < (unitBand + 100));
                      }
                      // Sorting
                      if (sortKey === 'title') baseLessons = [...baseLessons].sort((a,b)=> (a.title||'').localeCompare(b.title||''));
                      else if (sortKey === 'xp') baseLessons = [...baseLessons].sort((a,b)=> (b.xp||0)-(a.xp||0));
                      else baseLessons = [...baseLessons].sort((a,b)=> (a.order_index||0)-(b.order_index||0));
                      // Build bands strictly by real units when available
                      const units = (unitsQuery.data || []).filter(u => u.order_index>=100 && u.order_index<500).sort((a,b)=>a.order_index-b.order_index);
                      if (units.length) {
                        const bands = units.map(u => baseLessons.filter(l => (l.unit_id === u.id) || (l.unit_id == null && typeof l.order_index==='number' && l.order_index>=u.order_index && l.order_index < u.order_index+100)));
                        const nonEmpty = bands.filter(b=>b.length>0);
                        if (nonEmpty.length) return nonEmpty;
                      }
                      // append demo lessons so there is content for other units if fallback used
                      if (!grouped.basico.length) return [
                        ...chunkIntoUnits(baseLessons, 4)
                      ];
                      return chunkIntoUnits(baseLessons, 4);
                    }
                    let arr = (grouped[lvl.id].length ? grouped[lvl.id] : generateDemoLessons(lvl.id));
                    if (search.trim()) {
                      const q = search.toLowerCase();
                      arr = arr.filter(l => (l.title||'').toLowerCase().includes(q) || (l.description||'').toLowerCase().includes(q));
                    }
                    if (status !== 'all') arr = arr.filter(l => status === 'done' ? completedSet.has(l.id) : !completedSet.has(l.id));
                    if (sortKey === 'title') arr = [...arr].sort((a,b)=> (a.title||'').localeCompare(b.title||''));
                    else if (sortKey === 'xp') arr = [...arr].sort((a,b)=> (b.xp||0)-(a.xp||0));
                    else arr = [...arr].sort((a,b)=> (a.order_index||0)-(b.order_index||0));
                    return chunkIntoUnits(arr, 4);
                  })().map((unit, ui) => (
                    <section key={ui} className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="text-sm font-semibold text-slate-700">
                            {(() => {
                              // Derivar nombre según primer lesson order_index
                              const first = (unit[0] as Lesson)?.order_index;
                              if (typeof first === 'number') {
                                // Intentar título real desde unitsQuery
                                const row = unitsQuery.data?.find(u => first >= u.order_index && first < u.order_index + 100);
                                if (row) return row.title;
                                if (first >=100 && first <200) return 'Unidad 1';
                                if (first >=200 && first <300) return 'Unidad 2';
                                if (first >=300 && first <400) return 'Unidad 3';
                                if (first >=400 && first <500) return 'Unidad 4';
                              }
                              return `Unidad ${ui+1}`;
                            })()}
                          </h4>
                          <div className="text-xs text-slate-500">
                            {(() => {
                              const first = (unit[0] as Lesson)?.order_index;
                              const row = typeof first === 'number' ? unitsQuery.data?.find(u => first >= u.order_index && first < u.order_index + 100) : undefined;
                              const desc = row?.description;
                              return (
                                <span>{desc ? desc + ' • ' : ''}Aprox. {unit.length} lecciones • ~{unit.length * 10} ejercicios</span>
                              );
                            })()}
                          </div>
                        </div>
                        <div className="text-right">
                          {(() => {
                            const done = unit.filter(l => completedSet.has(l.id)).length;
                            const total = unit.length || 1;
                            const pct = Math.round((done/total)*100);
                            return (
                              <div className="min-w-[120px]">
                                <div className="text-[11px] text-slate-500 mb-1">Progreso: {done}/{total} ({pct}%)</div>
                                <ProgressBar value={pct} className="h-1.5" />
                              </div>
                            );
                          })()}
                        </div>
                      </div>
                      <div className="grid gap-4">
                        {unit.map((l: Lesson) => {
                          const isClicker = (l.title || '').toLowerCase().includes('click') || (l.title || '').toLowerCase().includes('clic') || (l.title || '').toLowerCase().includes('clicker');
                          const lowerTitle = (l.title || '').toLowerCase();
                          const lowerDesc = (l.description || '').toLowerCase();
                          const isDoubleClick = /doble|double/.test(lowerTitle) || /doble|double/.test(lowerDesc) || /double|doble/.test(l.id || '');
                          const displayTitle = isDoubleClick ? 'Entrenador de doble click' : (isClicker ? 'Entrenador de click' : l.title);
                          const completed = completedSet.has(l.id);
                          const percent = completed ? 100 : 0;
                          const locked = isLessonLocked(lvl.id);
                          if (locked) {
                            return (
                              <div
                                key={l.id}
                                onClick={() => setUpgradeOpen(true)}
                                aria-label={`Nivel bloqueado. Mejora tu plan para acceder: ${displayTitle}`}
                                className="group cursor-pointer flex items-center gap-4 bg-white border rounded-2xl p-4 shadow-sm relative overflow-hidden opacity-70 hover:opacity-90 transition"
                              >
                                <div className="absolute inset-0 bg-gradient-to-r from-violet-50 to-pink-50" />
                                <div className="absolute inset-0 backdrop-blur-[1px]" />
                                <div className="w-12 h-12 rounded-md bg-gradient-to-br from-slate-100 to-slate-200 grid place-items-center flex-shrink-0 text-xl text-slate-700 relative">
                                  {iconForLesson(l)}
                                </div>
                                <div className="flex-1 relative">
                                  <div className="flex items-start justify-between">
                                    <div>
                                      <h5 className="text-lg font-semibold text-violet-700 tracking-tight flex items-center gap-2">
                                        {displayTitle}
                                        <span className="text-[10px] px-2 py-1 rounded bg-violet-100 text-violet-700 font-medium">Bloqueado</span>
                                      </h5>
                                      <div className="text-sm text-slate-600 mt-1 line-clamp-2">{l.description}</div>
                                    </div>
                                    <div className="text-right">
                                      <div className="text-xs text-slate-500">{l.xp} XP</div>
                                      <div className="text-xs mt-2">0%</div>
                                    </div>
                                  </div>
                                  <div className="mt-3 flex items-center justify-between">
                                    <div className="text-[11px] text-slate-500 flex items-center gap-2">
                                      <span className="inline-block w-2 h-2 rounded-full bg-slate-300" />
                                      Pendiente
                                    </div>
                                    <button
                                      onClick={() => setUpgradeOpen(true)}
                                      className="text-[11px] font-semibold px-3 py-1 rounded-lg bg-violet-600 text-white shadow hover:bg-violet-700 focus:outline-none focus:ring-2 focus:ring-violet-500"
                                    >Mejorar</button>
                                  </div>
                                </div>
                              </div>
                            );
                          }
                          return (
                            <Link
                              key={l.id}
                              to={`/lessons/${l.id}`}
                              aria-label={`${completed ? 'Revisar' : 'Abrir'} lección: ${displayTitle}`}
                              className="group flex items-center gap-4 bg-white border rounded-2xl p-4 shadow-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none transition hover:shadow-[0_3px_12px_-2px_rgba(0,0,0,0.15)] active:scale-[0.99]"
                            >
                              <div className="w-12 h-12 rounded-md bg-gradient-to-br from-slate-100 to-slate-200 grid place-items-center flex-shrink-0 text-xl text-slate-700">
                                {iconForLesson(l)}
                              </div>
                              <div className="flex-1">
                                <div className="flex items-start justify-between">
                                  <div>
                                    <h5 className="text-lg font-semibold text-blue-700 tracking-tight group-hover:text-blue-800">{displayTitle}</h5>
                                    <div className="text-sm text-slate-600 mt-1 line-clamp-2">{l.description}</div>
                                  </div>
                                  <div className="text-right">
                                    <div className="text-xs text-slate-500">{l.xp} XP</div>
                                    <div className="text-xs mt-2">{percent}%</div>
                                  </div>
                                </div>
                                <div className="mt-3 flex items-center justify-between">
                                  <div className={`text-[11px] text-slate-500 flex items-center gap-2`}>
                                    <span className={`${completed ? 'inline-block w-2 h-2 rounded-full bg-emerald-500' : 'inline-block w-2 h-2 rounded-full bg-slate-300'}`} />
                                    {completed ? 'Completada' : 'Pendiente'}
                                  </div>
                                  <div className={`${completed ? 'text-[11px] font-medium px-3 py-1 rounded-lg border bg-slate-50 text-slate-600 border-slate-200 group-hover:bg-slate-100' : 'text-[11px] font-medium px-3 py-1 rounded-lg border bg-emerald-600 text-white border-emerald-600 group-hover:bg-emerald-700'} transition-colors`}>{completed ? 'Revisar' : 'Abrir'}</div>
                                </div>
                              </div>
                            </Link>
                          );
                        })}
                      </div>
                    </section>
                  ))}
                  {/* Gate overlay for locked levels */}
                  {lvl.id !== 'basico' && (
                    <div className="absolute inset-0 z-10 flex items-center justify-center">
                      <div className="w-full max-w-sm mx-auto bg-white rounded-2xl shadow-lg border border-violet-200 p-6 text-center flex flex-col gap-4">
                        <h4 className="text-lg font-bold text-violet-700">Nivel bloqueado</h4>
                        <p className="text-sm text-slate-600 leading-relaxed">Para acceder a <span className="font-semibold">{lvl.title}</span> mejora tu plan.</p>
                        <button onClick={()=>setUpgradeOpen(true)} className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-violet-600 text-white text-sm font-medium shadow hover:bg-violet-700 focus:outline-none focus:ring-2 focus:ring-violet-500">
                          Mejorar plan
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="M13 5l7 7-7 7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/><path d="M20 12H4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg>
                        </button>
                        <button onClick={()=>setOpenLevels(o=>({...o, basico:true}))} className="text-[11px] text-slate-500 underline">Volver al básico</button>
                      </div>
                    </div>
                  )}
                  {/* Empty state */}
                  {(() => {
                    const hasAny = (() => {
                      if (lvl.id !== 'basico') return grouped[lvl.id].length > 0;
                      const arr = grouped.basico;
                      if (!arr || !arr.length) return false;
                      // after filters
                      let filtered = arr;
                      if (search.trim()) {
                        const q = search.toLowerCase();
                        filtered = filtered.filter(l => (l.title||'').toLowerCase().includes(q) || (l.description||'').toLowerCase().includes(q));
                      }
                      if (status !== 'all') filtered = filtered.filter(l => status === 'done' ? completedSet.has(l.id) : !completedSet.has(l.id));
                      if (unitBand !== 'all') filtered = filtered.filter(l => typeof l.order_index === 'number' && l.order_index >= unitBand && l.order_index < (unitBand + 100));
                      return filtered.length > 0;
                    })();
                    return hasAny ? null : (
                      <div className="text-center py-10 text-slate-500 text-sm">No hay lecciones que coincidan con los filtros.</div>
                    );
                  })()}
                </div>
                
              </div>
            </div>
          );
        })}
      </div>
      <UpgradePlanModal
        open={upgradeOpen}
        onClose={()=>setUpgradeOpen(false)}
        monetizationEnabled={true}
        planStatus={'free'}
      />
    </div>
  );
}

// Helper: dividir array en n unidades lo más equilibradas posible
function chunkIntoUnits<T extends { [k:string]: any }>(arr: T[] = [], requested = 3): T[][] {
  if (!arr || arr.length === 0) return Array.from({ length: requested }, () => [] as T[]);
  // Auto detect units based on order_index bands if present
  const hasOrder = typeof arr[0] === 'object' && 'order_index' in arr[0];
  if (hasOrder) {
    const bands: { label: string; items: T[] }[] = [];
    const pushBand = (min: number, max: number) => {
      const items = arr.filter(l => typeof l.order_index === 'number' && l.order_index >= min && l.order_index <= max);
      if (items.length) bands.push({ label: `${min}-${max}`, items });
    };
    // Known ranges for básico level (100s, 200s, 300s, 400s)
    pushBand(100,199);
    pushBand(200,299);
    pushBand(300,399);
    pushBand(400,499);
    // If we detected at least 2 bands, return them (each band's items already ordered)
    if (bands.length >= 2) return bands.map(b => b.items);
  }
  // Fallback: even chunking by requested count (default 3)
  const n = requested;
  const out: T[][] = Array.from({ length: n }, () => [] as T[]);
  const per = Math.ceil(arr.length / n);
  for (let i = 0; i < n; i++) {
    out[i] = arr.slice(i * per, i * per + per);
  }
  return out;
}

function iconForLesson(l: Lesson) {
  const key = (l.title || l.id || '').toLowerCase();
  if (key.includes('video') || key.includes('videollamada')) return <svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M5 3v18l15-9L5 3z" fill="currentColor"/></svg>;
  if (key.includes('correo') || key.includes('email')) return <svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M3 7.5v9A2.5 2.5 0 0 0 5.5 19h13a2.5 2.5 0 0 0 2.5-2.5v-9A2.5 2.5 0 0 0 18.5 5h-13A2.5 2.5 0 0 0 3 7.5z" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/></svg>;
  if (key.includes('foto') || key.includes('multimedia')) return <svg width="20" height="20" viewBox="0 0 24 24" fill="none"><rect x="3" y="5" width="18" height="14" rx="2" stroke="currentColor" strokeWidth="1.2"/><circle cx="8.5" cy="10.5" r="1.5" stroke="currentColor" strokeWidth="1.2"/></svg>;
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M4 19h16V5H4v14z" stroke="currentColor" strokeWidth="1.2"/><path d="M8 9h8" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/></svg>;
}

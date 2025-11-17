import React from 'react';
import Button from '@/components/ui/Button';

interface Props { open: boolean; onClose: () => void; monetizationEnabled: boolean; planStatus?: string | null; }

const premiumFeatures = [
  'Acceso a niveles Intermedio y Avanzado',
  'Todas las lecciones y futuras actualizaciones',
  'Más XP por sesión (bono de progreso)',
  'Indicadores y métricas de aprendizaje avanzadas',
  'Prioridad en soporte y feedback',
  'Experiencia libre de interrupciones',
];

export function UpgradePlanModal({ open, onClose, monetizationEnabled, planStatus }: Props) {
  if (!open) return null;
  const isPremium = planStatus === 'premium';
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-slate-900/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-xl mx-auto bg-slate-950 text-slate-50 rounded-2xl shadow-2xl border border-slate-800 overflow-hidden animate-[fadeIn_0.25s_ease]">
        <div className="absolute inset-0 pointer-events-none opacity-30" style={{background:'radial-gradient(circle at 20% 20%, rgba(139,92,246,0.4), transparent 60%)'}} />
        <div className="p-6 relative">
          <div className="flex justify-between items-start mb-4">
            <div>
              <h2 className="text-2xl font-extrabold tracking-tight flex items-center gap-2">
                <span className="text-violet-400">⚡</span>Plan Premium
              </h2>
              <p className="text-sm text-slate-400 mt-1">Impulsa tu aprendizaje y desbloquea todo el contenido.</p>
            </div>
            <button onClick={onClose} className="text-slate-400 hover:text-slate-200 transition text-sm">✕</button>
          </div>
          {monetizationEnabled ? (
            isPremium ? (
              <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-4 mb-4 text-sm text-emerald-300">
                Ya eres Premium. Disfruta todo el contenido y beneficios adicionales. ✨
              </div>
            ) : (
              <div className="grid md:grid-cols-2 gap-5 mb-6">
                <div className="flex flex-col gap-4">
                  <div className="bg-gradient-to-br from-violet-600 to-fuchsia-500 rounded-xl p-5 shadow-lg relative overflow-hidden">
                    <div className="absolute inset-0 opacity-30" style={{background:'radial-gradient(circle at 80% 10%, rgba(255,255,255,0.35), transparent 60%)'}} />
                    <div className="relative">
                      <div className="text-xs uppercase tracking-wider font-semibold mb-1">SUSCRIPCIÓN</div>
                      <div className="text-4xl font-black leading-none">$5<span className="text-lg font-bold align-top"> USD</span></div>
                      <div className="text-xs mt-1 font-medium">Precio de lanzamiento</div>
                      <Button className="mt-4 w-full bg-violet-700 hover:bg-violet-600 text-white text-sm font-semibold">Empezar ahora</Button>
                    </div>
                  </div>
                  <div className="text-[11px] text-slate-400">Renovación mensual. Cancela cuando quieras.</div>
                </div>
                <div className="space-y-3">
                  {premiumFeatures.map(f => (
                    <div key={f} className="flex items-start gap-2 text-sm">
                      <span className="text-violet-400 mt-[2px]">✔</span>
                      <span className="text-slate-300 leading-relaxed">{f}</span>
                    </div>
                  ))}
                </div>
              </div>
            )
          ) : (
            <div className="mb-6 space-y-5">
              <div className="grid md:grid-cols-2 gap-5">
                <div className="flex flex-col gap-4">
                  <div className="bg-gradient-to-br from-violet-600 to-fuchsia-500 rounded-xl p-5 shadow-lg relative overflow-hidden">
                    <div className="absolute inset-0 opacity-30" style={{background:'radial-gradient(circle at 80% 10%, rgba(255,255,255,0.35), transparent 60%)'}} />
                    <div className="relative">
                      <div className="text-xs uppercase tracking-wider font-semibold mb-1">PLAN</div>
                      <div className="text-4xl font-black leading-none">$5<span className="text-lg font-bold align-top"> USD</span></div>
                      <div className="text-xs mt-1 font-medium">Precio de lanzamiento</div>
                      <Button disabled className="mt-4 w-full bg-violet-700 text-white text-sm font-semibold opacity-60 cursor-not-allowed">Próximamente</Button>
                    </div>
                  </div>
                  <div className="text-[11px] text-slate-400">Renovación mensual. Cancela cuando quieras.</div>
                </div>
                <div className="space-y-3">
                  {premiumFeatures.map(f => (
                    <div key={f} className="flex items-start gap-2 text-sm">
                      <span className="text-violet-400 mt-[2px]">✔</span>
                      <span className="text-slate-300 leading-relaxed">{f}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="text-xs text-slate-400 bg-slate-800/50 border border-slate-700 rounded-lg p-3 text-center">Próximamente: activaremos las suscripciones. Estamos afinando detalles finales.</div>
            </div>
          )}
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="ghost" onClick={onClose}>Cerrar</Button>
            {!isPremium && monetizationEnabled && <Button className="bg-violet-600 hover:bg-violet-500 text-white">Mejorar</Button>}
          </div>
        </div>
      </div>
    </div>
  );
}

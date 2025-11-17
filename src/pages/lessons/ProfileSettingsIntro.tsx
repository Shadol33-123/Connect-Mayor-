import { useState } from 'react';
import Button from '@/components/ui/Button';
import { completeLesson } from '@/lib/progress';

type Props = { lessonId: string };

export default function ProfileSettingsIntro({ lessonId }: Props) {
  const [step, setStep] = useState(0);
  const [claiming, setClaiming] = useState(false);
  const [claimed, setClaimed] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const next = () => setStep(s => Math.min(s + 1, 3));
  const back = () => setStep(s => Math.max(s - 1, 0));

  const claim = async () => {
    setClaiming(true);
    setError(null);
    try {
      await completeLesson(lessonId);
      setClaimed(true);
    } catch (e: any) {
      setError(e?.message || 'Error al reclamar XP');
    } finally {
      setClaiming(false);
    }
  };

  return (
    <div className="p-6 max-w-3xl mx-auto">
      <div className="bg-white rounded-2xl shadow border border-slate-200 p-6">
        <h2 className="text-2xl font-bold mb-2">Perfil y configuración</h2>
        <p className="text-slate-600 mb-4">Editar avatar, banner y preferencias.</p>

        {step === 0 && (
          <Section title="Tu perfil público">
            <ul className="list-disc pl-5 space-y-1">
              <li>Foto (avatar) y un banner personalizable.</li>
              <li>Nombre y breve descripción.</li>
              <li>Tu progreso y medallas visibles.</li>
            </ul>
          </Section>
        )}

        {step === 1 && (
          <Section title="Preferencias básicas">
            <ul className="list-disc pl-5 space-y-1">
              <li>Idioma, tamaño de letra y modo de contraste.</li>
              <li>Notificaciones importantes.</li>
              <li>Privacidad de tu perfil.</li>
            </ul>
          </Section>
        )}

        {step === 2 && (
          <Section title="Editar avatar y banner">
            <ul className="list-disc pl-5 space-y-1">
              <li>Sube una imagen clara para tu avatar.</li>
              <li>Elige un banner que te guste.</li>
              <li>Guarda los cambios para verlos reflejados.</li>
            </ul>
          </Section>
        )}

        {step === 3 && (
          <Section title="Seguridad y control">
            <ul className="list-disc pl-5 space-y-1">
              <li>Cambiar contraseña y cerrar sesión.</li>
              <li>Reportar problemas o sugerencias.</li>
              <li>Restablecer opciones si es necesario.</li>
            </ul>
          </Section>
        )}

        <Nav step={step} back={back} next={next} max={3} />

        <footer className="mt-6 flex items-center gap-3">
          <Button onClick={claim} disabled={claiming || claimed}>{claiming ? 'Registrando...' : (claimed ? 'Reclamado' : 'Reclamar XP')}</Button>
          {error && <span className="text-red-600 text-sm">{error}</span>}
          {claimed && <span className="text-green-600 text-sm">XP registrada.</span>}
        </footer>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-slate-200 p-4 bg-slate-50">
      <h3 className="font-semibold text-lg mb-2">{title}</h3>
      <div className="text-slate-700 text-sm">{children}</div>
    </div>
  );
}

function Nav({ step, next, back, max }: { step: number; next: () => void; back: () => void; max: number }) {
  return (
    <div className="mt-4 flex items-center justify-between">
      <Button variant="ghost" onClick={back} disabled={step<=0}>Atrás</Button>
      <div className="text-xs text-slate-500">Etapa {step+1} de {max+1}</div>
      <Button onClick={next} disabled={step>=max}>Siguiente</Button>
    </div>
  );
}

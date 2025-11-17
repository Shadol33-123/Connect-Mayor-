import React from 'react';
import { Card } from '@/components/ui/Card';
import Button from '@/components/ui/Button';

// Enlaces proporcionados
const YT_GMAIL = 'https://www.youtube.com/watch?v=rkt4BPNqCSA';
const YT_VIDEO = 'https://www.youtube.com/watch?v=Qs5YeS5_aLU';
const YT_FOTOS = 'https://www.youtube.com/watch?v=Qs5YeS5_aLU';
// Miniaturas (YouTube)
const TH_GMAIL = 'https://img.youtube.com/vi/rkt4BPNqCSA/hqdefault.jpg';
const TH_VIDEO = 'https://img.youtube.com/vi/Qs5YeS5_aLU/hqdefault.jpg';
const TH_FOTOS = 'https://img.youtube.com/vi/Qs5YeS5_aLU/hqdefault.jpg';

// Guías en Google Docs (solo vista)
const DOC_GMAIL = 'https://docs.google.com/document/d/1fWgzwC7ptHAg-UK8tP9L8N6ZJRXjG-tU4jo3cC4kf00/view?usp=sharing';
const DOC_VIDEO = 'https://docs.google.com/document/d/1YOJ3nhE5DUn0yIXgFAAqGa9PxDNUcZMlprVfD4CIlLg/view?usp=sharing';
const DOC_FOTOS = 'https://docs.google.com/document/d/1L4eWskiuh1UXxxXckHXUVEl3YKYf734FBlEKvu7xkPk/view?usp=sharing';

type Exercise = {
  id: string;
  title: string;
  desc: string;
  level: 'Principiante' | 'Intermedio' | 'Avanzado';
  time: string;
  img: string;
  videoUrl: string;
  guideUrl?: string | null;
};

const EXERCISES: Exercise[] = [
  {
    id: 'ex1',
    title: 'Crear una cuenta de Gmail',
    desc: 'Aprende a crear tu cuenta paso a paso para enviar y recibir correos con seguridad.',
    level: 'Principiante',
    time: '10 min',
  img: TH_GMAIL,
    videoUrl: YT_GMAIL,
  guideUrl: DOC_GMAIL,
  },
  {
    id: 'ex2',
    title: 'Hacer una videollamada',
    desc: 'Conéctate con familiares y amigos por video desde tu computador o teléfono.',
    level: 'Intermedio',
    time: '20 min',
  img: TH_VIDEO,
    videoUrl: YT_VIDEO,
  guideUrl: DOC_VIDEO,
  },
  {
    id: 'ex3',
    title: 'Compartir fotos',
    desc: 'Envía y comparte fotografías de forma simple y segura con otras personas.',
    level: 'Avanzado',
    time: '25 min',
  img: TH_FOTOS,
    videoUrl: YT_FOTOS,
  guideUrl: DOC_FOTOS,
  },
];

export default function AprendizajeEjercicios() {
  return (
    <main className="max-w-6xl mx-auto px-6 py-10 space-y-8">
      <header className="rounded-2xl p-6 bg-gradient-to-r from-emerald-500 to-green-600 text-white shadow">
        <h1 className="text-2xl md:text-3xl font-black mb-1">Ejercicios guiados</h1>
        <p className="text-sm/relaxed opacity-90">Aprende con videos y guías descargables. Recomendado avanzar con calma y practicar cada paso.</p>
      </header>

      <section className="grid md:grid-cols-3 gap-6">
        {EXERCISES.map(e => (
          <Card key={e.id} className="p-0 overflow-hidden">
            <div className="h-36 relative">
              <img src={e.img} alt={e.title} className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-black/0" />
              <div className="absolute bottom-2 left-3 right-3 text-white drop-shadow">
                <h3 className="font-semibold text-base">{e.title}</h3>
                <div className="mt-1 flex items-center gap-2 text-[11px] opacity-90">
                  <Chip>{e.level}</Chip>
                  <Chip>{e.time}</Chip>
                </div>
              </div>
            </div>
            <div className="p-4">
              <p className="text-sm text-slate-700 min-h-[48px]">{e.desc}</p>
              <div className="mt-4 grid grid-cols-2 gap-2">
                <a href={e.videoUrl} target="_blank" rel="noopener noreferrer" className="col-span-1">
                  <Button className="w-full" variant="secondary">Ver video ▶️</Button>
                </a>
                <a href={e.guideUrl || undefined} target="_blank" rel="noopener noreferrer" className="col-span-1">
                  <Button className="w-full disabled:opacity-50 disabled:cursor-not-allowed" disabled={!e.guideUrl}>Abrir guía 📄</Button>
                </a>
              </div>
            </div>
          </Card>
        ))}
      </section>

    </main>
  );
}

function Chip({ children }: { children: React.ReactNode }) {
  return <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-white/20 backdrop-blur text-white text-[11px] ring-1 ring-white/30">{children}</span>;
}

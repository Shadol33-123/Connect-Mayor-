import React from 'react';
import { Card } from '@/components/ui/Card';

const TEAM = [
  { name: 'Luckas Asencio', role: 'Estudiante — Universidad Mayor' },
  { name: 'Matias Sandoval', role: 'Estudiante — Universidad Mayor' },
  { name: 'Renato Bastias', role: 'Estudiante — Universidad Mayor' },
  { name: 'Juan Jara', role: 'Estudiante — Universidad Mayor' },
];

export default function EmpresaAbout() {
  return (
    <main className="max-w-6xl mx-auto px-6 py-10 space-y-6">
      <section>
        <h1 className="text-2xl md:text-3xl font-black mb-2">Quiénes somos</h1>
        <p className="text-sm text-slate-700">
          Somos cuatro integrantes y estudiantes de la Universidad Mayor: Luckas Asencio, Matias Sandoval, Renato Bastias y Juan Jara. 
          Este es un proyecto de Arquitectura Web, un prototipo que creamos con el objetivo de acercar la tecnología a más personas.
        </p>
      </section>

      <section className="grid md:grid-cols-2 gap-6">
        <Card className="p-6">
          <h2 className="text-lg font-semibold mb-2">Nuestra misión</h2>
          <p className="text-sm text-slate-700">
            Ayudar a los adultos mayores a que no se queden atrás en el tiempo y puedan gozar de la tecnología como nosotros: 
            con herramientas claras, simples y acompañamiento paso a paso.
          </p>
        </Card>
        <Card className="p-6">
          <h2 className="text-lg font-semibold mb-2">Nuestro equipo</h2>
          <ul className="text-sm text-slate-700 space-y-2">
            {TEAM.map((m, i) => <li key={i}><strong>{m.name}</strong> — {m.role}</li>)}
          </ul>
        </Card>
      </section>
    </main>
  );
}

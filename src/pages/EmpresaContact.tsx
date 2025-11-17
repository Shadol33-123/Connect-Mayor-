import React, { useState } from 'react';
import { Card } from '@/components/ui/Card';

export default function EmpresaContact() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  return (
    <main className="max-w-6xl mx-auto px-6 py-10 space-y-6">
      <header>
        <h1 className="text-2xl md:text-3xl font-black mb-2">Contacto</h1>
        <p className="text-sm text-slate-700">Si necesitas ayuda, contáctanos a través del formulario o por correo electrónico.</p>
      </header>

      <section className="grid md:grid-cols-2 gap-6">
        <Card className="p-6">
          <h2 className="text-lg font-semibold mb-3">Envíanos un mensaje</h2>
          <form onSubmit={(e) => { e.preventDefault(); setName(''); setEmail(''); setMessage(''); alert('Mensaje enviado (demo)'); }} className="space-y-3">
            <input className="w-full px-3 py-2 border rounded" placeholder="Tu nombre" value={name} onChange={e=>setName(e.target.value)} />
            <input className="w-full px-3 py-2 border rounded" placeholder="Tu email" value={email} onChange={e=>setEmail(e.target.value)} />
            <textarea className="w-full px-3 py-2 border rounded" placeholder="Mensaje" value={message} onChange={e=>setMessage(e.target.value)} />
            <button className="px-4 py-2 rounded bg-blue-600 text-white">Enviar</button>
          </form>
        </Card>
        <Card className="p-6">
          <h2 className="text-lg font-semibold mb-3">Información de contacto</h2>
          <div className="text-sm text-slate-700 space-y-2">
            <div>Email: <strong><a className="text-blue-700 hover:underline" href="mailto:connect.mayor@outlook.com">connect.mayor@outlook.com</a></strong></div>
            <div>Teléfono: <strong>+56930580543</strong></div>
          </div>
        </Card>
      </section>
    </main>
  );
}

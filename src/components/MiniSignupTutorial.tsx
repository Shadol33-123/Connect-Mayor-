import React from 'react';

type Props = {
  open: boolean;
  onClose: () => void;
};

export default function MiniSignupTutorial({ open, onClose }: Props) {
  if (!open) return null;

  return (
    <div role="dialog" aria-modal="true" aria-label="Cómo crear una cuenta" className="fixed inset-0 z-50">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/50" onClick={onClose} aria-hidden />

      {/* Panel */}
      <div className="absolute inset-0 grid place-items-center p-4">
        <div className="w-full max-w-xl bg-white rounded-2xl shadow-2xl overflow-hidden">
          <div className="px-5 py-4 border-b flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-800">Crear una cuenta (paso a paso)</h2>
            <button onClick={onClose} aria-label="Cerrar" className="w-9 h-9 rounded-lg bg-slate-100 hover:bg-slate-200">✕</button>
          </div>

          <ol className="px-6 py-5 space-y-4 text-slate-700 text-sm leading-relaxed">
            <Step n={1} title="Ir al botón Ingresar">
              Arriba a la derecha, presione el botón <strong>Ingresar</strong>. Se abrirá la pantalla para entrar o registrarse.
            </Step>
            <Step n={2} title="Elegir Crear cuenta">
              En esa pantalla, busque el texto <strong>¿No tienes cuenta?</strong> y presione <strong>Crear cuenta</strong>.
            </Step>
            <Step n={3} title="Escribir su correo y una contraseña">
              Use un correo que usted use con frecuencia. La contraseña debe tener <strong>8 o más caracteres</strong>.
            </Step>
            <Step n={4} title="Revisar su correo">
              Le enviaremos un mensaje para confirmar. Abra su correo y presione el enlace de verificación.
            </Step>
            <Step n={5} title="Completar su perfil">
              Después de confirmar, podrá poner su <strong>nombre</strong> y una <strong>foto</strong> si desea. ¡Listo!
            </Step>
          </ol>

          <div className="px-6 pb-6 flex flex-col sm:flex-row gap-3">
            <a href="/login" className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700 focus:ring-2 focus:ring-blue-400">
              <span>Ir a Ingresar</span>
              <span aria-hidden>→</span>
            </a>
            <button onClick={onClose} className="px-4 py-3 rounded-xl bg-slate-100 text-slate-800 font-semibold hover:bg-slate-200 focus:ring-2 focus:ring-slate-400">Cerrar</button>
          </div>
        </div>
      </div>
    </div>
  );
}

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-3">
      <span className="mt-0.5 w-6 h-6 rounded-full bg-blue-600 text-white text-sm font-bold grid place-items-center" aria-hidden>
        {n}
      </span>
      <div>
        <div className="font-semibold">{title}</div>
        <div className="text-slate-600">{children}</div>
      </div>
    </li>
  );
}

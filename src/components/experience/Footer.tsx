import { useState } from 'react';

export default function Footer() {
  const year = new Date().getFullYear();
  const [email, setEmail] = useState('');
  return (
    <footer className="mt-20 bg-slate-950 text-slate-200">
      <div className="max-w-6xl mx-auto px-6 py-14">
        <div className="grid lg:grid-cols-6 gap-10">
          {/* Brand */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center gap-3">
              <img src="/logo.svg" alt="Logo" className="w-10 h-10 rounded-full ring-2 ring-blue-400/30 bg-slate-900" />
              <span className="text-xl font-bold">Connect! Mayor</span>
            </div>
            <p className="text-sm leading-relaxed text-slate-400">Aprender tecnología puede ser simple y motivador. Ofrecemos rutas guiadas, ejercicios prácticos y un progreso claro para personas mayores y principiantes.</p>
            <div className="flex gap-3 mt-4" aria-label="Redes sociales">
              <Social href="https://x.com/ConnectMayor" label="X (Twitter)">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden>
                  <path d="M18.9 2H21l-4.6 5.3L22 22h-6.8l-3.9-7-4.5 5H3l5-5.7L2 2h6.9l3.5 6.4L18.9 2zm-2.4 18h1.2L8.1 4H6.9l9.6 16z" fill="currentColor"/>
                </svg>
              </Social>
              <Social href="https://www.instagram.com/connect.mayor/" label="Instagram">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden>
                  <path d="M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5zm5 5a5 5 0 1 0 .001 10.001A5 5 0 0 0 12 7zm6.5-.75a1.25 1.25 0 1 0 0 2.5 1.25 1.25 0 0 0 0-2.5z" fill="currentColor"/>
                </svg>
              </Social>
              <Social href="https://www.youtube.com/@ConnectMayor" label="YouTube">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden>
                  <path d="M21.8 8.1s-.2-1.6-.8-2.3c-.8-.9-1.7-.9-2.1-1-2.9-.2-7.25-.2-7.25-.2s-4.34 0-7.25.2c-.4 0-1.3.1-2.1 1-.6.7-.8 2.3-.8 2.3S1.7 9.9 1.7 11.7v.6c0 1.8.4 3.6.4 3.6s.2 1.6.8 2.3c.8.9 1.9.9 2.4 1 1.7.1 7.1.2 7.1.2s4.34 0 7.25-.2c.4 0 1.3-.1 2.1-1 .6-.7.8-2.3.8-2.3s.4-1.8.4-3.6v-.6c0-1.8-.4-3.6-.4-3.6zM10 14.5V8.5l5 3-5 3z" fill="currentColor" />
                </svg>
              </Social>
            </div>
          </div>

          {/* Producto */}
          <FooterGroup title="Producto">
            <FooterLink to="/lessons">Lecciones</FooterLink>
            <FooterLink to="/profile">Perfil</FooterLink>
            <FooterLink to="/progress">Progreso</FooterLink>
            <FooterLink to="/settings">Configuración</FooterLink>
          </FooterGroup>

          {/* Aprendizaje */}
          <FooterGroup title="Aprendizaje">
            <FooterLink to="/exercises">Ejercicios guiados</FooterLink>
            <FooterLink to="/getting-started">Primeros pasos</FooterLink>
            <FooterLink to="/icons">Iconos comunes</FooterLink>
          </FooterGroup>

          {/* Empresa */}
          <FooterGroup title="Empresa">
            <FooterLink to="/about">Quiénes somos</FooterLink>
            <FooterLink to="/contact">Contacto</FooterLink>
          </FooterGroup>

          {/* Newsletter */}
          <div className="lg:col-span-2 space-y-4">
            <h3 className="text-sm font-semibold tracking-wide text-slate-100">Mantente informado</h3>
            <p className="text-sm text-slate-400">Recibe consejos y nuevas lecciones. Máx. 1 correo semanal.</p>
            <form
              onSubmit={(e) => { e.preventDefault(); setEmail(''); alert('Suscripción registrada (demo)'); }}
              className="flex flex-col sm:flex-row gap-3"
              aria-label="Formulario de newsletter"
            >
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Tu correo"
                className="flex-1 px-4 py-3 rounded-xl bg-slate-900 border border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                aria-label="Correo electrónico"
              />
              <button type="submit" className="px-5 py-3 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-400">Suscribirme</button>
            </form>
            <p className="text-[11px] text-slate-500">Al suscribirte aceptas nuestras políticas de privacidad.</p>
            <div className="mt-6 space-y-2 text-sm">
              <div className="flex items-center gap-2"><SvgMail /><span><a href="mailto:connect.mayor@outlook.com" className="hover:text-white">connect.mayor@outlook.com</a></span></div>
              <div className="flex items-center gap-2"><SvgPhone /><span>+56930580543</span></div>
            </div>
          </div>
        </div>
      </div>
  <div className="border-t border-slate-800">
        <div className="max-w-6xl mx-auto px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-slate-400">© {year} Connect! Mayor. Todos los derechos reservados.</p>
          <div className="flex items-center gap-6 text-xs">
            <a href="#" className="hover:text-white">Privacidad</a>
            <a href="#" className="hover:text-white">Términos</a>
            <a href="#" className="hover:text-white">Accesibilidad</a>
    <LanguageSelect />
          </div>
        </div>
      </div>
    </footer>
  );
}

function FooterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-3">
      <h3 className="text-sm font-semibold tracking-wide text-slate-100">{title}</h3>
      <ul className="space-y-2 text-sm text-slate-400">{children}</ul>
    </div>
  );
}

function FooterLink({ to, children }: { to: string; children: React.ReactNode }) {
  return (
    <li>
      <a href={to} className="hover:text-white transition-colors">{children}</a>
    </li>
  );
}

function Social({ children, label, href }: { children?: React.ReactNode; label: string; href: string }) {
  return (
    <a
      href={href}
      aria-label={label}
      className="w-10 h-10 rounded-xl bg-slate-900 flex items-center justify-center text-lg hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
    >
      <span aria-hidden>{children}</span>
    </a>
  );
}

function SvgMail() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden>
      <path d="M3 7.5v9A2.5 2.5 0 0 0 5.5 19h13a2.5 2.5 0 0 0 2.5-2.5v-9A2.5 2.5 0 0 0 18.5 5h-13A2.5 2.5 0 0 0 3 7.5z" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M21 7.5l-9 6-9-6" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function SvgPhone() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden>
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2A19 19 0 0 1 3 5.18 2 2 0 0 1 5 3h3a2 2 0 0 1 2 1.72c.12.94.38 1.86.76 2.72a2 2 0 0 1-.45 2.11L9.91 10.09a13 13 0 0 0 4 4l1.53-1.53a2 2 0 0 1 2.11-.45c.86.38 1.78.64 2.72.76A2 2 0 0 1 22 16.92z" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function LanguageSelect() {
  return (
    <label className="inline-flex items-center gap-2 text-slate-400">
      <span className="sr-only">Idioma</span>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden>
        <path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM4 12h16M12 4c1.6 2.5 2.4 5.3 2.4 8 0 2.7-.8 5.5-2.4 8M2 12c2.5-1.6 5.3-2.4 8-2.4 2.7 0 5.5.8 8 2.4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <select className="bg-slate-900 border border-slate-700 rounded-md px-2 py-1 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500">
        <option value="es">ES</option>
        <option value="en">EN</option>
      </select>
    </label>
  );
}
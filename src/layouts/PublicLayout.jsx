import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import Logo from '../components/Logo';
import Icon from '../components/Icon';
import { useAuth } from '../context/AuthContext';

const links = [
  { to: '/', label: 'Home', end: true },
  { to: '/about', label: 'About' },
  { to: '/features', label: 'Features' },
  { to: '/contact', label: 'Contact' },
];

const linkClass = ({ isActive }) =>
  `rounded-lg px-3 py-2 text-sm font-medium transition ${
    isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
  }`;

export default function PublicLayout() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const { user } = useAuth();

  useEffect(() => setOpen(false), [pathname]); // close the mobile menu after navigating

  const cta = user
    ? <Link to="/app" className="btn-primary">Open app <Icon name="arrowRight" className="h-4 w-4" /></Link>
    : (
      <div className="flex gap-2">
        <Link to="/login" className="btn-ghost">Log in</Link>
        <Link to="/signup" className="btn-primary">Sign up</Link>
      </div>
    );

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur">
        <nav className="container-page flex h-16 items-center justify-between">
          <Logo />
          <div className="hidden items-center gap-1 md:flex">
            {links.map((l) => <NavLink key={l.to} to={l.to} end={l.end} className={linkClass}>{l.label}</NavLink>)}
          </div>
          <div className="hidden md:block">{cta}</div>
          <button
            type="button"
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden"
            onClick={() => setOpen((o) => !o)}
            aria-label="Toggle menu"
            aria-expanded={open}
          >
            <Icon name={open ? 'x' : 'menu'} className="h-6 w-6" />
          </button>
        </nav>
        {open && (
          <div className="border-t border-slate-200 bg-white md:hidden">
            <div className="container-page flex flex-col gap-1 py-3">
              {links.map((l) => <NavLink key={l.to} to={l.to} end={l.end} className={linkClass}>{l.label}</NavLink>)}
              <div className="mt-2">{cta}</div>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="bg-slate-900 text-slate-400">
        <div className="container-page grid gap-8 py-12 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2">
            <Logo dark />
            <p className="mt-4 max-w-sm text-sm">
              A browser-based point of sale system that helps small shops and cafés sell faster,
              track stock and understand their business.
            </p>
          </div>
          <div>
            <p className="text-sm font-semibold text-white">Pages</p>
            <ul className="mt-3 space-y-2 text-sm">
              {links.map((l) => <li key={l.to}><Link to={l.to} className="hover:text-white">{l.label}</Link></li>)}
            </ul>
          </div>
          <div>
            <p className="text-sm font-semibold text-white">Try it</p>
            <ul className="mt-3 space-y-2 text-sm">
              <li><Link to="/login" className="hover:text-white">Demo login</Link></li>
              <li><Link to="/app/checkout" className="hover:text-white">Checkout screen</Link></li>
              <li><Link to="/app/products" className="hover:text-white">Inventory</Link></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-slate-800">
          <p className="container-page py-5 text-xs">
            © {new Date().getFullYear()} SwiftPOS · Web project by Mohammad Al Saleh · Phase 1 (front end)
          </p>
        </div>
      </footer>
    </div>
  );
}

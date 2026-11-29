import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import Logo from '../components/Logo';
import Icon from '../components/Icon';
import { useAuth } from '../context/AuthContext';
import { useUi } from '../context/UiContext';
import { resetDb } from '../api/db';

const nav = [
  { to: '/app', label: 'Dashboard', icon: 'dashboard', page: 'dashboard', end: true },
  { to: '/app/checkout', label: 'Checkout', icon: 'cart', page: 'checkout' },
  { to: '/app/sales', label: 'Sales', icon: 'receipt', page: 'sales' },
  { to: '/app/products', label: 'Products', icon: 'box', page: 'products' },
  { to: '/app/purchases', label: 'Purchases', icon: 'truck', page: 'purchases' },
  { to: '/app/users', label: 'Users & roles', icon: 'users', page: 'users' },
];

const linkClass = ({ isActive }) =>
  `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
    isActive ? 'bg-brand-600 text-white' : 'text-slate-300 hover:bg-white/10 hover:text-white'
  }`;

export default function AppLayout() {
  const { user, logout, can } = useAuth();
  const { confirm } = useUi();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);

  useEffect(() => setOpen(false), [pathname]);

  const onLogout = () => {
    logout();
    navigate('/login');
  };

  const onReset = async () => {
    const ok = await confirm({
      title: 'Reset demo data?',
      message: 'All products, sales, purchases and users go back to the original demo data. Your own changes will be lost.',
      confirmText: 'Reset data',
      danger: true,
    });
    if (!ok) return;
    resetDb();
    window.location.assign('/app'); // full reload so every page re-reads the fresh data
  };

  const sidebar = (
    <div className="flex h-full flex-col bg-slate-900">
      <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
        <Logo to="/app" dark />
        <button type="button" className="rounded-lg p-1 text-slate-400 hover:text-white lg:hidden" onClick={() => setOpen(false)} aria-label="Close menu">
          <Icon name="x" />
        </button>
      </div>
      <nav className="flex-1 space-y-1 overflow-y-auto p-3">
        <p className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">Menu</p>
        {nav.filter((n) => can(n.page)).map((n) => (
          <NavLink key={n.to} to={n.to} end={n.end} className={linkClass}>
            <Icon name={n.icon} />
            {n.label}
          </NavLink>
        ))}
        <p className="px-3 pb-1 pt-5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">Website</p>
        <NavLink to="/" className={linkClass}><Icon name="home" />Public site</NavLink>
      </nav>
      <div className="border-t border-white/10 p-4">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-600 text-sm font-bold text-white">
            {user.name.charAt(0)}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-white">{user.name}</p>
            <p className="text-xs capitalize text-slate-400">{user.role}</p>
          </div>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button type="button" onClick={onReset} className="btn btn-sm bg-white/5 text-slate-300 hover:bg-white/10">
            <Icon name="refresh" className="h-4 w-4" /> Reset
          </button>
          <button type="button" onClick={onLogout} className="btn btn-sm bg-white/5 text-slate-300 hover:bg-white/10">
            <Icon name="logout" className="h-4 w-4" /> Log out
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 print:hidden lg:block">{sidebar}</aside>

      {/* Mobile sidebar (slides in) */}
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden print:hidden">
          <div className="absolute inset-0 bg-slate-900/60" onClick={() => setOpen(false)} aria-hidden="true" />
          <aside className="relative h-full w-72 max-w-[85%] shadow-xl">{sidebar}</aside>
        </div>
      )}

      <div className="lg:pl-64 print:pl-0">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white/90 px-4 backdrop-blur print:hidden lg:hidden">
          <button type="button" onClick={() => setOpen(true)} className="rounded-lg p-2 text-slate-600 hover:bg-slate-100" aria-label="Open menu">
            <Icon name="menu" className="h-6 w-6" />
          </button>
          <Logo to="/app" />
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-600 text-sm font-bold text-white">
            {user.name.charAt(0)}
          </span>
        </header>
        <main className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

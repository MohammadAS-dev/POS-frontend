import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import Icon from '../components/Icon';
import { useAuth } from '../context/AuthContext';

const demoAccounts = [
  { role: 'Admin', username: 'Mohammad', password: 'admin123', text: 'Full access: products, purchases, users and reports.' },
  { role: 'Cashier', username: 'cashier', password: 'cashier123', text: 'Checkout, sales history and the dashboard only.' },
];

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to="/app" replace />;

  const signIn = async (u, p) => {
    setError('');
    if (!u.trim() || !p) {
      setError('Enter your username and password.');
      return;
    }
    setLoading(true);
    try {
      const session = await login(u, p);
      const back = location.state?.from;
      navigate(back || (session.role === 'cashier' ? '/app/checkout' : '/app'), { replace: true });
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  return (
    <section className="bg-gradient-to-b from-brand-50/70 to-white">
      <div className="container-page grid items-center gap-10 py-14 lg:grid-cols-2 lg:py-20">
        <div className="hidden lg:block">
          <h1 className="text-4xl font-extrabold text-slate-900">Welcome back to SwiftPOS</h1>
          <p className="mt-4 max-w-md text-lg text-slate-600">
            Log in to open the checkout, manage stock and see today’s numbers.
          </p>
          <ul className="mt-8 space-y-3 text-slate-600">
            {['Ring up sales in seconds', 'Stock updates with every sale', 'Daily reports and best sellers'].map((t) => (
              <li key={t} className="flex items-center gap-3">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-100 text-brand-700"><Icon name="check" className="h-4 w-4" /></span>
                {t}
              </li>
            ))}
          </ul>
        </div>

        <div className="card mx-auto w-full max-w-md p-6 sm:p-8">
          <h2 className="text-2xl font-bold text-slate-900">Log in</h2>
          <p className="mt-1 text-sm text-slate-500">Use your staff account, or one of the demo accounts below.</p>

          <form
            className="mt-6 space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              signIn(username, password);
            }}
            noValidate
          >
            <div>
              <label htmlFor="username" className="label">Username</label>
              <input id="username" className="input" value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" />
            </div>
            <div>
              <label htmlFor="password" className="label">Password</label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  className="input pr-10"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 hover:text-slate-600"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  <Icon name="eye" className="h-4 w-4" />
                </button>
              </div>
            </div>
            {error && <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700" role="alert">{error}</p>}
            <button type="submit" className="btn-primary w-full py-2.5" disabled={loading}>
              {loading ? 'Logging in…' : 'Log in'}
            </button>
          </form>

          <div className="mt-6 border-t border-slate-200 pt-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Demo accounts</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {demoAccounts.map((a) => (
                <button
                  key={a.role}
                  type="button"
                  disabled={loading}
                  onClick={() => signIn(a.username, a.password)}
                  className="rounded-xl border border-slate-200 p-3 text-left transition hover:border-brand-300 hover:bg-brand-50"
                >
                  <p className="text-sm font-semibold text-slate-900">{a.role}</p>
                  <p className="mt-0.5 font-mono text-xs text-slate-500">{a.username} / {a.password}</p>
                  <p className="mt-1 text-xs text-slate-500">{a.text}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

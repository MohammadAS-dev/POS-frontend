import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import Icon from '../components/Icon';
import PasswordInput from '../components/PasswordInput';
import { signup } from '../api/auth';
import { useAuth } from '../context/AuthContext';

// The API checks the same rules again.
function validate(form) {
  if (!form.name.trim()) return 'Enter your full name.';
  if (!/^[a-z0-9_.]{3,20}$/i.test(form.username.trim())) return 'Username: 3-20 letters, numbers, dots or underscores.';
  if (form.password.length < 6) return 'Password must be at least 6 characters.';
  if (form.password !== form.confirm) return 'The two passwords are not the same.';
  return '';
}

export default function Signup() {
  const { user } = useAuth();
  const [form, setForm] = useState({ name: '', username: '', password: '', confirm: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  if (user) return <Navigate to="/app" replace />;

  const field = (name) => ({
    id: name,
    value: form[name],
    onChange: (e) => setForm((f) => ({ ...f, [name]: e.target.value })),
  });

  const onSubmit = async (e) => {
    e.preventDefault();
    const problem = validate(form);
    setError(problem);
    if (problem) return;
    setLoading(true);
    try {
      await signup({ name: form.name, username: form.username, password: form.password });
      setDone(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="bg-gradient-to-b from-brand-50/70 to-white">
      <div className="container-page py-14 lg:py-20">
        <div className="card mx-auto w-full max-w-md p-6 sm:p-8">
          {done ? (
            <div className="text-center" role="status">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                <Icon name="check" />
              </span>
              <h1 className="mt-4 text-2xl font-bold text-slate-900">Account created</h1>
              <p className="mt-2 text-sm text-slate-500">
                An admin must approve it first. After that, log in as <span className="font-semibold text-slate-700">{form.username.trim()}</span>.
              </p>
              <Link to="/login" className="btn-primary mt-6">Go to login</Link>
            </div>
          ) : (
            <>
              <h1 className="text-2xl font-bold text-slate-900">Create an account</h1>
              <p className="mt-1 text-sm text-slate-500">For shop staff. An admin approves each new account.</p>

              <form className="mt-6 space-y-4" onSubmit={onSubmit} noValidate>
                <div>
                  <label htmlFor="name" className="label">Full name</label>
                  <input {...field('name')} className="input" maxLength={100} autoComplete="name" />
                </div>
                <div>
                  <label htmlFor="username" className="label">Username</label>
                  <input {...field('username')} className="input" maxLength={20} autoComplete="username" autoCapitalize="none" />
                </div>
                <div>
                  <label htmlFor="password" className="label">Password</label>
                  <PasswordInput {...field('password')} autoComplete="new-password" placeholder="At least 6 characters" />
                </div>
                <div>
                  <label htmlFor="confirm" className="label">Repeat password</label>
                  <PasswordInput {...field('confirm')} autoComplete="new-password" />
                </div>
                {error && <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700" role="alert">{error}</p>}
                <button type="submit" className="btn-primary w-full py-2.5" disabled={loading}>
                  {loading ? 'Creating account…' : 'Sign up'}
                </button>
              </form>

              <p className="mt-6 text-center text-sm text-slate-500">
                Already have an account? <Link to="/login" className="font-semibold text-brand-600 hover:underline">Log in</Link>
              </p>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

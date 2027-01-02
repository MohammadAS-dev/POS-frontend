import { useState } from 'react';
import PasswordInput from '../../components/PasswordInput';
import { PageHeader } from '../../components/ui';
import { changePassword } from '../../api/auth';
import { useAuth } from '../../context/AuthContext';
import { useUi } from '../../context/UiContext';

const FormError = ({ message }) =>
  message ? <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700" role="alert">{message}</p> : null;

function ProfileForm() {
  const { user, updateProfile } = useAuth();
  const { toast } = useUi();
  const [name, setName] = useState(user.name);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await updateProfile({ name });
      toast('Profile saved.');
    } catch (err) {
      setError(err.message);
    }
    setSaving(false);
  };

  return (
    <form onSubmit={submit} className="card space-y-4 p-6" noValidate>
      <h2 className="text-lg font-bold text-slate-900">Profile</h2>
      <div>
        <label htmlFor="st-name" className="label">Full name</label>
        <input id="st-name" className="input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
      </div>
      <dl className="grid grid-cols-2 gap-4 text-sm">
        <div><dt className="text-slate-500">Username</dt><dd className="mt-1 font-mono">{user.username}</dd></div>
        <div><dt className="text-slate-500">Role</dt><dd className="mt-1 capitalize">{user.role}</dd></div>
      </dl>
      <FormError message={error} />
      <button type="submit" className="btn-primary" disabled={saving || name.trim() === user.name}>{saving ? 'Saving…' : 'Save profile'}</button>
    </form>
  );
}

const EMPTY = { current: '', next: '', repeat: '' };

function PasswordForm() {
  const { user } = useAuth();
  const { toast } = useUi();
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const set = (f) => (e) => setForm((s) => ({ ...s, [f]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    if (form.next !== form.repeat) {
      setError('The new passwords do not match.');
      return;
    }
    setError('');
    setSaving(true);
    try {
      await changePassword(form.current, form.next);
      setForm(EMPTY);
      toast('Password changed.');
    } catch (err) {
      setError(err.message);
    }
    setSaving(false);
  };

  return (
    <form onSubmit={submit} className="card space-y-4 p-6" noValidate>
      <h2 className="text-lg font-bold text-slate-900">Change password</h2>
      {/* Hidden: tells password managers which account this is */}
      <input type="text" value={user.username} autoComplete="username" readOnly hidden />
      <div>
        <label htmlFor="st-current" className="label">Current password</label>
        <PasswordInput id="st-current" value={form.current} onChange={set('current')} autoComplete="current-password" />
      </div>
      <div>
        <label htmlFor="st-next" className="label">New password</label>
        <PasswordInput id="st-next" value={form.next} onChange={set('next')} placeholder="At least 6 characters" autoComplete="new-password" />
      </div>
      <div>
        <label htmlFor="st-repeat" className="label">Repeat new password</label>
        <PasswordInput id="st-repeat" value={form.repeat} onChange={set('repeat')} autoComplete="new-password" />
      </div>
      <FormError message={error} />
      <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Change password'}</button>
    </form>
  );
}

export default function Settings() {
  return (
    <>
      <PageHeader title="Settings" subtitle="Your own account details and password." />
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <ProfileForm />
        <PasswordForm />
      </div>
    </>
  );
}

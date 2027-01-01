import { useState } from 'react';
import Icon from '../../components/Icon';
import Modal from '../../components/Modal';
import { PageHeader, Loading, LoadError } from '../../components/ui';
import { listUsers, createUser, updateUser, deleteUser } from '../../api/users';
import { useAuth, ROLE_ACCESS } from '../../context/AuthContext';
import { useUi } from '../../context/UiContext';
import useData from '../../hooks/useData';

const pageLabels = {
  dashboard: 'Dashboard', checkout: 'Checkout', sales: 'Sales', products: 'Products', purchases: 'Purchases', users: 'Users & roles',
};

function UserForm({ onSubmit, onCancel }) {
  const [form, setForm] = useState({ name: '', username: '', password: '', role: 'cashier' });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const set = (f) => (e) => setForm((s) => ({ ...s, [f]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await onSubmit(form);
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <div>
        <label htmlFor="uf-name" className="label">Full name</label>
        <input id="uf-name" className="input" value={form.name} onChange={set('name')} autoFocus />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label htmlFor="uf-user" className="label">Username</label>
          <input id="uf-user" className="input" value={form.username} onChange={set('username')} autoComplete="off" />
        </div>
        <div>
          <label htmlFor="uf-pass" className="label">Password</label>
          <input id="uf-pass" type="password" className="input" value={form.password} onChange={set('password')} autoComplete="new-password" />
        </div>
      </div>
      <div>
        <p className="label">Role</p>
        <div className="grid grid-cols-2 gap-2">
          {['cashier', 'admin'].map((r) => (
            <button key={r} type="button" onClick={() => setForm((s) => ({ ...s, role: r }))} className={`rounded-lg border-2 p-3 text-left text-sm ${form.role === r ? 'border-brand-600 bg-brand-50' : 'border-slate-200'}`}>
              <span className="font-semibold capitalize">{r}</span>
              <span className="block text-xs text-slate-500">{ROLE_ACCESS[r].length} pages</span>
            </button>
          ))}
        </div>
      </div>
      {error && <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700" role="alert">{error}</p>}
      <div className="flex justify-end gap-2">
        <button type="button" className="btn-outline" onClick={onCancel}>Cancel</button>
        <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Create user'}</button>
      </div>
    </form>
  );
}

export default function Users() {
  const { user: me } = useAuth();
  const { toast, confirm } = useUi();
  const { data: users, error, reload } = useData(listUsers);
  const [adding, setAdding] = useState(false);
  const [resetFor, setResetFor] = useState(null);
  const [newPassword, setNewPassword] = useState('');

  const change = async (u, changes, message) => {
    try {
      await updateUser(u.id, changes);
      toast(message);
    } catch (err) {
      toast(err.message, 'error');
    }
    reload();
  };

  const remove = async (u) => {
    const ok = await confirm({
      title: `Delete ${u.name}?`,
      message: u.approved ? 'The account is removed for good. Staff with past sales cannot be deleted, only disabled.' : 'This signup is refused and the account is removed.',
      confirmText: 'Delete',
      danger: true,
    });
    if (!ok) return;
    try {
      await deleteUser(u.id);
      toast('User deleted.');
    } catch (err) {
      toast(err.message, 'error');
    }
    reload();
  };

  const savePassword = async (e) => {
    e.preventDefault();
    try {
      await updateUser(resetFor.id, { password: newPassword });
      toast(`Password changed for ${resetFor.name}.`);
      setResetFor(null);
      setNewPassword('');
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  return (
    <>
      <PageHeader
        title="Users & roles"
        subtitle="Add staff accounts and choose what each person can open."
        actions={<button type="button" className="btn-primary" onClick={() => setAdding(true)}><Icon name="plus" className="h-4 w-4" />Add user</button>}
      />

      <div className="card">
        {error ? <LoadError message={error.message} onRetry={reload} /> : !users ? <Loading /> : (
          <div className="overflow-x-auto">
            <table className="table">
              <thead><tr><th>Name</th><th>Username</th><th>Role</th><th>Status</th><th className="text-right">Actions</th></tr></thead>
              <tbody>
                {users.map((u) => {
                  const self = u.id === me.id;
                  return (
                    <tr key={u.id}>
                      <td>
                        <div className="flex items-center gap-3">
                          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-100 text-sm font-bold text-brand-700">{u.name.charAt(0)}</span>
                          <span className="font-medium">{u.name}{self && <span className="ml-1 text-xs text-slate-400">(you)</span>}</span>
                        </div>
                      </td>
                      <td className="font-mono text-xs">{u.username}</td>
                      <td>
                        <select
                          className="input w-28 py-1"
                          value={u.role}
                          disabled={self}
                          onChange={(e) => change(u, { role: e.target.value }, `${u.name} is now ${e.target.value}.`)}
                          aria-label={`Role of ${u.name}`}
                        >
                          <option value="cashier">Cashier</option>
                          <option value="admin">Admin</option>
                        </select>
                      </td>
                      <td>
                        {!u.approved ? <span className="badge bg-amber-100 text-amber-700">Waiting</span> : <button
                          type="button"
                          disabled={self}
                          onClick={() => change(u, { active: !u.active }, u.active ? `${u.name} disabled.` : `${u.name} enabled.`)}
                          className={`badge ${u.active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'} disabled:cursor-not-allowed`}
                          title={self ? 'You cannot disable yourself' : 'Click to change'}
                        >
                          {u.active ? 'Active' : 'Disabled'}
                        </button>}
                      </td>
                      <td className="text-right">
                        {!u.approved && (
                          <button type="button" className="btn-primary btn-sm" onClick={() => change(u, { approved: true }, `${u.name} can now log in.`)}><Icon name="check" className="h-4 w-4" />Approve</button>
                        )}
                        <button type="button" className="btn-ghost btn-sm" onClick={() => setResetFor(u)}><Icon name="lock" className="h-4 w-4" />Password</button>
                        {!self && (
                          <button type="button" className="rounded-lg p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600" onClick={() => remove(u)} aria-label={`Delete ${u.name}`}>
                            <Icon name="trash" className="h-4 w-4" />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <h2 className="mb-3 mt-8 text-lg font-bold text-slate-900">Role permissions</h2>
      <div className="card overflow-x-auto">
        <table className="table">
          <thead><tr><th>Page</th><th className="text-center">Admin</th><th className="text-center">Cashier</th></tr></thead>
          <tbody>
            {Object.entries(pageLabels).map(([page, label]) => (
              <tr key={page}>
                <td className="font-medium">{label}</td>
                {['admin', 'cashier'].map((role) => (
                  <td key={role} className="text-center">
                    {ROLE_ACCESS[role].includes(page)
                      ? <Icon name="check" className="mx-auto h-5 w-5 text-emerald-600" />
                      : <Icon name="x" className="mx-auto h-5 w-5 text-slate-300" />}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={adding} onClose={() => setAdding(false)} title="Add user" size="sm">
        {adding && (
          <UserForm
            onCancel={() => setAdding(false)}
            onSubmit={async (form) => {
              const u = await createUser(form);
              toast(`${u.name} can now log in as ${u.username}.`);
              setAdding(false);
              reload();
            }}
          />
        )}
      </Modal>

      <Modal open={Boolean(resetFor)} onClose={() => setResetFor(null)} title={`New password for ${resetFor?.name}`} size="sm">
        <form onSubmit={savePassword} className="space-y-4">
          <input type="password" className="input" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="At least 6 characters" autoFocus autoComplete="new-password" aria-label="New password" />
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-outline" onClick={() => setResetFor(null)}>Cancel</button>
            <button type="submit" className="btn-primary">Save password</button>
          </div>
        </form>
      </Modal>
    </>
  );
}

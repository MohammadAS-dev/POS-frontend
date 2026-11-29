import { getDb, saveDb, respond, fail, nextId } from './db';

const publicUser = ({ password, ...user }) => user;

export const listUsers = () => respond(getDb().users.map(publicUser));

export function createUser(data) {
  const db = getDb();
  if (!data.name?.trim()) return fail('Name is required.');
  if (!/^[a-z0-9_.]{3,20}$/i.test(data.username || '')) {
    return fail('Username: 3-20 letters, numbers, dots or underscores.');
  }
  if (db.users.some((u) => u.username.toLowerCase() === data.username.toLowerCase())) {
    return fail('This username is taken.');
  }
  if ((data.password || '').length < 6) return fail('Password must be at least 6 characters.');
  const user = {
    id: `u${nextId('user')}`,
    name: data.name.trim(),
    username: data.username.trim(),
    password: data.password,
    role: data.role === 'admin' ? 'admin' : 'cashier',
    active: true,
  };
  db.users.push(user);
  saveDb();
  return respond(publicUser(user));
}

export function updateUser(id, changes) {
  const user = getDb().users.find((u) => u.id === id);
  if (!user) return fail('User not found.');
  if (changes.password !== undefined && changes.password.length < 6) {
    return fail('Password must be at least 6 characters.');
  }
  Object.assign(user, changes);
  saveDb();
  return respond(publicUser(user));
}

export function deleteUser(id) {
  const db = getDb();
  db.users = db.users.filter((u) => u.id !== id);
  saveDb();
  return respond(true);
}

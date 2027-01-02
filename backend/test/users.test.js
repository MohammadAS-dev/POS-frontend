// Runs against the local database and removes every account it adds.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { pool } from '../src/db.js';
import { createToken } from '../src/middleware/auth.js';
import { startApi } from '../testing/helpers.js';

const password = 'test-password';
let api;
let prefix;
let count = 0;
const saleIds = [];

const nextName = () => {
  count += 1;
  return `${prefix}_${count}`;
};
const login = (username, pass = password) => api.call(null, 'POST', '/auth/login', { username, password: pass });
const change = (id, body, role = 'admin') => api.call(role, 'PATCH', `/users/${id}`, body);
const create = async (body) => {
  const { status, data } = await api.call('admin', 'POST', '/users', { name: 'Test Person', username: nextName(), password, ...body });
  assert.equal(status, 201, JSON.stringify(data));
  return data;
};

before(async () => {
  api = await startApi();
  prefix = `u${api.tag.slice(1, 15)}`; // short enough for a 20-character username
});

after(async () => {
  if (!api) return;
  if (saleIds.length) await pool.query('DELETE FROM sales WHERE id IN (?)', [saleIds]);
  await pool.execute('DELETE FROM users WHERE LEFT(username, ?) = ?', [prefix.length, prefix]);
  await api.stop();
});

test('only admins can use it', async () => {
  const requests = [['GET', '/users'], ['GET', `/users/${api.ids.admin}`], ['POST', '/users', {}], ['PATCH', `/users/${api.ids.cashier}`, { role: 'admin' }], ['DELETE', `/users/${api.ids.admin}`]];
  for (const [method, path, body] of requests) {
    assert.equal((await api.call(null, method, path, body)).status, 401);
    assert.equal((await api.call('cashier', method, path, body)).status, 403);
  }
});

test('an admin adds a user who can log in at once, and no hash is shown', async () => {
  const user = await create();
  assert.deepEqual(Object.keys(user).sort(), ['active', 'approved', 'createdAt', 'id', 'name', 'role', 'username']);
  assert.equal(user.role, 'cashier');
  assert.equal((await login(user.username)).status, 200);

  const list = await api.call('admin', 'GET', '/users');
  assert.ok(list.data.some((u) => u.id === user.id));
  assert.ok(!JSON.stringify(list.data).includes('$2b$'));
});

test('a signup is listed first, approved, and can then log in', async () => {
  const username = nextName();
  await api.call(null, 'POST', '/auth/signup', { name: 'Waiting', username, password });
  const { data } = await api.call('admin', 'GET', '/users');
  const user = data.find((u) => u.username === username);
  assert.equal(user.approved, false);
  assert.ok(data.indexOf(user) < data.findIndex((u) => u.approved));

  assert.equal((await change(user.id, { active: true })).status, 409); // must be approved, not just enabled
  const approved = await change(user.id, { approved: true });
  assert.equal(approved.data.approved, true);
  assert.equal(approved.data.active, true);
  assert.equal((await login(username)).status, 200);
});

test('details, role, password and status can be changed', async () => {
  const user = await create();
  const edited = await change(user.id, { name: 'New Name', role: 'admin' });
  assert.equal(edited.data.name, 'New Name');
  assert.equal(edited.data.role, 'admin');
  assert.equal(edited.data.username, user.username); // not sent, so not changed

  await change(user.id, { password: 'another-password' });
  assert.equal((await login(user.username)).status, 401);
  assert.equal((await login(user.username, 'another-password')).status, 200);

  await change(user.id, { active: false });
  assert.equal((await login(user.username, 'another-password')).status, 403);
  await change(user.id, { active: true });
  assert.equal((await login(user.username, 'another-password')).status, 200);
});

test('bad values, taken usernames and unknown users are refused', async () => {
  const user = await create();
  const other = await create();
  for (const body of [{}, { name: '' }, { username: 'a b' }, { role: 'owner' }, { active: 'yes' }, { approved: false }, { password: '123' }]) {
    assert.equal((await change(user.id, body)).status, 400, JSON.stringify(body));
  }
  assert.equal((await change(user.id, { username: other.username.toUpperCase() })).status, 409);
  assert.equal((await api.call('admin', 'POST', '/users', { name: 'Twin', username: user.username, password })).status, 409);
  for (const id of ['0', 'abc', '4294967295']) {
    assert.equal((await api.call('admin', 'GET', `/users/${id}`)).status, 404);
    assert.equal((await change(id, { name: 'X' })).status, 404);
    assert.equal((await api.call('admin', 'DELETE', `/users/${id}`)).status, 404);
  }
});

test('admins cannot lock themselves out', async () => {
  assert.equal((await change(api.ids.admin, { active: false })).status, 409);
  assert.equal((await change(api.ids.admin, { role: 'cashier' })).status, 409);
  assert.equal((await api.call('admin', 'DELETE', `/users/${api.ids.admin}`)).status, 409);
  assert.equal((await change(api.ids.admin, { name: 'Test admin' })).status, 200);
});

test('two admins who disable each other at the same moment cannot both succeed', async () => {
  for (let round = 0; round < 5; round += 1) {
    const [a, b] = [await create({ role: 'admin' }), await create({ role: 'admin' })];
    api.tokens.a = createToken(a.id);
    api.tokens.b = createToken(b.id);
    const results = await Promise.all([change(b.id, { active: false }, 'a'), change(a.id, { active: false }, 'b')]);
    assert.deepEqual(results.map((r) => r.status).sort(), [200, 403]);
  }
});

test('users without history are deleted, users with sales are kept', async () => {
  const user = await create();
  assert.equal((await api.call('admin', 'DELETE', `/users/${user.id}`)).status, 204);
  assert.equal((await api.call('admin', 'GET', `/users/${user.id}`)).status, 404);

  const seller = await create();
  const [sale] = await pool.execute("INSERT INTO sales (user_id, subtotal, total, payment, paid) VALUES (?, 1, 1, 'cash', 1)", [seller.id]);
  saleIds.push(sale.insertId);
  const refused = await api.call('admin', 'DELETE', `/users/${seller.id}`);
  assert.equal(refused.status, 409);
  assert.match(refused.data.message, /Disable it instead/);
  assert.equal((await api.call('admin', 'GET', `/users/${seller.id}`)).status, 200);
});

test('everyone can change their own name, but not their role or username', async () => {
  const user = await create();
  api.tokens.self = createToken(user.id);
  const { status, data } = await api.call('self', 'PATCH', '/auth/me', { name: ' New Name ', role: 'admin', username: 'other' });
  assert.equal(status, 200);
  assert.deepEqual(data.user, { id: user.id, name: 'New Name', username: user.username, role: 'cashier' });
  assert.deepEqual((await api.call('self', 'GET', '/auth/me')).data.user, data.user);
  assert.equal((await api.call('self', 'PATCH', '/auth/me', { name: ' ' })).status, 400);
  assert.equal((await api.call(null, 'PATCH', '/auth/me', { name: 'X' })).status, 401);
});

test('changing your own password needs the current one', async () => {
  const user = await create();
  api.tokens.self = createToken(user.id);
  const set = (currentPassword, newPassword) => api.call('self', 'POST', '/auth/password', { currentPassword, newPassword });

  assert.equal((await api.call(null, 'POST', '/auth/password', {})).status, 401);
  assert.equal((await set(undefined, 'new-password')).status, 400);
  assert.equal((await set(password, '123')).status, 400);
  assert.equal((await set('wrong', 'new-password')).status, 400);
  assert.equal((await set(password, 'new-password')).status, 204);
  assert.equal((await login(user.username)).status, 401);
  assert.equal((await login(user.username, 'new-password')).status, 200);

  for (let i = 0; i < 3; i += 1) assert.equal((await set('wrong', 'other-password')).status, 400);
  assert.equal((await set('wrong', 'other-password')).status, 429);
  assert.equal((await set('new-password', 'other-password')).status, 429); // blocked, even if right
});

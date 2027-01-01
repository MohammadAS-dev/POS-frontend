// Runs against the local database and removes every account it adds.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { pool } from '../src/db.js';
import { startApi } from '../testing/helpers.js';

const password = 'test-password';
let api;
let prefix;

const signup = (body) => api.call(null, 'POST', '/auth/signup', body);
const login = (username) => api.call(null, 'POST', '/auth/login', { username, password });
const find = async (username) => {
  const [[user]] = await pool.execute('SELECT * FROM users WHERE username = ?', [username]);
  return user;
};

before(async () => {
  api = await startApi();
  prefix = `s${api.tag.slice(1, 15)}`; // short enough for a 20-character username
});

after(async () => {
  if (!api) return;
  await pool.execute('DELETE FROM users WHERE LEFT(username, ?) = ?', [prefix.length, prefix]);
  await api.stop();
});

test('a new account is a waiting cashier with a hashed password', async () => {
  const username = `${prefix}_a`;
  const { status, data } = await signup({ name: ' New Person ', username: ` ${username} `, password, role: 'admin', active: true, approved: true });
  assert.equal(status, 201);
  assert.deepEqual(Object.keys(data), ['message']); // no token

  const user = await find(username);
  assert.equal(user.name, 'New Person');
  assert.equal(user.role, 'cashier'); // asking for admin changes nothing
  assert.equal(user.active, 0);
  assert.equal(user.approved, 0);
  assert.match(user.password_hash, /^\$2b\$10\$/);
});

test('login works only after approval', async () => {
  const username = `${prefix}_b`;
  await signup({ name: 'Waiting', username, password });
  const waiting = await login(username);
  assert.equal(waiting.status, 403);
  assert.match(waiting.data.message, /waiting for an admin/);

  await pool.execute('UPDATE users SET approved = 1, active = 1 WHERE username = ?', [username]);
  assert.equal((await login(username)).status, 200);

  await pool.execute('UPDATE users SET active = 0 WHERE username = ?', [username]);
  assert.match((await login(username)).data.message, /disabled/);
});

test('a username can be used once, also at the same moment', async () => {
  const username = `${prefix}_c`;
  const results = await Promise.all([username, username.toUpperCase()].map((u) => signup({ name: 'Twin', username: u, password })));
  assert.deepEqual(results.map((r) => r.status).sort(), [201, 409]);
});

test('bad values are refused', async () => {
  const good = { name: 'Bad', username: `${prefix}_d`, password };
  for (const change of [{ name: ' ' }, { username: 'ab' }, { username: 'has space' }, { username: undefined }, { password: '12345' }, { password: 123456 }, { password: 'x'.repeat(73) }]) {
    assert.equal((await signup({ ...good, ...change })).status, 400, JSON.stringify(change));
  }
  assert.equal(await find(good.username), undefined);
});

// Keep last: it uses up the limit.
test('one address cannot create endless accounts', async () => {
  const results = await Promise.all(Array.from({ length: 21 }, () => signup({})));
  assert.ok(results.some((r) => r.status === 429));
});

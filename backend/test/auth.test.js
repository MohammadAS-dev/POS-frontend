// Runs against the local database. It adds one temporary user and removes it at the end.
import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import bcrypt from 'bcryptjs';
import express from 'express';
import jwt from 'jsonwebtoken';
import { createApp } from '../src/app.js';
import { config } from '../src/config.js';
import { pool } from '../src/db.js';
import { errorHandler } from '../src/errors.js';
import { createToken, requireAdmin, requireAuth } from '../src/middleware/auth.js';

const username = `test_${Date.now().toString(36)}`;
const password = 'test-password';
let userId;
let server;
let base;

const listen = (app) => new Promise((resolve) => {
  const s = app.listen(0, '127.0.0.1', () => resolve(s));
});
const urlOf = (s) => `http://127.0.0.1:${s.address().port}`;
const close = (s) => new Promise((resolve) => {
  s.close(resolve);
  s.closeAllConnections();
});

async function call(path, { token, body, raw } = {}) {
  const res = await fetch(base + path, {
    method: body || raw ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: raw ?? (body && JSON.stringify(body)),
  });
  return { status: res.status, data: await res.json() };
}
const login = (body) => call('/api/auth/login', { body });
const me = (token) => call('/api/auth/me', { token });

before(async () => {
  const hash = await bcrypt.hash(password, 10);
  const [result] = await pool.execute('INSERT INTO users (name, username, password_hash) VALUES (?, ?, ?)', ['Test User', username, hash]);
  userId = result.insertId;
});

// A new app each time, so failed logins in one test do not lock out the next.
beforeEach(async () => {
  if (server) await close(server);
  server = await listen(createApp());
  base = urlOf(server);
  await pool.execute("UPDATE users SET active = 1, role = 'cashier' WHERE id = ?", [userId]);
});

after(async () => {
  if (server) await close(server);
  if (userId) await pool.execute('DELETE FROM users WHERE id = ?', [userId]);
  await pool.end();
});

test('correct login returns a token that works, and no password hash', async () => {
  const { status, data } = await login({ username: ` ${username.toUpperCase()} `, password });
  assert.equal(status, 200);
  assert.deepEqual(data.user, { id: userId, name: 'Test User', username, role: 'cashier' });
  const again = await me(data.token);
  assert.equal(again.status, 200);
  assert.deepEqual(again.data.user, data.user);
});

test('the health check answers without a login', async () => {
  assert.deepEqual(await call('/api/health'), { status: 200, data: { status: 'ok' } });
});

test('wrong password and unknown username get the same answer', async () => {
  const wrong = await login({ username, password: 'wrong' });
  const unknown = await login({ username: 'nobody_here', password });
  assert.equal(wrong.status, 401);
  assert.deepEqual(wrong, unknown);
});

test('empty, missing or non-text fields are refused', async () => {
  for (const body of [{}, { username }, { username: ' ', password }, { username: { a: 1 }, password: ['x'] }]) {
    assert.equal((await login(body)).status, 400);
  }
  assert.equal((await call('/api/auth/login', { raw: '{broken' })).status, 400);
});

test('SQL in the username does not log anyone in', async () => {
  assert.equal((await login({ username: "' OR '1'='1", password: "' OR '1'='1" })).status, 401);
});

test('missing, forged, unsigned and expired tokens are refused', async () => {
  const forged = jwt.sign({}, 'a-different-secret-that-is-long-enough', { subject: '1' });
  const unsigned = jwt.sign({}, '', { subject: '1', algorithm: 'none' });
  const expired = jwt.sign({}, config.jwtSecret, { subject: String(userId), expiresIn: -1 });
  for (const token of [undefined, 'garbage', forged, unsigned, expired]) {
    assert.equal((await me(token)).status, 401);
  }
});

test('disabling a user blocks login and their existing token', async () => {
  const token = createToken(userId);
  await pool.execute('UPDATE users SET active = 0 WHERE id = ?', [userId]);
  assert.equal((await me(token)).status, 403);
  assert.equal((await login({ username, password })).status, 403);
});

test('admin routes refuse cashiers, and a role change works at once', async () => {
  const app = express();
  app.get('/admin', requireAuth, requireAdmin, (req, res) => res.json({ ok: true }));
  app.use(errorHandler);
  const adminServer = await listen(app);
  const open = () => fetch(`${urlOf(adminServer)}/admin`, { headers: { Authorization: `Bearer ${createToken(userId)}` } });
  try {
    assert.equal((await open()).status, 403);
    await pool.execute("UPDATE users SET role = 'admin' WHERE id = ?", [userId]);
    assert.equal((await open()).status, 200);
  } finally {
    await close(adminServer);
  }
});

const wrong = (name = username) => login({ username: name, password: 'wrong' });

test('the 4th wrong password blocks for 10 minutes, then login opens again', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.now() });
  const minutes = (n) => t.mock.timers.tick(n * 60 * 1000);

  for (let i = 0; i < 3; i += 1) assert.equal((await wrong()).status, 401);
  minutes(5); // the 10 minutes start at the 4th mistake, not the first
  const fourth = await wrong();
  assert.equal(fourth.status, 429);
  assert.equal(fourth.data.message, 'Too many failed logins. Try again in 10 minutes.');

  minutes(9);
  const blocked = await login({ username, password }); // even the right password
  assert.equal(blocked.status, 429);
  assert.equal(blocked.data.message, 'Too many failed logins. Try again in 1 minute.');

  minutes(1);
  for (let i = 0; i < 3; i += 1) assert.equal((await wrong()).status, 401); // 3 new tries
  assert.equal((await login({ username, password })).status, 200);
});

test('a correct login resets the count', async () => {
  for (let round = 0; round < 2; round += 1) {
    for (let i = 0; i < 3; i += 1) assert.equal((await wrong()).status, 401);
    assert.equal((await login({ username, password })).status, 200);
  }
});

test('blocking one username does not block another', async () => {
  for (let i = 0; i < 4; i += 1) await wrong('nobody_here');
  assert.equal((await wrong('nobody_here')).status, 429);
  assert.equal((await login({ username, password })).status, 200);
});

test('many guesses at the same moment do not get around the block', async () => {
  const results = await Promise.all(Array.from({ length: 12 }, () => wrong()));
  assert.equal(results.filter((r) => r.status === 401).length, 3);
  assert.equal(results.filter((r) => r.status === 429).length, 9);
});

test('one address trying many usernames is blocked after 30 failures', async () => {
  const results = await Promise.all(Array.from({ length: 31 }, (_, i) => wrong(`nobody_${i}`)));
  assert.equal(results.filter((r) => r.status === 401).length, 30);
  assert.equal(results.filter((r) => r.status === 429).length, 1);
});

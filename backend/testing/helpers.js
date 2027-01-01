// Shared by the test files: starts the API and creates one temporary admin and cashier.
import { createApp } from '../src/app.js';
import { pool } from '../src/db.js';
import { createToken } from '../src/middleware/auth.js';

export async function startApi() {
  const tag = `t${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  const ids = {};
  const tokens = {};
  for (const role of ['admin', 'cashier']) {
    const [result] = await pool.execute('INSERT INTO users (name, username, password_hash, role) VALUES (?, ?, ?, ?)', [`Test ${role}`, `${tag}_${role[0]}`, 'x', role]);
    ids[role] = result.insertId;
    tokens[role] = createToken(result.insertId);
  }
  const server = await new Promise((resolve) => {
    const s = createApp().listen(0, '127.0.0.1', () => resolve(s));
  });
  const base = `http://127.0.0.1:${server.address().port}/api`;

  return {
    tag, // makes test names and barcodes unique
    ids,
    tokens, // add a token here to make calls as another user
    /** call('admin', 'POST', '/products', {...}) -> { status, data } */
    async call(role, method, path, body) {
      const res = await fetch(base + path, {
        method,
        headers: { 'Content-Type': 'application/json', ...(role && { Authorization: `Bearer ${tokens[role]}` }) },
        body: body && JSON.stringify(body),
      });
      const raw = await res.text();
      return { status: res.status, data: raw ? JSON.parse(raw) : null };
    },
    async stop() {
      await new Promise((resolve) => {
        server.close(resolve);
        server.closeAllConnections();
      });
      await pool.query('DELETE FROM users WHERE id IN (?)', [Object.values(ids)]);
      await pool.end();
    },
  };
}

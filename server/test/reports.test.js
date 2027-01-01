// Runs against the local database and removes everything it adds.
// Its sales are dated 2019, so the demo data and other tests cannot change the totals.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { pool } from '../src/db.js';
import { addDays, shopDay, startOfDay } from '../src/shopDay.js';
import { startApi } from '../testing/helpers.js';

const DAY = '2019-05-10';
const NEXT = '2019-05-11';
let api;
let categoryId;
let tea;
let cake;

const report = async (path, role = 'admin') => {
  const { status, data } = await api.call(role, 'GET', `/reports/${path}`);
  assert.equal(status, 200, JSON.stringify(data));
  return data;
};

before(async () => {
  api = await startApi();
  categoryId = (await api.call('admin', 'POST', '/categories', { name: api.tag })).data.id;
  const add = async (name, price, cost) => (await api.call('admin', 'POST', '/products', { name, sku: `${api.tag}-${name}`, categoryId, price, cost, stock: 100 })).data;
  tea = await add('Tea', 2, 0.5);
  cake = await add('Cake', 3.1, 1.2);

  const sell = async (role, moment, items, changes) => {
    const { status, data } = await api.call(role, 'POST', '/sales', { items: items.map(([p, qty]) => ({ productId: p.id, qty })), payment: 'card', ...changes });
    assert.equal(status, 201, JSON.stringify(data));
    await pool.execute('UPDATE sales SET created_at = ? WHERE id = ?', [moment, data.id]);
    return data;
  };
  const start = startOfDay(DAY).getTime();
  const end = startOfDay(NEXT).getTime();
  await sell('cashier', new Date(start), [[tea, 3], [cake, 1]], { discount: 1, payment: 'cash', paid: 20 }); // 9.10 - 1 = 8.10
  await sell('admin', new Date(end - 1000), [[cake, 2]]); // 6.20, in the last second of the day
  const cancelled = await sell('cashier', new Date(start + 3600000), [[tea, 50]]);
  await api.call('admin', 'POST', `/sales/${cancelled.id}/void`);
  await sell('cashier', new Date(end), [[tea, 1]]); // 2.00, the next day

  // Later price and cost changes must not rewrite old profit.
  await api.call('admin', 'PUT', `/products/${tea.id}`, { ...tea, cost: 1.9, price: 9 });
});

after(async () => {
  if (!api) return;
  await pool.query('DELETE FROM sales WHERE user_id IN (?)', [Object.values(api.ids)]);
  await pool.execute('DELETE FROM products WHERE category_id = ?', [categoryId]);
  await pool.execute('DELETE FROM categories WHERE id = ?', [categoryId]);
  await pool.execute('DELETE FROM messages WHERE name LIKE ?', [`${api.tag}%`]);
  await api.stop();
});

test('reports need a login', async () => {
  for (const path of ['daily', 'revenue', 'best-sellers']) assert.equal((await api.call(null, 'GET', `/reports/${path}`)).status, 401);
});

test('the daily report adds up, without void sales', async () => {
  // Cost: 3 x 0.50 + 3 x 1.20 = 5.10
  assert.deepEqual(await report(`daily?day=${DAY}`), { day: DAY, count: 2, items: 6, revenue: 14.3, average: 7.15, cash: 8.1, card: 6.2, profit: 9.2 });
  assert.deepEqual(await report('daily?day=2019-05-09'), { day: '2019-05-09', count: 0, items: 0, revenue: 0, average: 0, cash: 0, card: 0, profit: 0 });
});

test('cashiers do not see the profit, and can ask for their own sales', async () => {
  const all = await report(`daily?day=${DAY}`, 'cashier');
  assert.equal(all.revenue, 14.3);
  assert.ok(!('profit' in all));
  assert.equal((await report(`daily?day=${DAY}&mine=true`, 'cashier')).revenue, 8.1);
  assert.equal((await report(`revenue?from=${DAY}&to=${DAY}&mine=true`, 'cashier'))[0].revenue, 8.1);
  assert.equal((await report(`best-sellers?from=${DAY}&to=${DAY}&mine=true`, 'cashier')).find((p) => p.productId === cake.id).qty, 1);
});

test('revenue has one row per day, also for empty days', async () => {
  assert.deepEqual(await report(`revenue?from=2019-05-09&to=${NEXT}`), [
    { day: '2019-05-09', revenue: 0, count: 0 },
    { day: DAY, revenue: 14.3, count: 2 },
    { day: NEXT, revenue: 2, count: 1 },
  ]);
  const week = await report('revenue');
  assert.equal(week.length, 7);
  assert.equal(week[0].day, addDays(week[6].day, -6));
  assert.equal(week[6].day, shopDay());
});

test('best sellers are ordered by units', async () => {
  const range = `from=${DAY}&to=${NEXT}`;
  assert.deepEqual(await report(`best-sellers?${range}`), [
    { productId: tea.id, name: 'Tea', qty: 4, revenue: 8 },
    { productId: cake.id, name: 'Cake', qty: 3, revenue: 9.3 },
  ]);
  assert.equal((await report(`best-sellers?${range}&limit=1`)).length, 1);
});

test('bad report filters are refused', async () => {
  for (const path of ['daily?day=today', 'revenue?from=2019-13-01', 'best-sellers?limit=0', 'best-sellers?limit=abc', 'best-sellers?limit=51']) {
    assert.equal((await api.call('admin', 'GET', `/reports/${path}`)).status, 400, path);
  }
});

test('anyone can send a message, only admins read and delete them', async () => {
  const good = { name: `${api.tag} Visitor`, email: ' visitor@example.com ', business: '', topic: 'question', message: 'Does it work on a tablet?' };
  for (const change of [{ name: '' }, { email: 'nope' }, { email: undefined }, { topic: 'other' }, { message: 'short' }, { message: 'x'.repeat(5001) }, { business: 'x'.repeat(151) }]) {
    assert.equal((await api.call(null, 'POST', '/messages', { ...good, ...change })).status, 400, JSON.stringify(change));
  }
  assert.equal((await api.call(null, 'POST', '/messages', good)).status, 201);

  assert.equal((await api.call(null, 'GET', '/messages')).status, 401);
  assert.equal((await api.call('cashier', 'GET', '/messages')).status, 403);
  const saved = (await api.call('admin', 'GET', '/messages')).data.find((m) => m.name === good.name);
  assert.equal(saved.email, 'visitor@example.com');
  assert.equal(saved.business, null);
  assert.equal(saved.message, good.message);

  assert.equal((await api.call('cashier', 'DELETE', `/messages/${saved.id}`)).status, 403);
  assert.equal((await api.call('admin', 'DELETE', `/messages/${saved.id}`)).status, 204);
  assert.equal((await api.call('admin', 'DELETE', `/messages/${saved.id}`)).status, 404);
});

// Keep last: it uses up the limit.
test('one address cannot send endless messages', async () => {
  const body = { name: `${api.tag} Spam`, email: 'spam@example.com', message: 'The same message again' };
  const results = await Promise.all(Array.from({ length: 12 }, () => api.call(null, 'POST', '/messages', body)));
  assert.ok(results.filter((r) => r.status === 201).length <= 10);
  assert.ok(results.some((r) => r.status === 429));
});

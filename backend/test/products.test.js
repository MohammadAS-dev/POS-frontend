// Runs against the local database and removes everything it adds.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { pool } from '../src/db.js';
import { startApi } from '../testing/helpers.js';

let api;
let categoryId;
let count = 0;
const saleIds = [];

const sample = (changes) => {
  count += 1;
  return { name: 'Test product', sku: `${api.tag}-${count}`, categoryId, price: '2.50', cost: '1', stock: '10', lowStock: '3', icon: '🧪', ...changes };
};
const create = async (changes) => {
  const { status, data } = await api.call('admin', 'POST', '/products', sample(changes));
  assert.equal(status, 201, JSON.stringify(data));
  return data;
};

before(async () => {
  api = await startApi();
  const { data } = await api.call('admin', 'POST', '/categories', { name: api.tag });
  categoryId = data.id;
});

after(async () => {
  if (!api) return;
  if (saleIds.length) await pool.query('DELETE FROM sales WHERE id IN (?)', [saleIds]);
  await pool.execute('DELETE FROM products WHERE sku LIKE ?', [`${api.tag}%`]);
  await pool.execute('DELETE FROM categories WHERE name LIKE ?', [`${api.tag}%`]);
  await api.stop();
});

test('without a login nothing is shown', async () => {
  assert.equal((await api.call(null, 'GET', '/products')).status, 401);
  assert.equal((await api.call(null, 'GET', '/categories')).status, 401);
});

test('an admin creates and reads a product', async () => {
  const p = await create();
  assert.deepEqual(p, { id: p.id, name: 'Test product', sku: p.sku, categoryId, price: 2.5, cost: 1, stock: 10, lowStock: 3, icon: '🧪' });
  assert.deepEqual((await api.call('admin', 'GET', `/products/${p.id}`)).data, p);
  assert.ok((await api.call('admin', 'GET', '/products')).data.some((x) => x.id === p.id));
});

test('cashiers see products without the cost and cannot change anything', async () => {
  const p = await create();
  const one = await api.call('cashier', 'GET', `/products/${p.id}`);
  assert.equal(one.status, 200);
  assert.ok(!('cost' in one.data));
  assert.ok((await api.call('cashier', 'GET', '/products')).data.every((x) => !('cost' in x)));

  for (const [method, path, body] of [
    ['POST', '/products', sample()],
    ['PUT', `/products/${p.id}`, sample()],
    ['PATCH', `/products/${p.id}/stock`, { change: 5 }],
    ['DELETE', `/products/${p.id}`],
    ['GET', `/products/${p.id}/history`],
    ['POST', '/categories', { name: `${api.tag} no` }],
    ['PUT', `/categories/${categoryId}`, { name: `${api.tag} no` }],
    ['DELETE', `/categories/${categoryId}`],
  ]) assert.equal((await api.call('cashier', method, path, body)).status, 403, `${method} ${path}`);
});

test('bad values are refused with a clear message', async () => {
  for (const changes of [
    { name: ' ' }, { name: 'x'.repeat(101) }, { name: { a: 1 } }, { sku: '' }, { price: 0 }, { price: '0.001' }, { price: 'abc' },
    { price: true }, { price: 1e12 }, { cost: -1 }, { stock: 1.5 }, { stock: -1 }, { lowStock: 'x' }, { categoryId: '' }, { categoryId: 4294967295 },
  ]) {
    const { status, data } = await api.call('admin', 'POST', '/products', sample(changes));
    assert.equal(status, 400, JSON.stringify(changes));
    assert.ok(data.message);
  }
  assert.equal((await api.call('admin', 'POST', '/products')).status, 400);
});

test('two products cannot share a barcode', async () => {
  const a = await create();
  const b = await create();
  assert.equal((await api.call('admin', 'POST', '/products', sample({ sku: a.sku }))).status, 409);
  assert.equal((await api.call('admin', 'PUT', `/products/${b.id}`, { ...b, sku: a.sku })).status, 409);
});

test('editing changes the details but never the stock', async () => {
  const p = await create();
  const { status, data } = await api.call('admin', 'PUT', `/products/${p.id}`, { ...p, name: 'Renamed', price: '3.75', stock: 999 });
  assert.equal(status, 200);
  assert.deepEqual(data, { ...p, name: 'Renamed', price: 3.75 });
  assert.equal((await api.call('admin', 'PUT', `/products/${p.id}`, data)).status, 200); // saving with no change is fine
});

test('stock can be adjusted but not below 0, also at the same moment', async () => {
  const p = await create();
  const adjust = (change) => api.call('admin', 'PATCH', `/products/${p.id}/stock`, { change });
  assert.equal((await adjust(5)).data.stock, 15);
  assert.equal((await adjust('-3')).data.stock, 12);
  assert.equal((await adjust(-13)).status, 409);
  for (const change of [0, 1.5, 'x', '', null, [1]]) assert.equal((await adjust(change)).status, 400);

  const results = await Promise.all(Array.from({ length: 15 }, () => adjust(-1)));
  assert.equal(results.filter((r) => r.status === 200).length, 12);
  assert.equal((await api.call('admin', 'GET', `/products/${p.id}`)).data.stock, 0);
});

test('unknown products answer 404', async () => {
  for (const id of ['999999999', 'p3', '0', '-1', '99999999999999']) {
    assert.equal((await api.call('admin', 'GET', `/products/${id}`)).status, 404);
    assert.equal((await api.call('admin', 'PUT', `/products/${id}`, sample())).status, 404);
    assert.equal((await api.call('admin', 'PATCH', `/products/${id}/stock`, { change: 1 })).status, 404);
    assert.equal((await api.call('admin', 'DELETE', `/products/${id}`)).status, 404);
  }
});

test('history counts completed sales only, and deleting keeps old sales', async () => {
  const p = await create();
  for (const [qty, status] of [[2, 'completed'], [3, 'completed'], [4, 'void']]) {
    const total = qty * 2.5;
    const [sale] = await pool.execute('INSERT INTO sales (user_id, subtotal, total, payment, paid, status) VALUES (?, ?, ?, ?, ?, ?)', [api.ids.cashier, total, total, 'card', total, status]);
    saleIds.push(sale.insertId);
    await pool.execute('INSERT INTO sale_items (sale_id, product_id, name, price, cost, qty) VALUES (?, ?, ?, 2.5, 1, ?)', [sale.insertId, p.id, p.name, qty]);
  }
  const { data } = await api.call('admin', 'GET', `/products/${p.id}/history`);
  assert.equal(data.unitsSold, 5);
  assert.equal(data.revenue, 12.5);
  assert.deepEqual(data.rows.map((r) => r.qty), [3, 2]);
  assert.equal(data.rows[0].invoice, `INV-${String(saleIds[1]).padStart(5, '0')}`);

  assert.equal((await api.call('admin', 'DELETE', `/products/${p.id}`)).status, 204);
  assert.equal((await api.call('admin', 'GET', `/products/${p.id}`)).status, 404);
  assert.ok(!(await api.call('admin', 'GET', '/products')).data.some((x) => x.id === p.id));
  const [[{ n }]] = await pool.execute('SELECT COUNT(*) AS n FROM sale_items WHERE product_id = ?', [p.id]);
  assert.equal(n, 3);
  await create({ sku: p.sku }); // its barcode is free again
});

test('categories can be added, renamed and deleted when empty', async () => {
  const name = `${api.tag} extra`;
  const { status, data } = await api.call('admin', 'POST', '/categories', { name });
  assert.equal(status, 201);
  assert.equal((await api.call('admin', 'POST', '/categories', { name })).status, 409);
  assert.equal((await api.call('admin', 'POST', '/categories', { name: '' })).status, 400);
  assert.equal((await api.call('admin', 'PUT', `/categories/${data.id}`, { name: `${name} 2` })).data.name, `${name} 2`);
  assert.ok((await api.call('cashier', 'GET', '/categories')).data.some((c) => c.id === data.id));

  await create();
  assert.equal((await api.call('admin', 'DELETE', `/categories/${categoryId}`)).status, 409); // has products
  assert.equal((await api.call('admin', 'DELETE', `/categories/${data.id}`)).status, 204);
  assert.equal((await api.call('admin', 'DELETE', `/categories/${data.id}`)).status, 404);
});

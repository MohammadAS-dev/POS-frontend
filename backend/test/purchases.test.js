// Runs against the local database and removes everything it adds.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { pool } from '../src/db.js';
import { startApi } from '../testing/helpers.js';

let api;
let categoryId;
let supplier;
let count = 0;

const addProduct = async (changes) => {
  count += 1;
  const { status, data } = await api.call('admin', 'POST', '/products', { name: `Item ${count}`, sku: `${api.tag}-${count}`, categoryId, price: 5, cost: 1, stock: 10, ...changes });
  assert.equal(status, 201, JSON.stringify(data));
  return data;
};
const get = async (product) => (await api.call('admin', 'GET', `/products/${product.id}`)).data;
const line = (product, qty = 1, cost = 1) => ({ productId: product.id, qty, cost });
const buy = (items, name = supplier) => api.call('admin', 'POST', '/purchases', { supplier: name, items });
const revert = (id) => api.call('admin', 'POST', `/purchases/${id}/revert`);
const suppliers = async () => (await api.call('admin', 'GET', '/suppliers')).data.filter((s) => s.name.startsWith(api.tag));

before(async () => {
  api = await startApi();
  supplier = `${api.tag} Supplies`;
  categoryId = (await api.call('admin', 'POST', '/categories', { name: api.tag })).data.id;
});

after(async () => {
  if (!api) return;
  const users = [Object.values(api.ids)];
  await pool.query('DELETE FROM sales WHERE user_id IN (?)', users);
  await pool.query('DELETE FROM purchases WHERE user_id IN (?)', users);
  await pool.execute('DELETE FROM suppliers WHERE name LIKE ?', [`${api.tag}%`]);
  await pool.execute('DELETE FROM products WHERE category_id = ?', [categoryId]);
  await pool.execute('DELETE FROM categories WHERE id = ?', [categoryId]);
  await api.stop();
});

test('only admins can use purchases and suppliers', async () => {
  for (const [method, path] of [['GET', '/purchases'], ['GET', '/purchases/1'], ['POST', '/purchases'], ['POST', '/purchases/1/revert'], ['GET', '/suppliers'], ['POST', '/suppliers'], ['PUT', '/suppliers/1'], ['DELETE', '/suppliers/1']]) {
    assert.equal((await api.call(null, method, path)).status, 401);
    assert.equal((await api.call('cashier', method, path)).status, 403);
  }
});

test('a purchase raises the stock, updates the cost and adds the supplier once', async () => {
  const a = await addProduct();
  const b = await addProduct();
  const { status, data } = await buy([line(a, '20', '1.25'), line(b, 3, 0.1)]);
  assert.equal(status, 201, JSON.stringify(data));
  assert.match(data.reference, /^PO-\d{4,}$/);
  assert.equal(data.supplier, supplier);
  assert.equal(data.receivedBy, 'Test admin');
  assert.equal(data.total, 25.3);
  assert.equal(data.status, 'received');
  assert.deepEqual(data.items, [{ productId: a.id, name: a.name, cost: 1.25, qty: 20 }, { productId: b.id, name: b.name, cost: 0.1, qty: 3 }]);
  assert.equal((await get(a)).stock, 30);
  assert.equal((await get(a)).cost, 1.25);
  assert.equal((await get(b)).stock, 13);

  await buy([line(a)], ` ${supplier.toUpperCase()} `); // same supplier, typed differently
  assert.equal((await suppliers()).length, 1);

  const list = (await api.call('admin', 'GET', '/purchases')).data;
  assert.deepEqual(list.find((p) => p.id === data.id), data);
  assert.ok(list.findIndex((p) => p.id === data.id) > 0); // the newer one comes first
});

test('a refused purchase changes nothing, not even the suppliers', async () => {
  const good = await addProduct();
  const hidden = await addProduct();
  await api.call('admin', 'DELETE', `/products/${hidden.id}`);
  const unknown = `${api.tag} Unknown`;

  for (const [expected, items] of [
    [400, undefined], [400, []], [400, ['x']], [400, [{ productId: '', qty: 1, cost: 1 }]],
    [400, [line(good, 0)]], [400, [line(good, 1.5)]], [400, [line(good, '')]], [400, [line(good, 1, -1)]], [400, [line(good, 1, '')]],
    [400, [line(good), line(good)]], [400, [line(good, 1000000, 99999999)]],
    [409, [line(good), line(hidden)]], [409, [line(good), { productId: 4294967295, qty: 1, cost: 1 }]],
  ]) {
    const { status, data } = await buy(items, unknown);
    assert.equal(status, expected, JSON.stringify([items, data]));
  }
  assert.equal((await buy([line(good)], ' ')).status, 400);
  assert.equal((await get(good)).stock, 10);
  assert.ok(!(await suppliers()).some((s) => s.name === unknown));
});

test('a purchase is reverted once, and the stock goes down again', async () => {
  const product = await addProduct();
  const { data: purchase } = await buy([line(product, 5)]);
  const results = await Promise.all([1, 2, 3].map(() => revert(purchase.id)));
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 409, 409]);
  assert.equal((await get(product)).stock, 10);
  assert.equal((await api.call('admin', 'GET', `/purchases/${purchase.id}`)).data.status, 'reverted');
});

test('a purchase is not reverted when its goods were sold', async () => {
  const plenty = await addProduct();
  const sold = await addProduct({ stock: 0 });
  const { data: purchase } = await buy([line(plenty, 5), line(sold, 5)]);
  assert.equal((await api.call('cashier', 'POST', '/sales', { items: [line(sold, 2)], payment: 'card' })).status, 201);
  const { status, data } = await revert(purchase.id);
  assert.equal(status, 409);
  assert.match(data.message, /only 3 of/);
  assert.equal((await get(plenty)).stock, 15); // neither product changed
  assert.equal((await get(sold)).stock, 3);
});

test('purchases and sales at the same moment all count', async () => {
  const a = await addProduct({ stock: 50 });
  const b = await addProduct({ stock: 50 });
  const results = await Promise.all(Array.from({ length: 20 }, (_, i) => (i % 2
    ? buy([line(a, 2), line(b, 2)])
    : api.call('cashier', 'POST', '/sales', { items: [line(b), line(a)], payment: 'card' }))));
  assert.ok(results.every((r) => r.status === 201), JSON.stringify(results.map((r) => r.data.message)));
  assert.equal((await get(a)).stock, 60);
  assert.equal((await get(b)).stock, 60);
});

test('suppliers can be added, renamed and deleted when unused', async () => {
  const name = `${api.tag} Extra`;
  const { status, data } = await api.call('admin', 'POST', '/suppliers', { name });
  assert.equal(status, 201);
  assert.equal((await api.call('admin', 'POST', '/suppliers', { name })).status, 409);
  assert.equal((await api.call('admin', 'POST', '/suppliers', { name: '' })).status, 400);
  assert.equal((await api.call('admin', 'PUT', `/suppliers/${data.id}`, { name: `${name} 2` })).data.name, `${name} 2`);
  assert.equal((await api.call('admin', 'DELETE', `/suppliers/${data.id}`)).status, 204);

  await buy([line(await addProduct())]);
  const used = (await suppliers()).find((s) => s.name === supplier);
  assert.equal((await api.call('admin', 'DELETE', `/suppliers/${used.id}`)).status, 409);
});

test('unknown purchases and suppliers answer 404', async () => {
  for (const id of ['0', 'abc', '4294967295']) {
    assert.equal((await api.call('admin', 'GET', `/purchases/${id}`)).status, 404);
    assert.equal((await revert(id)).status, 404);
    assert.equal((await api.call('admin', 'PUT', `/suppliers/${id}`, { name: 'X' })).status, 404);
    assert.equal((await api.call('admin', 'DELETE', `/suppliers/${id}`)).status, 404);
  }
});

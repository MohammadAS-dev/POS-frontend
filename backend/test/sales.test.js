// Runs against the local database and removes everything it adds.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { pool } from '../src/db.js';
import { addDays, shopDay, startOfDay } from '../src/shopDay.js';
import { startApi } from '../testing/helpers.js';

let api;
let categoryId;
let count = 0;

const addProduct = async (changes) => {
  count += 1;
  const { status, data } = await api.call('admin', 'POST', '/products', { name: `Item ${count}`, sku: `${api.tag}-${count}`, categoryId, price: 2.5, cost: 1, stock: 10, ...changes });
  assert.equal(status, 201, JSON.stringify(data));
  return data;
};
const stockOf = async (product) => (await api.call('admin', 'GET', `/products/${product.id}`)).data.stock;
const line = (product, qty = 1) => ({ productId: product.id, qty });
const sell = (items, changes) => api.call('cashier', 'POST', '/sales', { items, payment: 'card', ...changes });
const voidSale = (id, role = 'admin') => api.call(role, 'POST', `/sales/${id}/void`);
const countSales = async () => (await pool.query('SELECT COUNT(*) AS n FROM sales WHERE user_id = ?', [api.ids.cashier]))[0][0].n;

before(async () => {
  api = await startApi();
  categoryId = (await api.call('admin', 'POST', '/categories', { name: api.tag })).data.id;
});

after(async () => {
  if (!api) return;
  await pool.query('DELETE FROM sales WHERE user_id IN (?)', [Object.values(api.ids)]);
  await pool.execute('DELETE FROM products WHERE category_id = ?', [categoryId]);
  await pool.execute('DELETE FROM categories WHERE id = ?', [categoryId]);
  await api.stop();
});

test('without a login nothing works', async () => {
  for (const [method, path] of [['GET', '/sales'], ['GET', '/sales/1'], ['POST', '/sales'], ['POST', '/sales/1/void']]) {
    assert.equal((await api.call(null, method, path)).status, 401);
  }
});

test('a cash sale is calculated, saved and taken from stock', async () => {
  const a = await addProduct({ price: 0.1 });
  const b = await addProduct({ price: 19.99 });
  const { status, data } = await sell([line(a, 3), line(b, 2)], { payment: 'cash', paid: '50', discount: 0.28, total: 40 });
  assert.equal(status, 201, JSON.stringify(data));
  assert.equal(data.subtotal, 40.28);
  assert.equal(data.discount, 0.28);
  assert.equal(data.total, 40);
  assert.equal(data.paid, 50);
  assert.equal(data.change, 10);
  assert.equal(data.status, 'completed');
  assert.equal(data.cashierId, api.ids.cashier);
  assert.equal(data.cashierName, 'Test cashier');
  assert.match(data.invoice, /^INV-\d{5,}$/);
  assert.deepEqual(data.items, [{ productId: a.id, name: a.name, price: 0.1, qty: 3 }, { productId: b.id, name: b.name, price: 19.99, qty: 2 }]);
  assert.equal(await stockOf(a), 7);
  assert.equal(await stockOf(b), 8);

  const [[saved]] = await pool.execute('SELECT cost FROM sale_items WHERE sale_id = ? LIMIT 1', [data.id]);
  assert.equal(saved.cost, 1); // kept for the profit report, but not shown
  assert.deepEqual((await api.call('cashier', 'GET', `/sales/${data.id}`)).data, data);
});

test('names, prices and the cashier come from the server, not the browser', async () => {
  const product = await addProduct();
  const { data } = await sell([{ ...line(product, 2), price: 0.01, name: 'Fake' }, line(product)], { paid: 1, userId: api.ids.admin, subtotal: 0 });
  assert.equal(data.total, 7.5); // the same product twice becomes one line of 3
  assert.equal(data.paid, 7.5); // card: always exact
  assert.equal(data.items.length, 1);
  assert.equal(data.items[0].name, product.name);
  assert.equal(data.cashierId, api.ids.cashier);
});

test('a refused sale changes nothing', async () => {
  const good = await addProduct();
  const low = await addProduct({ stock: 1 });
  const hidden = await addProduct();
  await api.call('admin', 'DELETE', `/products/${hidden.id}`);
  const salesBefore = await countSales();

  const cases = [
    [400, undefined], [400, []], [400, ['x']], [400, [{ productId: 'x', qty: 1 }]],
    [400, [line(good, 0)]], [400, [line(good, -1)]], [400, [line(good, 1.5)]],
    [409, [line(good), line(low, 2)]], [409, [line(good, 6), line(good, 6)]],
    [409, [line(good), line(hidden)]], [409, [line(good), { productId: 4294967295, qty: 1 }]],
    [400, [line(good)], { payment: 'cheque' }], [400, [line(good)], { discount: -1 }], [400, [line(good)], { discount: 2.51 }],
    [400, [line(good)], { payment: 'cash' }], [400, [line(good)], { payment: 'cash', paid: 2.49 }],
    [409, [line(good)], { total: 2 }],
  ];
  for (const [expected, items, changes] of cases) {
    const { status, data } = await sell(items, changes);
    assert.equal(status, expected, JSON.stringify([items, changes, data]));
  }
  assert.equal(await countSales(), salesBefore);
  assert.equal(await stockOf(good), 10);
  assert.equal(await stockOf(low), 1);
});

test('many sales at the same moment never sell more than the stock', async () => {
  const a = await addProduct({ stock: 5 });
  const b = await addProduct({ stock: 100 });
  // Half list the products in the opposite order, which could make them wait for each other.
  const results = await Promise.all(Array.from({ length: 16 }, (_, i) => sell(i % 2 ? [line(a), line(b)] : [line(b), line(a)])));
  assert.equal(results.filter((r) => r.status === 201).length, 5);
  assert.equal(results.filter((r) => r.status === 409).length, 11);
  assert.equal(await stockOf(a), 0);
  assert.equal(await stockOf(b), 95);
});

test('only an admin can void, only once, and the stock comes back', async () => {
  const product = await addProduct();
  const { data: sale } = await sell([line(product, 4)]);
  assert.equal((await voidSale(sale.id, 'cashier')).status, 403);
  assert.equal(await stockOf(product), 6);

  const results = await Promise.all([1, 2, 3].map(() => voidSale(sale.id)));
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 409, 409]);
  assert.equal(results.find((r) => r.status === 200).data.status, 'void');
  assert.equal(await stockOf(product), 10);
  assert.equal((await api.call('cashier', 'GET', `/sales/${sale.id}`)).data.status, 'void'); // still in the history
});

test('old receipts do not change when a product does', async () => {
  const product = await addProduct();
  const { data: sale } = await sell([line(product)]);
  await api.call('admin', 'PUT', `/products/${product.id}`, { ...product, name: 'Renamed', price: 99 });
  await api.call('admin', 'DELETE', `/products/${product.id}`);
  assert.deepEqual((await api.call('cashier', 'GET', `/sales/${sale.id}`)).data, sale);
});

test('sales are listed by shop day, newest first', async () => {
  const product = await addProduct();
  const day = '2020-03-10'; // long before the demo data
  const moments = [startOfDay(day), new Date(startOfDay(addDays(day, 1)) - 1000), startOfDay(addDays(day, 1))];
  const ids = [];
  for (const moment of moments) {
    const { data } = await sell([line(product)]);
    await pool.execute('UPDATE sales SET created_at = ? WHERE id = ?', [moment, data.id]);
    ids.push(data.id);
  }
  const { data } = await api.call('cashier', 'GET', `/sales?from=${day}&to=${day}`);
  assert.deepEqual(data.map((s) => s.id), [ids[1], ids[0]]);
  assert.equal(data[0].items.length, 1);

  const { data: today } = await sell([line(product)]);
  const recent = await api.call('cashier', 'GET', `/sales?from=${shopDay()}`);
  assert.ok(recent.data.some((s) => s.id === today.id));
});

test('bad dates and unknown sales are refused', async () => {
  for (const query of ['from=hello', 'from=2026-02-30', 'from=2026-12-02&to=2026-12-01', 'from=2020-01-01&to=2026-01-01', 'from=2026-01-01&from=2026-01-02']) {
    assert.equal((await api.call('cashier', 'GET', `/sales?${query}`)).status, 400, query);
  }
  for (const id of ['0', 'abc', '4294967295']) {
    assert.equal((await api.call('cashier', 'GET', `/sales/${id}`)).status, 404);
    assert.equal((await voidSale(id)).status, 404);
  }
});

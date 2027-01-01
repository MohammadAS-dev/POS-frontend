import { Router } from 'express';
import { pool, transaction } from '../db.js';
import { ApiError } from '../errors.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { readRange } from '../shopDay.js';
import { amount, round2, toId, wholeNumber } from '../validate.js';

const MAX_MONEY = 99999999.99; // the largest amount a DECIMAL(10,2) column can hold

const SALES = `SELECT s.id, s.created_at AS date, s.user_id AS cashierId, u.name AS cashierName,
  s.subtotal, s.discount, s.total, s.payment, s.paid, s.change_amount AS \`change\`, s.status
  FROM sales s JOIN users u ON u.id = s.user_id`;

const missing = () => new ApiError(404, 'Sale not found.');
const invoice = (id) => `INV-${String(id).padStart(5, '0')}`;

/** Adds the invoice number and the items. The cost is left out, as cashiers read this too. */
async function withItems(rows) {
  if (!rows.length) return [];
  const [items] = await pool.query(
    'SELECT sale_id AS saleId, product_id AS productId, name, price, qty FROM sale_items WHERE sale_id IN (?) ORDER BY id',
    [rows.map((s) => s.id)],
  );
  const bySale = Map.groupBy(items, (i) => i.saleId);
  return rows.map((s) => ({
    ...s,
    invoice: invoice(s.id),
    items: (bySale.get(s.id) ?? []).map(({ saleId, ...item }) => item),
  }));
}

async function findSale(id) {
  const [rows] = await pool.execute(`${SALES} WHERE s.id = ?`, [id]);
  if (!rows.length) throw missing();
  return (await withItems(rows))[0];
}

/** Reads the cart as product id -> quantity, so a product listed twice is counted together. */
function readCart(items) {
  if (!Array.isArray(items) || !items.length) throw new ApiError(400, 'The cart is empty.');
  if (items.length > 200) throw new ApiError(400, 'The cart has too many lines.');
  const cart = new Map();
  for (const item of items) {
    const id = toId(item?.productId);
    if (!id) throw new ApiError(400, 'A product in the cart is not valid.');
    const qty = wholeNumber(item.qty, 'Quantity');
    if (!qty) throw new ApiError(400, 'Quantity must be 1 or more.');
    cart.set(id, (cart.get(id) ?? 0) + qty);
  }
  return cart;
}

// Every sale locks its products in the same order, so two sales never wait for each other.
async function lockProducts(db, ids) {
  const [rows] = await db.query('SELECT id, name, price, cost, stock, active FROM products WHERE id IN (?) ORDER BY id FOR UPDATE', [ids]);
  return new Map(rows.map((p) => [p.id, p]));
}

export function saleRoutes() {
  const router = Router();
  router.use(requireAuth);

  // Newest first.
  router.get('/', async (req, res) => {
    const { start, end } = readRange(req.query);
    const [rows] = await pool.execute(`${SALES} WHERE s.created_at >= ? AND s.created_at < ? ORDER BY s.created_at DESC, s.id DESC`, [start, end]);
    res.json(await withItems(rows));
  });

  router.get('/:id', async (req, res) => {
    res.json(await findSale(toId(req.params.id)));
  });

  // The sale, its items and the new stock are saved together or not at all.
  // Names and prices come from the database, never from the browser.
  router.post('/', async (req, res) => {
    const body = req.body ?? {};
    const cart = readCart(body.items);
    const discount = amount(body.discount, 'Discount', { fallback: 0 });
    if (body.payment !== 'cash' && body.payment !== 'card') throw new ApiError(400, 'Payment must be cash or card.');
    const received = body.payment === 'cash' ? amount(body.paid, 'Amount received') : null;
    const shownTotal = body.total === undefined ? null : amount(body.total, 'Total');

    const id = await transaction(async (db) => {
      const products = await lockProducts(db, [...cart.keys()]);
      const lines = [...cart].map(([productId, qty]) => {
        const product = products.get(productId);
        if (!product?.active) throw new ApiError(409, product ? `"${product.name}" is no longer sold.` : 'A product in the cart no longer exists.');
        if (qty > product.stock) throw new ApiError(409, `Only ${product.stock} left of "${product.name}".`);
        return { ...product, qty };
      });

      const subtotal = round2(lines.reduce((sum, l) => sum + l.price * l.qty, 0));
      if (subtotal > MAX_MONEY) throw new ApiError(400, 'The sale is too large.');
      if (discount > subtotal) throw new ApiError(400, 'The discount is more than the subtotal.');
      const total = round2(subtotal - discount);
      // The cashier must not charge an old price that is still on the screen.
      if (shownTotal !== null && shownTotal !== total) throw new ApiError(409, 'A price has changed. Check the cart and try again.');
      const paid = received ?? total;
      if (paid < total) throw new ApiError(400, 'Amount received is less than the total.');

      const [sale] = await db.execute(
        'INSERT INTO sales (user_id, subtotal, discount, total, payment, paid, change_amount) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [req.user.id, subtotal, discount, total, body.payment, paid, round2(paid - total)],
      );
      await db.query('INSERT INTO sale_items (sale_id, product_id, name, price, cost, qty) VALUES ?',
        [lines.map((l) => [sale.insertId, l.id, l.name, l.price, l.cost, l.qty])]);
      for (const line of lines) await db.execute('UPDATE products SET stock = stock - ? WHERE id = ?', [line.qty, line.id]);
      return sale.insertId;
    });
    res.status(201).json(await findSale(id));
  });

  // Cancels a sale and puts its items back in stock. The record stays in the history.
  router.post('/:id/void', requireAdmin, async (req, res) => {
    const id = toId(req.params.id);
    await transaction(async (db) => {
      const [[sale]] = await db.execute('SELECT status FROM sales WHERE id = ? FOR UPDATE', [id]);
      if (!sale) throw missing();
      if (sale.status === 'void') throw new ApiError(409, 'This sale is already void.');
      const [items] = await db.execute('SELECT product_id AS productId, qty FROM sale_items WHERE sale_id = ?', [id]);
      if (items.length) await lockProducts(db, items.map((i) => i.productId));
      for (const item of items) await db.execute('UPDATE products SET stock = stock + ? WHERE id = ?', [item.qty, item.productId]);
      await db.execute("UPDATE sales SET status = 'void' WHERE id = ?", [id]);
    });
    res.json(await findSale(id));
  });

  return router;
}

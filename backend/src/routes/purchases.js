import { Router } from 'express';
import { pool, transaction } from '../db.js';
import { ApiError } from '../errors.js';
import { lockProducts } from '../lockProducts.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { amount, MAX_MONEY, round2, text, toId, wholeNumber } from '../validate.js';

const PURCHASES = `SELECT p.id, p.created_at AS date, s.name AS supplier, u.name AS receivedBy, p.total, p.status
  FROM purchases p JOIN suppliers s ON s.id = p.supplier_id JOIN users u ON u.id = p.user_id`;

const missing = () => new ApiError(404, 'Purchase not found.');

/** Adds the reference and the items. */
async function withItems(rows) {
  if (!rows.length) return [];
  const [items] = await pool.query(
    'SELECT purchase_id AS purchaseId, product_id AS productId, name, cost, qty FROM purchase_items WHERE purchase_id IN (?) ORDER BY id',
    [rows.map((p) => p.id)],
  );
  const byPurchase = Map.groupBy(items, (i) => i.purchaseId);
  return rows.map((p) => ({
    ...p,
    reference: `PO-${String(p.id).padStart(4, '0')}`,
    items: (byPurchase.get(p.id) ?? []).map(({ purchaseId, ...item }) => item),
  }));
}

async function findPurchase(id) {
  const [rows] = await pool.execute(`${PURCHASES} WHERE p.id = ?`, [id]);
  if (!rows.length) throw missing();
  return (await withItems(rows))[0];
}

function readLines(items) {
  if (!Array.isArray(items) || !items.length) throw new ApiError(400, 'Add at least one product with a quantity.');
  if (items.length > 200) throw new ApiError(400, 'The purchase has too many lines.');
  const lines = items.map((item) => {
    const productId = toId(item?.productId);
    if (!productId) throw new ApiError(400, 'Choose a product on every line.');
    const qty = wholeNumber(item.qty, 'Quantity');
    if (!qty) throw new ApiError(400, 'Quantity must be 1 or more.');
    return { productId, qty, cost: amount(item.cost, 'Cost') };
  });
  // Two lines could have two costs, and a product has only one.
  if (new Set(lines.map((l) => l.productId)).size < lines.length) throw new ApiError(400, 'A product is listed twice. Put it on one line.');
  return lines;
}

export function purchaseRoutes() {
  const router = Router();
  router.use(requireAuth, requireAdmin);

  // Newest first.
  router.get('/', async (req, res) => {
    const [rows] = await pool.execute(`${PURCHASES} ORDER BY p.created_at DESC, p.id DESC`);
    res.json(await withItems(rows));
  });

  router.get('/:id', async (req, res) => {
    res.json(await findPurchase(toId(req.params.id)));
  });

  // Saves the goods received, raises the stock and keeps the latest cost price, all together.
  // A supplier that is not known yet is added.
  router.post('/', async (req, res) => {
    const supplier = text(req.body?.supplier, 'Supplier', 100);
    const lines = readLines(req.body.items);
    const total = round2(lines.reduce((sum, l) => sum + l.cost * l.qty, 0));
    if (total > MAX_MONEY) throw new ApiError(400, 'The purchase is too large.');

    const id = await transaction(async (db) => {
      // LAST_INSERT_ID(id) makes insertId the existing supplier when the name is already there.
      const [{ insertId: supplierId }] = await db.execute('INSERT INTO suppliers (name) VALUES (?) ON DUPLICATE KEY UPDATE id = LAST_INSERT_ID(id)', [supplier]);
      const products = await lockProducts(db, lines.map((l) => l.productId));
      for (const line of lines) {
        const product = products.get(line.productId);
        if (!product?.active) throw new ApiError(409, product ? `"${product.name}" is no longer sold.` : 'A product in the purchase does not exist.');
      }
      const [purchase] = await db.execute('INSERT INTO purchases (supplier_id, user_id, total) VALUES (?, ?, ?)', [supplierId, req.user.id, total]);
      await db.query('INSERT INTO purchase_items (purchase_id, product_id, name, cost, qty) VALUES ?',
        [lines.map((l) => [purchase.insertId, l.productId, products.get(l.productId).name, l.cost, l.qty])]);
      for (const l of lines) await db.execute('UPDATE products SET stock = stock + ?, cost = ? WHERE id = ?', [l.qty, l.cost, l.productId]);
      return purchase.insertId;
    });
    res.status(201).json(await findPurchase(id));
  });

  // Takes the goods out of stock again. Refused if some were already sold.
  router.post('/:id/revert', async (req, res) => {
    const id = toId(req.params.id);
    await transaction(async (db) => {
      const [[purchase]] = await db.execute('SELECT status FROM purchases WHERE id = ? FOR UPDATE', [id]);
      if (!purchase) throw missing();
      if (purchase.status === 'reverted') throw new ApiError(409, 'This purchase is already reverted.');
      const [items] = await db.execute('SELECT product_id AS productId, qty FROM purchase_items WHERE purchase_id = ?', [id]);
      const products = items.length ? await lockProducts(db, items.map((i) => i.productId)) : new Map();
      for (const item of items) {
        const product = products.get(item.productId);
        if (product.stock < item.qty) throw new ApiError(409, `Cannot revert: only ${product.stock} of "${product.name}" left in stock.`);
      }
      for (const item of items) await db.execute('UPDATE products SET stock = stock - ? WHERE id = ?', [item.qty, item.productId]);
      await db.execute("UPDATE purchases SET status = 'reverted' WHERE id = ?", [id]);
    });
    res.json(await findPurchase(id));
  });

  return router;
}

import { Router } from 'express';
import { pool } from '../db.js';
import { ApiError } from '../errors.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { amount, text, toId, wholeNumber } from '../validate.js';

const COLUMNS = 'id, name, sku, category_id AS categoryId, price, cost, stock, low_stock AS lowStock, icon';

const missing = () => new ApiError(404, 'Product not found.');

/** Cashiers sell products but do not see what the shop paid for them. */
function forRole(product, user) {
  if (user.role === 'admin') return product;
  const { cost, ...rest } = product;
  return rest;
}

async function findProduct(id) {
  const [[product]] = await pool.execute(`SELECT ${COLUMNS} FROM products WHERE id = ? AND active = 1`, [toId(id)]);
  if (!product) throw missing();
  return product;
}

function readProduct(body) {
  const data = body ?? {};
  const product = {
    name: text(data.name, 'Name', 100),
    sku: text(data.sku, 'Barcode / SKU', 50),
    categoryId: toId(data.categoryId),
    price: amount(data.price, 'Price'),
    cost: amount(data.cost, 'Cost', { fallback: 0 }),
    lowStock: wholeNumber(data.lowStock, 'Low-stock alert', { fallback: 0 }),
    icon: data.icon ? text(data.icon, 'Icon', 16) : '📦',
  };
  if (!product.categoryId) throw new ApiError(400, 'Choose a category.');
  if (product.price <= 0) throw new ApiError(400, 'Price must be greater than 0.');
  return product;
}

const explain = (err) => {
  if (err.code === 'ER_DUP_ENTRY') return new ApiError(409, 'Another product already uses this barcode.');
  if (err.code === 'ER_NO_REFERENCED_ROW_2') return new ApiError(400, 'This category does not exist.');
  return err;
};

export function productRoutes() {
  const router = Router();
  router.use(requireAuth);

  router.get('/', async (req, res) => {
    const [rows] = await pool.execute(`SELECT ${COLUMNS} FROM products WHERE active = 1 ORDER BY id`);
    res.json(rows.map((p) => forRole(p, req.user)));
  });

  router.get('/:id', async (req, res) => {
    res.json(forRole(await findProduct(req.params.id), req.user));
  });

  router.post('/', requireAdmin, async (req, res) => {
    const p = readProduct(req.body);
    const stock = wholeNumber(req.body.stock, 'Stock', { fallback: 0 });
    const [result] = await pool.execute(
      'INSERT INTO products (name, sku, category_id, price, cost, low_stock, icon, stock) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [p.name, p.sku, p.categoryId, p.price, p.cost, p.lowStock, p.icon, stock],
    ).catch((err) => { throw explain(err); });
    res.status(201).json(await findProduct(result.insertId));
  });

  // Stock is left alone here on purpose. An edit form opened before a sale still
  // holds the old stock, and saving it would undo that sale's stock change.
  router.put('/:id', requireAdmin, async (req, res) => {
    const p = readProduct(req.body);
    const [result] = await pool.execute(
      `UPDATE products SET name = ?, sku = ?, category_id = ?, price = ?, cost = ?, low_stock = ?, icon = ?
       WHERE id = ? AND active = 1`,
      [p.name, p.sku, p.categoryId, p.price, p.cost, p.lowStock, p.icon, toId(req.params.id)],
    ).catch((err) => { throw explain(err); });
    if (!result.affectedRows) throw missing();
    res.json(await findProduct(req.params.id));
  });

  // Adds the change inside MySQL, so two changes at the same moment both count.
  router.patch('/:id/stock', requireAdmin, async (req, res) => {
    const input = req.body?.change;
    const change = typeof input === 'string' && input.trim() ? Number(input) : input;
    if (!Number.isInteger(change) || change === 0 || Math.abs(change) > 1000000) {
      throw new ApiError(400, 'Enter a whole number other than 0.');
    }
    const [result] = await pool.execute(
      'UPDATE products SET stock = stock + ? WHERE id = ? AND active = 1 AND stock + ? >= 0',
      [change, toId(req.params.id), change],
    );
    const product = await findProduct(req.params.id); // 404 if it does not exist
    if (!result.affectedRows) throw new ApiError(409, 'Stock cannot go below 0.');
    res.json(product);
  });

  // Hidden, not erased: old sales and purchases still point to it.
  router.delete('/:id', requireAdmin, async (req, res) => {
    const [result] = await pool.execute('UPDATE products SET active = 0 WHERE id = ? AND active = 1', [toId(req.params.id)]);
    if (!result.affectedRows) throw missing();
    res.status(204).end();
  });

  // Totals cover every completed sale; the list shows the latest 100.
  router.get('/:id/history', requireAdmin, async (req, res) => {
    const { id } = await findProduct(req.params.id);
    const from = "FROM sale_items i JOIN sales s ON s.id = i.sale_id WHERE i.product_id = ? AND s.status = 'completed'";
    const [[totals]] = await pool.execute(`SELECT COALESCE(SUM(i.qty), 0) AS unitsSold, COALESCE(SUM(i.qty * i.price), 0) AS revenue ${from}`, [id]);
    const [rows] = await pool.execute(
      `SELECT s.id AS saleId, CONCAT('INV-', LPAD(s.id, GREATEST(5, LENGTH(s.id)), '0')) AS invoice, s.created_at AS date, i.qty, i.price
       ${from} ORDER BY s.created_at DESC, s.id DESC LIMIT 100`,
      [id],
    );
    res.json({ ...totals, rows });
  });

  return router;
}

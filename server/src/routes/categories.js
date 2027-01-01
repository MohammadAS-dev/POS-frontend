import { Router } from 'express';
import { pool } from '../db.js';
import { ApiError } from '../errors.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { text, toId } from '../validate.js';

const missing = () => new ApiError(404, 'Category not found.');

const explain = (err) => {
  if (err.code === 'ER_DUP_ENTRY') return new ApiError(409, 'This category already exists.');
  if (err.code === 'ER_ROW_IS_REFERENCED_2') return new ApiError(409, 'This category has products (or had some in the past), so it cannot be deleted.');
  return err;
};

export function categoryRoutes() {
  const router = Router();
  router.use(requireAuth);

  router.get('/', async (req, res) => {
    const [rows] = await pool.execute('SELECT id, name FROM categories ORDER BY id');
    res.json(rows);
  });

  router.post('/', requireAdmin, async (req, res) => {
    const name = text(req.body?.name, 'Name', 50);
    const [result] = await pool.execute('INSERT INTO categories (name) VALUES (?)', [name]).catch((err) => { throw explain(err); });
    res.status(201).json({ id: result.insertId, name });
  });

  router.put('/:id', requireAdmin, async (req, res) => {
    const id = toId(req.params.id);
    const name = text(req.body?.name, 'Name', 50);
    const [result] = await pool.execute('UPDATE categories SET name = ? WHERE id = ?', [name, id]).catch((err) => { throw explain(err); });
    if (!result.affectedRows) throw missing();
    res.json({ id, name });
  });

  router.delete('/:id', requireAdmin, async (req, res) => {
    const [result] = await pool.execute('DELETE FROM categories WHERE id = ?', [toId(req.params.id)]).catch((err) => { throw explain(err); });
    if (!result.affectedRows) throw missing();
    res.status(204).end();
  });

  return router;
}

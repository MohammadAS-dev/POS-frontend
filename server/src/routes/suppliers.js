import { Router } from 'express';
import { pool } from '../db.js';
import { ApiError } from '../errors.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { text, toId } from '../validate.js';

const missing = () => new ApiError(404, 'Supplier not found.');

const explain = (err) => {
  if (err.code === 'ER_DUP_ENTRY') return new ApiError(409, 'This supplier already exists.');
  if (err.code === 'ER_ROW_IS_REFERENCED_2') return new ApiError(409, 'This supplier has purchases in the history, so it cannot be deleted.');
  return err;
};

export function supplierRoutes() {
  const router = Router();
  router.use(requireAuth, requireAdmin);

  router.get('/', async (req, res) => {
    const [rows] = await pool.execute('SELECT id, name FROM suppliers ORDER BY name');
    res.json(rows);
  });

  router.post('/', async (req, res) => {
    const name = text(req.body?.name, 'Name', 100);
    const [result] = await pool.execute('INSERT INTO suppliers (name) VALUES (?)', [name]).catch((err) => { throw explain(err); });
    res.status(201).json({ id: result.insertId, name });
  });

  router.put('/:id', async (req, res) => {
    const id = toId(req.params.id);
    const name = text(req.body?.name, 'Name', 100);
    const [result] = await pool.execute('UPDATE suppliers SET name = ? WHERE id = ?', [name, id]).catch((err) => { throw explain(err); });
    if (!result.affectedRows) throw missing();
    res.json({ id, name });
  });

  router.delete('/:id', async (req, res) => {
    const [result] = await pool.execute('DELETE FROM suppliers WHERE id = ?', [toId(req.params.id)]).catch((err) => { throw explain(err); });
    if (!result.affectedRows) throw missing();
    res.status(204).end();
  });

  return router;
}

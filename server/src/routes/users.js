import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { pool } from '../db.js';
import { ApiError } from '../errors.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import * as validate from '../validate.js';

const COLUMNS = 'id, name, username, role, active, approved, created_at AS createdAt'; // never the password hash

const missing = () => new ApiError(404, 'User not found.');
const toUser = (row) => ({ ...row, active: Boolean(row.active), approved: Boolean(row.approved) });

const explain = (err) => {
  if (err.code === 'ER_DUP_ENTRY') return new ApiError(409, 'This username is taken.');
  if (err.code === 'ER_ROW_IS_REFERENCED_2') return new ApiError(409, 'This user has sales or purchases in the history, so the account cannot be deleted. Disable it instead.');
  return err;
};

async function findUser(id) {
  const [[row]] = await pool.execute(`SELECT ${COLUMNS} FROM users WHERE id = ?`, [id]);
  if (!row) throw missing();
  return toUser(row);
}

/** Turns the request into the columns to change. Only the fields that were sent are changed. */
async function readChanges(body) {
  const data = body ?? {};
  const changes = {};
  if (data.name !== undefined) changes.name = validate.text(data.name, 'Name', 100);
  if (data.username !== undefined) changes.username = validate.username(data.username);
  if (data.role !== undefined) changes.role = validate.role(data.role);
  if (data.active !== undefined) changes.active = validate.yesNo(data.active, 'Active');
  if (data.approved !== undefined) {
    if (data.approved !== true) throw new ApiError(400, 'An account can only be approved. To close it, disable or delete it.');
    changes.approved = true;
    changes.active ??= true; // approving opens the account
  }
  if (data.password !== undefined) changes.password_hash = await bcrypt.hash(validate.password(data.password), 10);
  if (!Object.keys(changes).length) throw new ApiError(400, 'Nothing to change.');
  return changes;
}

/**
 * Runs a change to one user while both accounts are locked. The admin making the
 * change is checked again under the lock, so two admins who disable each other at
 * the same moment cannot both succeed. As nobody can close their own account,
 * there is always at least one working admin.
 */
async function withLock(adminId, targetId, work) {
  const db = await pool.getConnection();
  try {
    await db.beginTransaction();
    const [rows] = await db.query('SELECT id, role, active, approved FROM users WHERE id IN (?) ORDER BY id FOR UPDATE', [[adminId, targetId]]);
    const admin = rows.find((u) => u.id === adminId);
    if (!admin?.active || admin.role !== 'admin') throw new ApiError(403, 'Only an admin can do this.');
    const target = rows.find((u) => u.id === targetId);
    if (!target) throw missing();
    await work(db, target);
    await db.commit();
  } catch (err) {
    await db.rollback();
    throw explain(err);
  } finally {
    db.release();
  }
}

export function userRoutes() {
  const router = Router();
  router.use(requireAuth, requireAdmin);

  // Accounts waiting for approval come first.
  router.get('/', async (req, res) => {
    const [rows] = await pool.execute(`SELECT ${COLUMNS} FROM users ORDER BY approved, id`);
    res.json(rows.map(toUser));
  });

  router.get('/:id', async (req, res) => {
    res.json(await findUser(validate.toId(req.params.id)));
  });

  // An account made by an admin is open at once.
  router.post('/', async (req, res) => {
    const name = validate.text(req.body?.name, 'Name', 100);
    const username = validate.username(req.body.username);
    const role = validate.role(req.body.role ?? 'cashier');
    const hash = await bcrypt.hash(validate.password(req.body.password), 10);
    const [result] = await pool.execute(
      'INSERT INTO users (name, username, password_hash, role) VALUES (?, ?, ?, ?)',
      [name, username, hash, role],
    ).catch((err) => { throw explain(err); });
    res.status(201).json(await findUser(result.insertId));
  });

  router.patch('/:id', async (req, res) => {
    const id = validate.toId(req.params.id);
    const changes = await readChanges(req.body);
    if (id === req.user.id) {
      if (changes.active === false) throw new ApiError(409, 'You cannot disable your own account.');
      if (changes.role === 'cashier') throw new ApiError(409, 'You cannot remove your own admin role.');
    }
    await withLock(req.user.id, id, async (db, target) => {
      if (changes.active && !changes.approved && !target.approved) throw new ApiError(409, 'Approve this account first.');
      await db.query('UPDATE users SET ? WHERE id = ?', [changes, id]);
    });
    res.json(await findUser(id));
  });

  // Also used to refuse a signup.
  router.delete('/:id', async (req, res) => {
    const id = validate.toId(req.params.id);
    if (id === req.user.id) throw new ApiError(409, 'You cannot delete your own account.');
    await withLock(req.user.id, id, (db) => db.execute('DELETE FROM users WHERE id = ?', [id]));
    res.status(204).end();
  });

  return router;
}

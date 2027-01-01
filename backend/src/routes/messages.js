import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { pool } from '../db.js';
import { ApiError } from '../errors.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { text, toId } from '../validate.js';

const TOPICS = ['demo', 'question', 'support', 'feedback'];

export function messageRoutes() {
  const router = Router();

  // The contact form needs no login, so this stops a script from filling the table.
  const sendLimit = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 10,
    skipFailedRequests: true,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: 'Too many messages from this network. Try again later.' },
  });

  router.post('/', sendLimit, async (req, res) => {
    const body = req.body ?? {};
    const name = text(body.name, 'Name', 100);
    const email = text(body.email, 'Email', 150);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) throw new ApiError(400, 'Please enter a valid email address.');
    const business = body.business ? text(body.business, 'Business', 150) : null;
    const topic = body.topic ?? 'demo';
    if (!TOPICS.includes(topic)) throw new ApiError(400, 'Choose a topic from the list.');
    const message = text(body.message, 'Message', 5000);
    if (message.length < 10) throw new ApiError(400, 'Message must be at least 10 characters.');

    await pool.execute('INSERT INTO messages (name, email, business, topic, message) VALUES (?, ?, ?, ?, ?)', [name, email, business, topic, message]);
    res.status(201).json({ message: 'Message sent. Thank you!' });
  });

  // Newest first.
  router.get('/', requireAuth, requireAdmin, async (req, res) => {
    const [rows] = await pool.execute('SELECT id, name, email, business, topic, message, created_at AS date FROM messages ORDER BY created_at DESC, id DESC');
    res.json(rows);
  });

  router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
    const [result] = await pool.execute('DELETE FROM messages WHERE id = ?', [toId(req.params.id)]);
    if (!result.affectedRows) throw new ApiError(404, 'Message not found.');
    res.status(204).end();
  });

  return router;
}

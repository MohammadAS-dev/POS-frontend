import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { rateLimit } from 'express-rate-limit';
import { pool } from '../db.js';
import { ApiError } from '../errors.js';
import { createLoginAttempts } from '../loginAttempts.js';
import { createToken, requireAuth } from '../middleware/auth.js';

// Compared against when the username does not exist, so that answer takes
// as long as a wrong password and does not reveal which usernames are real.
const DUMMY_HASH = bcrypt.hashSync('no such user', 10);

export function authRoutes() {
  const router = Router();

  const attempts = createLoginAttempts();

  // Second limit for one address trying many different usernames.
  // It is higher because everyone in a shop usually shares one address.
  const addressLimit = rateLimit({
    windowMs: 10 * 60 * 1000,
    limit: 30,
    skipSuccessfulRequests: true,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: 'Too many failed logins from this network. Try again in 10 minutes.' },
  });

  router.post('/login', addressLimit, async (req, res) => {
    const { username, password } = req.body ?? {};
    if (typeof username !== 'string' || typeof password !== 'string' || !username.trim() || !password) {
      throw new ApiError(400, 'Enter your username and password.');
    }

    const [[user]] = await pool.execute(
      'SELECT id, name, username, role, active, password_hash FROM users WHERE username = ?',
      [username.trim()],
    );

    // Counted per user and address, so one person's mistakes do not block a colleague.
    const key = `${req.ip}|${user ? user.id : username.trim().toLowerCase().slice(0, 50)}`;
    attempts.check(key);

    const correct = await bcrypt.compare(password, user?.password_hash ?? DUMMY_HASH);
    if (!user || !correct) {
      attempts.fail(key);
      throw new ApiError(401, 'Wrong username or password.');
    }
    attempts.check(key); // may have been blocked while this password was being checked
    attempts.clear(key);
    if (!user.active) throw new ApiError(403, 'This account is disabled. Ask the admin.');

    res.json({
      token: createToken(user.id),
      user: { id: user.id, name: user.name, username: user.username, role: user.role },
    });
  });

  router.get('/me', requireAuth, (req, res) => res.json({ user: req.user }));

  return router;
}

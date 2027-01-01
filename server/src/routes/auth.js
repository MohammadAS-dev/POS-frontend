import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { rateLimit } from 'express-rate-limit';
import { pool } from '../db.js';
import { ApiError } from '../errors.js';
import { createLoginAttempts } from '../loginAttempts.js';
import { createToken, requireAuth } from '../middleware/auth.js';
import * as validate from '../validate.js';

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

  // Stops a script from filling the users table.
  const signupLimit = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: 'Too many signups from this network. Try again later.' },
  });

  // Anyone can ask for an account, but it stays closed until an admin approves it.
  // The role is always cashier, whatever the request says.
  router.post('/signup', signupLimit, async (req, res) => {
    const name = validate.text(req.body?.name, 'Name', 100);
    const username = validate.username(req.body.username);
    const hash = await bcrypt.hash(validate.password(req.body.password), 10);

    await pool.execute(
      "INSERT INTO users (name, username, password_hash, role, active, approved) VALUES (?, ?, ?, 'cashier', 0, 0)",
      [name, username, hash],
    ).catch((err) => {
      throw err.code === 'ER_DUP_ENTRY' ? new ApiError(409, 'This username is taken.') : err;
    });
    res.status(201).json({ message: 'Account created. You can log in once an admin approves it.' });
  });

  router.post('/login', addressLimit, async (req, res) => {
    const { username, password } = req.body ?? {};
    if (typeof username !== 'string' || typeof password !== 'string' || !username.trim() || !password) {
      throw new ApiError(400, 'Enter your username and password.');
    }

    const [[user]] = await pool.execute(
      'SELECT id, name, username, role, active, approved, password_hash FROM users WHERE username = ?',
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
    if (!user.approved) throw new ApiError(403, 'Your account is waiting for an admin to approve it.');
    if (!user.active) throw new ApiError(403, 'This account is disabled. Ask the admin.');

    res.json({
      token: createToken(user.id),
      user: { id: user.id, name: user.name, username: user.username, role: user.role },
    });
  });

  router.get('/me', requireAuth, (req, res) => res.json({ user: req.user }));

  return router;
}

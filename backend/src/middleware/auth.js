import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { pool } from '../db.js';
import { ApiError } from '../errors.js';

export const createToken = (userId) =>
  jwt.sign({}, config.jwtSecret, { subject: String(userId), expiresIn: config.jwtExpiresIn, algorithm: 'HS256' });

/**
 * Lets the request continue only with a valid token, and sets req.user.
 * The user is read from MySQL each time, so disabling someone or changing
 * their role works immediately, even if their token has not expired.
 */
export async function requireAuth(req, res, next) {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) throw new ApiError(401, 'Please log in.');

  let userId;
  try {
    userId = Number(jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] }).sub);
  } catch {
    throw new ApiError(401, 'Your session has expired. Please log in again.');
  }

  const [[user]] = await pool.execute('SELECT id, name, username, role, active FROM users WHERE id = ?', [userId]);
  if (!user) throw new ApiError(401, 'Your session has expired. Please log in again.');
  if (!user.active) throw new ApiError(403, 'This account is disabled. Ask the admin.');

  req.user = { id: user.id, name: user.name, username: user.username, role: user.role };
  next();
}

/** Use after requireAuth. */
export function requireAdmin(req, res, next) {
  if (req.user.role !== 'admin') throw new ApiError(403, 'Only an admin can do this.');
  next();
}

import { ApiError } from './errors.js';

export const ALLOWED_FAILURES = 3;
export const BLOCK_MINUTES = 10;
const BLOCK_MS = BLOCK_MINUTES * 60 * 1000;

/**
 * Counts wrong passwords. Three are allowed; the 4th blocks that login for
 * 10 minutes, then the count starts again from zero.
 * Kept in memory, so restarting the server clears it.
 */
export function createLoginAttempts(what = 'failed logins') {
  const entries = new Map(); // key -> { failures, blocked, until }

  const current = (key) => {
    const entry = entries.get(key);
    if (entry && entry.until <= Date.now()) {
      entries.delete(key);
      return undefined;
    }
    return entry;
  };

  const check = (key) => {
    const entry = current(key);
    if (!entry?.blocked) return;
    const minutes = Math.ceil((entry.until - Date.now()) / 60000);
    throw new ApiError(429, `Too many ${what}. Try again in ${minutes} minute${minutes === 1 ? '' : 's'}.`);
  };

  return {
    /** Throws while the login is blocked, even if the password is right. */
    check,
    /** Records a wrong password. Throws if it was one too many. */
    fail(key) {
      check(key);
      for (const k of entries.keys()) current(k); // forget old entries
      const failures = (entries.get(key)?.failures ?? 0) + 1;
      entries.set(key, { failures, blocked: failures > ALLOWED_FAILURES, until: Date.now() + BLOCK_MS });
      check(key);
    },
    clear: (key) => entries.delete(key),
  };
}

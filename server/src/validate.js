import { ApiError } from './errors.js';

export const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

const bad = (message) => { throw new ApiError(400, message); };
const isBlank = (value) => value === undefined || value === null || (typeof value === 'string' && !value.trim());

/** Forms send numbers as text ("2.50"), so both are accepted. Anything else becomes NaN. */
const toNumber = (value) => (typeof value === 'number' || (typeof value === 'string' && value.trim()) ? Number(value) : NaN);

export function text(value, label, max) {
  if (isBlank(value)) bad(`${label} is required.`);
  if (typeof value !== 'string' && typeof value !== 'number') bad(`${label} is not valid.`);
  const result = String(value).trim();
  if (result.length > max) bad(`${label} can have at most ${max} characters.`);
  return result;
}

export function amount(value, label, { fallback } = {}) {
  if (isBlank(value) && fallback !== undefined) return fallback;
  const n = round2(toNumber(value));
  if (!Number.isFinite(n) || n < 0) bad(`${label} must be a number, 0 or more.`);
  if (n > 99999999.99) bad(`${label} is too large.`);
  return n;
}

export function wholeNumber(value, label, { fallback } = {}) {
  if (isBlank(value) && fallback !== undefined) return fallback;
  const n = toNumber(value);
  if (!Number.isInteger(n) || n < 0) bad(`${label} must be a whole number, 0 or more.`);
  if (n > 1000000) bad(`${label} is too large.`);
  return n;
}

/** Reads an id from the URL or the request body; returns null if it cannot be one. */
export function toId(value) {
  const n = /^\d{1,10}$/.test(String(value)) ? Number(value) : 0;
  return n > 0 && n <= 4294967295 ? n : null;
}

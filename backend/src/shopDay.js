// The database keeps UTC times, but "today's sales" means today in the shop.
// These helpers turn a shop day such as 2026-12-29 into exact moments.
import { config } from './config.js';
import { ApiError } from './errors.js';

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const formatter = new Intl.DateTimeFormat('en-CA', { timeZone: config.shopTimezone, year: 'numeric', month: '2-digit', day: '2-digit' });

/** The shop's date at a moment, as YYYY-MM-DD. */
export const shopDay = (date = new Date()) => formatter.format(date);

export const addDays = (day, n) => new Date(Date.parse(`${day}T00:00:00Z`) + n * DAY).toISOString().slice(0, 10);

/** The first moment of a shop day. Searching for it stays correct when the clocks change at midnight. */
export function startOfDay(day) {
  const utc = Date.parse(`${day}T00:00:00Z`);
  let before = utc - 15 * HOUR;
  let after = utc + 15 * HOUR;
  while (after - before > MINUTE) {
    const middle = before + Math.floor((after - before) / MINUTE / 2) * MINUTE;
    if (shopDay(new Date(middle)) < day) before = middle;
    else after = middle;
  }
  return new Date(after);
}

export function readDay(value, label) {
  const time = typeof value === 'string' && /^20\d\d-\d\d-\d\d$/.test(value) ? Date.parse(`${value}T00:00:00Z`) : NaN;
  // The second check refuses days such as 2026-02-30.
  if (Number.isNaN(time) || new Date(time).toISOString().slice(0, 10) !== value) {
    throw new ApiError(400, `${label} must be a date such as 2026-12-29.`);
  }
  return value;
}

/** Reads ?from=&to= (both days included). Without from: the last 7 days, or as many as asked. */
export function readRange(query, days = 7) {
  const to = query.to ? readDay(query.to, 'To') : shopDay();
  const from = query.from ? readDay(query.from, 'From') : addDays(to, 1 - days);
  if (from > to) throw new ApiError(400, 'The first date must be before the last date.');
  if (addDays(from, 366) < to) throw new ApiError(400, 'Choose a period of one year or less.');
  return { from, to, start: startOfDay(from), end: startOfDay(addDays(to, 1)) };
}

// Beirut is 2 hours ahead of UTC in winter and 3 in summer, and its clocks change at midnight.
process.env.SHOP_TIMEZONE = 'Asia/Beirut';

import assert from 'node:assert/strict';
import { test } from 'node:test';

const { addDays, shopDay, startOfDay } = await import('../src/shopDay.js');

test('a shop day starts at midnight in the shop', () => {
  assert.equal(startOfDay('2026-12-29').toISOString(), '2026-12-28T22:00:00.000Z');
  assert.equal(startOfDay('2026-07-01').toISOString(), '2026-06-30T21:00:00.000Z');
  assert.equal(shopDay(new Date('2026-12-28T22:30:00Z')), '2026-12-29');
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
});

test('every day of a year follows the one before, with one short and one long day', () => {
  const hours = {};
  for (let day = '2026-01-01'; day < '2027-01-01'; day = addDays(day, 1)) {
    const start = startOfDay(day);
    assert.equal(shopDay(start), day);
    assert.ok(shopDay(new Date(start - 1000)) < day);
    const length = (startOfDay(addDays(day, 1)) - start) / 3600000;
    hours[length] = (hours[length] ?? 0) + 1;
  }
  assert.deepEqual(hours, { 23: 1, 24: 363, 25: 1 });
});

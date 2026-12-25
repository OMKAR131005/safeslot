import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addDays, getNow, isPast, isRealDate, isTooFarAhead } from '../src/utils/slots.js';

test('getNow uses the app timezone, not UTC', () => {
  // 20:00 UTC is already 01:30 the next day in India.
  const now = getNow(new Date('2026-12-31T20:00:00Z'), 'Asia/Kolkata');
  assert.deepEqual(now, { date: '2027-01-01', hour: 1 });
});

test('addDays crosses month and year ends', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2028-02-28', 1), '2028-02-29');
});

test('isRealDate rejects impossible dates', () => {
  assert.equal(isRealDate('2026-12-25'), true);
  assert.equal(isRealDate('2026-02-31'), false);
  assert.equal(isRealDate('2026-13-01'), false);
  assert.equal(isRealDate('25-12-2026'), false);
});

test('a slot is past from the moment it starts', () => {
  const now = { date: '2026-12-25', hour: 10 };
  assert.equal(isPast('2026-12-25', 10, now), true);
  assert.equal(isPast('2026-12-25', 11, now), false);
  assert.equal(isPast('2026-12-24', 17, now), true);
});

test('bookings open 14 days ahead', () => {
  const now = { date: '2026-12-25', hour: 10 };
  assert.equal(isTooFarAhead('2027-01-08', now), false);
  assert.equal(isTooFarAhead('2027-01-09', now), true);
});

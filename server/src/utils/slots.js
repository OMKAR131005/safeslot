import { env } from '../config/env.js';

export const OPENING_HOUR = 9;
export const CLOSING_HOUR = 18;
export const MAX_DAYS_AHEAD = 14;

export const HOURS = Array.from(
  { length: CLOSING_HOUR - OPENING_HOUR },
  (_, index) => OPENING_HOUR + index,
);

// Current date and hour in the app timezone, whatever timezone the server uses.
export function getNow(now = new Date(), timeZone = env.timezone) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now);
  const get = (type) => parts.find((part) => part.type === type).value;
  return { date: `${get('year')}-${get('month')}-${get('day')}`, hour: Number(get('hour')) };
}

export function addDays(date, days) {
  const result = new Date(`${date}T00:00:00Z`);
  result.setUTCDate(result.getUTCDate() + days);
  return result.toISOString().slice(0, 10);
}

// Rejects impossible dates such as 2026-02-31, which match the format only.
export function isRealDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

// A slot is past once it has started. YYYY-MM-DD strings sort chronologically.
export function isPast(date, hour, now = getNow()) {
  return date < now.date || (date === now.date && hour <= now.hour);
}

export function isTooFarAhead(date, now = getNow()) {
  return date > addDays(now.date, MAX_DAYS_AHEAD);
}

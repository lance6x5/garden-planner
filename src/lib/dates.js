// Calendar-date helpers. All dates are plain 'YYYY-MM-DD' strings computed in UTC, so there are
// no time-zone or daylight-saving surprises when adding days across months and years.

const MS_DAY = 86400000;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export function isISODate(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

/** Validate 'MM-DD' (Feb 29 is rejected so it works in every year). */
export function isMonthDay(s) {
  if (typeof s !== 'string' || !/^\d{2}-\d{2}$/.test(s)) return false;
  return isISODate(`2027-${s}`);
}

export function toUTC(iso) {
  return Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10)));
}

export function fromUTC(ms) {
  return new Date(ms).toISOString().slice(0, 10);
}

export function addDays(iso, n) {
  return fromUTC(toUTC(iso) + Math.round(n) * MS_DAY);
}

export function addWeeks(iso, n) {
  return addDays(iso, Math.round(n * 7));
}

/** Whole days from a to b (positive when b is later). */
export function diffDays(a, b) {
  return Math.round((toUTC(b) - toUTC(a)) / MS_DAY);
}

export function compareISO(a, b) {
  return a < b ? -1 : a > b ? 1 : 0;
}

export function minISO(a, b) {
  return a <= b ? a : b;
}

export function maxISO(a, b) {
  return a >= b ? a : b;
}

/** 'MM-DD' + year -> 'YYYY-MM-DD'. */
export function monthDayToISO(year, md) {
  return `${String(year).padStart(4, '0')}-${md}`;
}

export function todayISO(now = new Date()) {
  // Local calendar date of the user (not UTC), since "today" is what the gardener sees.
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Monday-start week containing iso: [monday, sunday]. */
export function weekRange(iso) {
  const dow = new Date(toUTC(iso)).getUTCDay(); // 0 = Sunday
  const offset = (dow + 6) % 7;
  const start = addDays(iso, -offset);
  return [start, addDays(start, 6)];
}

export function formatShort(iso) {
  if (!iso) return '';
  return `${MONTHS[Number(iso.slice(5, 7)) - 1]} ${Number(iso.slice(8, 10))}`;
}

export function formatLong(iso) {
  if (!iso) return '';
  return `${MONTHS[Number(iso.slice(5, 7)) - 1]} ${Number(iso.slice(8, 10))}, ${iso.slice(0, 4)}`;
}

export function formatMonthDay(md) {
  if (!md) return '';
  return `${MONTHS[Number(md.slice(0, 2)) - 1]} ${Number(md.slice(3, 5))}`;
}

export function monthName(m, long = true) {
  return (long ? MONTHS_LONG : MONTHS)[m];
}

export function daysInMonth(year, month0) {
  return new Date(Date.UTC(year, month0 + 1, 0)).getUTCDate();
}

/** Inclusive range overlap test for [a1,a2] and [b1,b2]. */
export function overlaps(a1, a2, b1, b2) {
  return a1 <= b2 && b1 <= a2;
}

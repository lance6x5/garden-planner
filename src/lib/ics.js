// iCalendar (.ics, RFC 5545) export of planting tasks as all-day events with a reminder,
// so they show up in Outlook, Google Calendar and Apple Calendar.
import { addDays } from './dates.js';

/** Escape TEXT values. */
export function icsEscape(s) {
  return String(s ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

/** Fold lines longer than 75 octets (UTF-8) with CRLF + space. */
export function foldLine(line) {
  const enc = new TextEncoder();
  if (enc.encode(line).length <= 75) return line;
  const out = [];
  let cur = '';
  let curLen = 0;
  for (const ch of line) {
    const len = enc.encode(ch).length;
    const limit = out.length ? 74 : 75; // continuation lines start with a space
    if (curLen + len > limit) {
      out.push(cur);
      cur = '';
      curLen = 0;
    }
    cur += ch;
    curLen += len;
  }
  out.push(cur);
  return out.join('\r\n ');
}

const ymd = (iso) => iso.replace(/-/g, '');

/**
 * @param tasks [{ id, title, date, end?, type }]
 * @param opts { reminderHour: 9 (local time, day before), now: Date, description: (task) => string }
 */
export function buildICS(tasks, opts = {}) {
  const now = (opts.now || new Date()).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const hour = Number.isFinite(opts.reminderHour) ? opts.reminderHour : 9;
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Silverlight DevTech//Plotwise Garden Planner//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:Plotwise garden tasks'
  ];
  for (const t of tasks) {
    const endExclusive = addDays(t.end || t.date, 1); // DTEND is exclusive for all-day events
    lines.push(
      'BEGIN:VEVENT',
      `UID:${icsEscape(t.id)}@plotwise.garden-planner`,
      `DTSTAMP:${now}`,
      `DTSTART;VALUE=DATE:${ymd(t.date)}`,
      `DTEND;VALUE=DATE:${ymd(endExclusive)}`,
      `SUMMARY:${icsEscape(t.title)}`,
      `CATEGORIES:${icsEscape(t.type || 'garden')}`,
      'TRANSP:TRANSPARENT'
    );
    const desc = opts.description ? opts.description(t) : '';
    if (desc) lines.push(`DESCRIPTION:${icsEscape(desc)}`);
    // Reminder the day before at `hour` local time: midnight start minus (24 - hour) hours.
    lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsEscape(t.title)}`, `TRIGGER:-PT${24 - hour}H`, 'END:VALARM', 'END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.map(foldLine).join('\r\n') + '\r\n';
}

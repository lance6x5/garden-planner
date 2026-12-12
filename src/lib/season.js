// The year at a glance: for each planned crop, which phase (start indoors, growing in the ground,
// harvest) falls in each of twelve months, plus the next dated task and how far away it is.
import { planCrop } from './schedule.js';
import { addDays, diffDays, monthName, overlaps, daysInMonth } from './dates.js';

export const PHASES = ['indoor', 'ground', 'harvest'];

/**
 * First month shown on the strip. Northern-hemisphere seasons (last frost in January to June) read
 * January to December; southern-hemisphere seasons (last frost July to December) read July to June.
 */
export function stripStart(frost) {
  const y = Number(frost.lastFrost.slice(0, 4));
  const m = Number(frost.lastFrost.slice(5, 7));
  return m <= 6 ? `${y}-01-01` : `${y}-07-01`;
}

/** Twelve months from `start` (an ISO date on the 1st) as { start, end, label, year, month0 }. */
export function stripMonths(start) {
  const y0 = Number(start.slice(0, 4));
  const m0 = Number(start.slice(5, 7)) - 1;
  return Array.from({ length: 12 }, (_, i) => {
    const month0 = (m0 + i) % 12;
    const year = y0 + Math.floor((m0 + i) / 12);
    const s = `${year}-${String(month0 + 1).padStart(2, '0')}-01`;
    return { start: s, end: addDays(s, daysInMonth(year, month0) - 1), label: monthName(month0, false), year, month0 };
  });
}

/** Date ranges for each phase of one planting. Missing or too-late phases are left out. */
function phaseRanges(p) {
  const out = [];
  if (p.indoor) out.push(['indoor', p.indoor[0], p.indoor[1]]);
  if (!p.tooLate && p.harvest[0] > p.inGround) out.push(['ground', p.inGround, addDays(p.harvest[0], -1)]);
  else if (p.tooLate) out.push(['ground', p.inGround, p.inGround]);
  if (!p.tooLate) out.push(['harvest', p.harvest[0], p.harvest[1]]);
  return out;
}

/**
 * One row per planned crop (in the order given), each with twelve cells listing the phases active that month.
 * `carries` is true when the crop is still growing or being harvested after the last month shown
 * (garlic planted in fall, for example).
 * @returns {{ months: ReturnType<typeof stripMonths>, rows: { cropId, name, cells: string[][], carries: boolean }[], frostMonths: number[] }}
 */
export function seasonStrip(crops, plan, frost) {
  const months = stripMonths(stripStart(frost));
  const last = months[11].end;
  const rows = [];
  for (const crop of crops) {
    if (!plan[crop.id]) continue;
    const ranges = planCrop(crop, frost, plan[crop.id]).flatMap(phaseRanges);
    const cells = months.map((m) => PHASES.filter((ph) => ranges.some(([k, a, b]) => k === ph && overlaps(a, b, m.start, m.end))));
    rows.push({ cropId: crop.id, name: crop.name, cells, carries: ranges.some(([, , b]) => b > last) });
  }
  const frostMonths = months.map((m, i) => ([frost.lastFrost, frost.firstFrost].some((d) => d >= m.start && d <= m.end) ? i : -1)).filter((i) => i >= 0);
  return { months, rows, frostMonths };
}

/** Index of the month containing `today` on the strip, or -1. */
export function monthIndex(months, today) {
  return months.findIndex((m) => today >= m.start && today <= m.end);
}

/**
 * The next task that has not happened yet, with a friendly distance ("tomorrow", "in 5 days", "in 12 weeks").
 * @returns {{ task, days: number, distance: string } | null}
 */
export function nextMilestone(tasks, today, done = {}) {
  const t = tasks.find((x) => x.date >= today && !done[x.id]);
  if (!t) return null;
  const days = diffDays(today, t.date);
  return { task: t, days, distance: distanceLabel(days) };
}

export function distanceLabel(days) {
  if (days <= 0) return 'today';
  if (days === 1) return 'tomorrow';
  if (days < 14) return `in ${days} days`;
  if (days < 70) return `in ${Math.round(days / 7)} weeks`;
  const months = Math.round(days / 30.4);
  return `in ${months} months`;
}

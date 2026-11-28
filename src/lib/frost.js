// Frost-date estimates from a USDA hardiness zone, plus the user's (possibly overridden) frost dates
// turned into real calendar dates for a planning year.
import zoneFrost from '../../data/zone-frost.json' with { type: 'json' };
import { isMonthDay, monthDayToISO, diffDays } from './dates.js';

export const ZONES = Object.keys(zoneFrost.zones);

/** Normalize '7B', ' 7b ' -> '7b'. Returns null if not a known half-zone. */
export function normalizeZone(z) {
  const s = String(z ?? '').trim().toLowerCase();
  return zoneFrost.zones[s] ? s : null;
}

/** Whole-number zone: '7b' -> 7. */
export function zoneNumber(z) {
  const n = parseInt(String(z), 10);
  return Number.isFinite(n) ? n : null;
}

/**
 * Estimated average frost dates for a zone ('7b'), or a whole zone (7 -> midpoint of 7a and 7b).
 * @returns {{ lastFrost: string, firstFrost: string, frostFree: boolean } | null}  dates as 'MM-DD'
 */
export function estimateFrostDates(zone) {
  if (typeof zone === 'number' || /^\d+$/.test(String(zone).trim())) {
    const n = Number(zone);
    const a = zoneFrost.zones[`${n}a`];
    const b = zoneFrost.zones[`${n}b`];
    if (!a || !b) return null;
    return {
      lastFrost: midpoint(a.lastFrost, b.lastFrost),
      firstFrost: midpoint(a.firstFrost, b.firstFrost),
      frostFree: Boolean(a.frostFree && b.frostFree)
    };
  }
  const z = normalizeZone(zone);
  if (!z) return null;
  const e = zoneFrost.zones[z];
  return { lastFrost: e.lastFrost, firstFrost: e.firstFrost, frostFree: Boolean(e.frostFree) };
}

function midpoint(md1, md2) {
  const a = monthDayToISO(2027, md1);
  const b = monthDayToISO(2027, md2);
  const d = diffDays(a, b);
  const ms = Date.UTC(2027, Number(md1.slice(0, 2)) - 1, Number(md1.slice(3, 5))) + Math.round(d / 2) * 86400000;
  return new Date(ms).toISOString().slice(5, 10);
}

/** Frost dates the app should use: the user's overrides when valid, otherwise the zone estimate. */
export function effectiveFrost(profile) {
  if (!profile) return null;
  const est = profile.zone ? estimateFrostDates(profile.zone) : null;
  const lastFrost = isMonthDay(profile.lastFrost) ? profile.lastFrost : est?.lastFrost;
  const firstFrost = isMonthDay(profile.firstFrost) ? profile.firstFrost : est?.firstFrost;
  if (!lastFrost || !firstFrost) return null;
  return { lastFrost, firstFrost, frostFree: Boolean(est?.frostFree && !profile.lastFrost && !profile.firstFrost) };
}

/**
 * Real calendar dates for a planning year. The first fall frost is always after the last spring frost;
 * in the (rare) case a user enters a fall date earlier in the calendar than the spring one, it rolls into the next year.
 * @returns {{ year: number, lastFrost: string, firstFrost: string, seasonDays: number } | null}
 */
export function frostDatesForYear(profile, year) {
  const f = effectiveFrost(profile);
  if (!f) return null;
  const lastFrost = monthDayToISO(year, f.lastFrost);
  let firstFrost = monthDayToISO(year, f.firstFrost);
  if (firstFrost <= lastFrost) firstFrost = monthDayToISO(year + 1, f.firstFrost);
  return { year, lastFrost, firstFrost, seasonDays: diffDays(lastFrost, firstFrost), frostFree: f.frostFree };
}

/** Default planning year: this year, or next year once this year's first fall frost has passed. */
export function defaultPlanYear(profile, today) {
  const y = Number(today.slice(0, 4));
  const f = frostDatesForYear(profile, y);
  if (f && today > f.firstFrost) return y + 1;
  return y;
}

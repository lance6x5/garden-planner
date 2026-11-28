// Harvest estimates (from planting dates + days to maturity) and the harvest log (actual vs estimated).
import { planCrop } from './schedule.js';
import { plantTotals } from './shopping.js';
import { expectedYield, round2 } from './quantity.js';
import { weekRange, addDays } from './dates.js';

const WEIGHT = { lb: 1, kg: 2.20462, oz: 1 / 16, g: 0.00220462 };

/** Units offered when logging a harvest for a crop. */
export function logUnits(crop) {
  return crop.yield.unit === 'lb' ? ['lb', 'oz', 'kg', 'g'] : [crop.yield.unit];
}

/** Convert an amount to the crop's yield unit (weights only; counts pass through). */
export function toCropUnit(amount, unit, crop) {
  const a = Number(amount);
  if (!Number.isFinite(a) || a < 0) return 0;
  if (unit === crop.yield.unit) return round2(a);
  if (WEIGHT[unit] && WEIGHT[crop.yield.unit]) return round2((a * WEIGHT[unit]) / WEIGHT[crop.yield.unit]);
  return round2(a);
}

/** Per-crop harvest windows and expected yield for everything in the plan. */
export function harvestEstimates(crops, plan, beds, frost) {
  const { totals } = plantTotals(beds, plan);
  const rows = [];
  for (const crop of crops) {
    const o = plan?.[crop.id];
    if (!o) continue;
    const plantings = planCrop(crop, frost, o).filter((p) => !p.tooLate);
    const plants = totals[crop.id] || 0;
    rows.push({
      cropId: crop.id,
      name: crop.name,
      windows: plantings.map((p) => ({ kind: p.kind, start: p.harvest[0], end: p.harvest[1], perennial: Boolean(p.perennial) })),
      plants,
      expected: expectedYield(crop, plants),
      unit: crop.yield.unit
    });
  }
  return rows.sort((a, b) => (a.windows[0]?.start || '9').localeCompare(b.windows[0]?.start || '9'));
}

/** Sum logged harvests per crop for a year (or all years when year is null). */
export function actualByCrop(logs, year = null) {
  const out = {};
  for (const l of logs || []) {
    if (year && !String(l.date).startsWith(String(year))) continue;
    out[l.cropId] = round2((out[l.cropId] || 0) + (Number(l.amount) || 0));
  }
  return out;
}

/** Season totals grouped by unit, e.g. { lb: 42.5, heads: 6 }. */
export function seasonTotals(logs, crops, year = null) {
  const byId = new Map(crops.map((c) => [c.id, c]));
  const out = {};
  for (const [id, amt] of Object.entries(actualByCrop(logs, year))) {
    const unit = byId.get(id)?.yield.unit || 'units';
    out[unit] = round2((out[unit] || 0) + amt);
  }
  return out;
}

/**
 * Weekly series for the chart: [{ week: 'YYYY-MM-DD' (Monday), amount, cumulative }].
 * Only logs for `cropId` (or all logs in `unit` when cropId is null).
 */
export function weeklySeries(logs, crops, { cropId = null, unit = 'lb', year = null } = {}) {
  const byId = new Map(crops.map((c) => [c.id, c]));
  const picked = (logs || []).filter((l) => {
    if (year && !String(l.date).startsWith(String(year))) return false;
    if (cropId) return l.cropId === cropId;
    return byId.get(l.cropId)?.yield.unit === unit;
  });
  if (!picked.length) return [];
  const sums = new Map();
  for (const l of picked) {
    const wk = weekRange(l.date)[0];
    sums.set(wk, (sums.get(wk) || 0) + (Number(l.amount) || 0));
  }
  const weeks = [...sums.keys()].sort();
  const series = [];
  let cum = 0;
  for (let wk = weeks[0]; wk <= weeks[weeks.length - 1]; wk = addDays(wk, 7)) {
    const amount = round2(sums.get(wk) || 0);
    cum = round2(cum + amount);
    series.push({ week: wk, amount, cumulative: cum });
  }
  return series;
}

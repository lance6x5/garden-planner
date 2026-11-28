// Planting calendar: turns frost dates + crop timing rules into dated plantings and tasks.
// All offsets are relative to the average last spring frost (LSF) or first fall frost (FFF).
import { addDays, addWeeks, diffDays, minISO, maxISO, overlaps, weekRange } from './dates.js';

const MAX_SUCCESSIONS = 8;

/** Which way a crop gets into the ground: 'transplant' or 'sow'. */
export function resolveMethod(crop, preferred = 'auto') {
  const canTransplant = crop.transplantWeeks !== null && crop.method !== 'direct';
  const canSow = crop.sowWeeks !== null && crop.method !== 'indoor';
  if (preferred === 'transplant' && canTransplant) return 'transplant';
  if (preferred === 'sow' && canSow) return 'sow';
  if (crop.method === 'indoor' && canTransplant) return 'transplant';
  if (canSow) return 'sow';
  if (canTransplant) return 'transplant';
  return null; // e.g. garlic: fall planting only
}

/** Latest useful harvest day for a crop's planting (tender crops die at the first frost). */
function harvestCap(crop, frost, overwinter) {
  if (overwinter) return null;
  if (crop.frost === 'tender') return frost.firstFrost;
  if (crop.frost === 'half-hardy') return addDays(frost.firstFrost, 14);
  return addDays(frost.firstFrost, 42);
}

/**
 * Build one planting. `date` is the day it goes in the ground; `how` is 'transplant' | 'sow'.
 * Returns { kind, n, how, indoor, harden, inGround, harvest: [start, end], tooLate, overwinter }.
 */
function makePlanting(crop, frost, { kind, n = 0, how, date }) {
  const mat = crop.maturity;
  let indoor = null;
  let harden = null;
  let base = date; // date maturity is counted from
  if (how === 'transplant') {
    if (crop.indoorWeeks !== null) {
      // indoorWeeks = weeks before the last frost to sow indoors, so the seedling's age at transplant is
      // indoorWeeks + transplantWeeks. Fall transplants use the same seedling age.
      const age = Math.max(2, crop.indoorWeeks + (crop.transplantWeeks ?? 0));
      const start = addWeeks(date, -age);
      indoor = [start, addDays(date, -1)];
      harden = [addDays(date, -7), addDays(date, -1)];
      if (crop.maturityFrom === 'sow') base = start;
    }
  } else if (crop.maturityFrom === 'transplant') {
    base = addDays(date, 14); // direct-sown crops rated "from transplant" need about two extra weeks
  }
  const hs = addDays(base, mat[0]);
  let he = addDays(hs, Math.max(mat[1] - mat[0], crop.harvestWeeks * 7));
  const overwinter = mat[0] > 150 && kind === 'fall';
  const cap = harvestCap(crop, frost, overwinter);
  let tooLate = false;
  if (cap) {
    if (hs > cap) tooLate = true;
    he = minISO(he, cap);
    if (he < hs) he = hs;
  }
  return { kind, n, how, indoor, harden, inGround: date, harvest: [hs, he], tooLate, overwinter };
}

/**
 * All plantings for one crop.
 * @param crop normalized crop
 * @param frost { lastFrost, firstFrost } ISO dates for the planning year (see frostDatesForYear)
 * @param opts { method: 'auto'|'transplant'|'sow', successions: boolean, fall: boolean }
 */
export function planCrop(crop, frost, opts = {}) {
  const out = [];
  const LSF = frost.lastFrost;
  const FFF = frost.firstFrost;

  if (crop.perennial) {
    const how = resolveMethod(crop, opts.method) || 'sow';
    const date = addWeeks(LSF, (how === 'transplant' ? crop.transplantWeeks : crop.sowWeeks) ?? 0);
    const p = makePlanting(crop, frost, { kind: 'main', how, date });
    const ph = crop.perennialHarvest || { startWeeks: 4, weeks: crop.harvestWeeks };
    const hs = addWeeks(LSF, ph.startWeeks);
    p.harvest = [hs, addWeeks(hs, ph.weeks)];
    p.perennial = true;
    p.establishYears = crop.maturity[0] >= 365 ? Math.round(crop.maturity[0] / 365) : 0;
    out.push(p);
    return out;
  }

  const how = resolveMethod(crop, opts.method);
  if (how) {
    const date = addWeeks(LSF, how === 'transplant' ? crop.transplantWeeks : crop.sowWeeks);
    const main = makePlanting(crop, frost, { kind: 'main', how, date });
    out.push(main);

    // Succession sowings (direct-sown only), every `succession` days while there is still time.
    if (opts.successions && crop.succession && crop.sowWeeks !== null && crop.method !== 'indoor') {
      const first = how === 'sow' ? date : addWeeks(LSF, crop.sowWeeks);
      const coolStop = addDays(LSF, 42); // cool-season crops bolt or turn bitter in summer heat
      for (let i = 1; i <= MAX_SUCCESSIONS; i++) {
        const d = addDays(first, crop.succession * i);
        if (crop.season === 'cool' && d > coolStop) break;
        const p = makePlanting(crop, frost, { kind: 'succession', n: i, how: 'sow', date: d });
        if (p.tooLate || p.harvest[0] > addDays(FFF, -14)) break;
        out.push(p);
      }
    }
  }

  // Fall planting: always for fall-only crops (garlic), otherwise when the user asks for it.
  if (crop.fallWeeks !== null && (opts.fall || !how)) {
    const date = addWeeks(FFF, -crop.fallWeeks);
    const fallHow = crop.method === 'indoor' && crop.indoorWeeks !== null ? 'transplant' : 'sow';
    const p = makePlanting(crop, frost, { kind: 'fall', how: fallHow, date });
    // A fall planting must go in after the spring planting's harvest has started.
    if (!out.length || date > out[0].inGround) out.push(p);
  }
  return out;
}

const PLANTED = ['crowns', 'cloves', 'slips', 'seed pieces', 'sets or plants'];

/** 'Tomatoes' -> 'tomatoes', but keep proper nouns like 'Swiss chard' and 'Brussels sprouts'. */
export function lowerName(name) {
  const s = String(name);
  return /^(Swiss|Brussels|Thai|Greek)\b/.test(s) ? s.charAt(0) + s.slice(1).toLowerCase() : s.toLowerCase();
}

const TYPE_ORDER = { indoor: 0, buy: 1, harden: 2, transplant: 3, sow: 4, plant: 5, harvest: 6 };

/**
 * Flatten plantings into dated tasks.
 * @param plan { [cropId]: { method, successions, fall, source: 'seed'|'transplant' } }
 */
export function buildTasks(crops, plan, frost) {
  const tasks = [];
  for (const crop of crops) {
    const o = plan[crop.id];
    if (!o) continue;
    for (const p of planCrop(crop, frost, o)) {
      const key = `${crop.id}:${p.kind}${p.n || ''}`;
      const suffix = p.kind === 'succession' ? ` (sowing ${p.n + 1})` : p.kind === 'fall' ? ' for fall' : '';
      const base = { cropId: crop.id, kind: p.kind, n: p.n };
      const name = lowerName(crop.name);
      const one = lowerName(crop.singular);
      const buying = o.source === 'transplant' && p.how === 'transplant';
      const add = (type, date, title, end) => tasks.push({ ...base, id: `${key}:${type}`, type, date, ...(end ? { end } : {}), title: title + suffix });
      if (p.indoor && !buying) {
        add('indoor', p.indoor[0], `Start ${one} seeds indoors`);
        add('harden', p.harden[0], `Harden off ${one} seedlings`, p.harden[1]);
      }
      if (buying) add('buy', addDays(p.inGround, -7), `Buy ${one} transplants`);
      if (p.how === 'transplant') add('transplant', p.inGround, `${buying || p.perennial ? 'Plant' : 'Transplant'} ${name} outdoors`);
      else if (p.perennial || PLANTED.includes(crop.seedLabel)) add('plant', p.inGround, `Plant ${name} (${crop.seedLabel})`);
      else add('sow', p.inGround, `Sow ${name} outdoors`);
      if (!p.tooLate) {
        add('harvest', p.harvest[0], `Harvest ${name}${p.establishYears ? ' (established plants)' : ''}`, p.harvest[1]);
      }
    }
  }
  return tasks.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : TYPE_ORDER[a.type] - TYPE_ORDER[b.type]));
}

/** Tasks that start this week, plus multi-day tasks (hardening, harvests) already under way. */
export function tasksForWeek(tasks, today) {
  const [ws, we] = weekRange(today);
  return tasks.filter((t) => overlaps(t.date, t.end || t.date, ws, we));
}

/** Tasks overlapping a month (0-based). */
export function tasksForMonth(tasks, year, month0) {
  const ms = `${year}-${String(month0 + 1).padStart(2, '0')}-01`;
  const me = addDays(`${month0 === 11 ? year + 1 : year}-${String(month0 === 11 ? 1 : month0 + 2).padStart(2, '0')}-01`, -1);
  return tasks.filter((t) => overlaps(t.date, t.end || t.date, ms, me));
}

/** Date span covering all plantings, for the timeline view. */
export function timelineSpan(rows, frost) {
  let start = addDays(frost.lastFrost, -70);
  let end = addDays(frost.firstFrost, 21);
  for (const r of rows) {
    for (const p of r.plantings) {
      start = minISO(start, p.indoor ? p.indoor[0] : p.inGround);
      end = maxISO(end, p.harvest[1]);
    }
  }
  return { start, end, days: diffDays(start, end) + 1 };
}

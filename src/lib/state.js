// App state shape, defaults and validation. Used on load, on JSON import and by tests.
import { isISODate, isMonthDay } from './dates.js';
import { newBed, SEASONS } from './grid.js';
import { normalizeZone } from './frost.js';

export const SCHEMA = 1;

export function defaultState() {
  return {
    schema: SCHEMA,
    profile: null, // { country: 'US'|'other', zip, zone, lastFrost: 'MM-DD'|null, firstFrost, units: 'ft'|'m' }
    year: null, // planning year; null = automatic
    plan: {}, // cropId -> { plants, method: 'auto'|'transplant'|'sow', source: 'seed'|'transplant', successions, fall }
    customCrops: {}, // cropId -> overrides (bundled crop) or full crop with custom: true
    beds: [],
    history: [], // [{ year, beds: [{ bedId, name, plantings }] }] for crop rotation
    tasksDone: {},
    shoppingChecked: {},
    harvests: [], // [{ id, cropId, date, amount }] amount in the crop's yield unit
    journal: [], // [{ id, date, text, photoIds: [] }]
    household: 2,
    onboarded: false
  };
}

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const str = (v, max = 200) => (typeof v === 'string' ? v.slice(0, max) : '');
const id = (v) => typeof v === 'string' && /^[\w:.-]{1,80}$/.test(v);

function cleanProfile(p) {
  if (!isObj(p)) return null;
  return {
    country: p.country === 'other' ? 'other' : 'US',
    zip: /^\d{5}$/.test(p.zip) ? p.zip : '',
    zone: normalizeZone(p.zone),
    lastFrost: isMonthDay(p.lastFrost) ? p.lastFrost : null,
    firstFrost: isMonthDay(p.firstFrost) ? p.firstFrost : null,
    units: p.units === 'm' ? 'm' : 'ft'
  };
}

function cleanPlanting(p) {
  if (!isObj(p) || !id(p.id) || !id(p.cropId)) return null;
  const n = (v, min = 0) => Math.max(min, Math.floor(Number(v) || 0));
  return { id: p.id, cropId: p.cropId, x: n(p.x), y: n(p.y), w: n(p.w, 1), h: n(p.h, 1), count: n(p.count, 1) };
}

function cleanPlantings(pl) {
  const out = {};
  for (const s of SEASONS) out[s] = (Array.isArray(pl?.[s]) ? pl[s] : []).map(cleanPlanting).filter(Boolean);
  return out;
}

function cleanBed(b) {
  if (!isObj(b) || !id(b.id)) return null;
  const num = (v, d) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Math.min(Number(v), 500) : d);
  const bed = newBed({ ...b, name: str(b.name, 60) || 'Bed' });
  bed.width = num(b.width, bed.width);
  bed.length = num(b.length, bed.length);
  bed.cell = num(b.cell, bed.cell);
  bed.depth = Number.isFinite(Number(b.depth)) && Number(b.depth) >= 0 ? Math.min(Number(b.depth), 200) : bed.depth;
  bed.isNew = Boolean(b.isNew);
  bed.plantings = cleanPlantings(b.plantings);
  return bed;
}

/** Make any loaded or imported object safe to use. Unknown keys are dropped. */
export function sanitizeState(raw) {
  const d = defaultState();
  if (!isObj(raw)) return d;
  if (Number(raw.schema) > SCHEMA) throw new Error('This backup was made by a newer version of Plotwise.');
  const plan = {};
  if (isObj(raw.plan)) {
    for (const [k, v] of Object.entries(raw.plan)) {
      if (!id(k) || !isObj(v)) continue;
      plan[k] = {
        plants: Math.max(0, Math.min(9999, Math.round(Number(v.plants) || 0))),
        method: ['auto', 'transplant', 'sow'].includes(v.method) ? v.method : 'auto',
        source: v.source === 'transplant' ? 'transplant' : 'seed',
        successions: Boolean(v.successions),
        fall: Boolean(v.fall)
      };
    }
  }
  const customCrops = {};
  if (isObj(raw.customCrops)) for (const [k, v] of Object.entries(raw.customCrops)) if (id(k) && isObj(v)) customCrops[k] = v;
  const flags = (o) => {
    const out = {};
    if (isObj(o)) for (const [k, v] of Object.entries(o)) if (v === true && k.length < 120) out[k] = true;
    return out;
  };
  return {
    ...d,
    profile: cleanProfile(raw.profile),
    year: Number.isInteger(raw.year) && raw.year > 1900 && raw.year < 3000 ? raw.year : null,
    plan,
    customCrops,
    beds: (Array.isArray(raw.beds) ? raw.beds : []).map(cleanBed).filter(Boolean),
    history: (Array.isArray(raw.history) ? raw.history : [])
      .filter((h) => isObj(h) && Number.isInteger(h.year))
      .map((h) => ({
        year: h.year,
        beds: (Array.isArray(h.beds) ? h.beds : []).filter((b) => isObj(b) && id(b.bedId)).map((b) => ({ bedId: b.bedId, name: str(b.name, 60), plantings: cleanPlantings(b.plantings) }))
      })),
    tasksDone: flags(raw.tasksDone),
    shoppingChecked: flags(raw.shoppingChecked),
    harvests: (Array.isArray(raw.harvests) ? raw.harvests : [])
      .filter((h) => isObj(h) && id(h.id) && id(h.cropId) && isISODate(h.date) && Number(h.amount) >= 0)
      .map((h) => ({ id: h.id, cropId: h.cropId, date: h.date, amount: Math.round(Number(h.amount) * 100) / 100 })),
    journal: (Array.isArray(raw.journal) ? raw.journal : [])
      .filter((j) => isObj(j) && id(j.id) && isISODate(j.date))
      .map((j) => ({ id: j.id, date: j.date, text: str(j.text, 5000), photoIds: (Array.isArray(j.photoIds) ? j.photoIds : []).filter(id).slice(0, 12) })),
    household: Math.max(1, Math.min(20, Math.round(Number(raw.household) || 2))),
    onboarded: Boolean(raw.onboarded)
  };
}

export function uid(prefix = 'x') {
  return `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}

/** Move this year's layout into history (for rotation warnings) and clear the beds for a new year. */
export function startNewYear(state, year) {
  const entry = { year, beds: state.beds.map((b) => ({ bedId: b.id, name: b.name, plantings: b.plantings })) };
  return {
    ...state,
    history: [...state.history.filter((h) => h.year !== year), entry].sort((a, b) => a.year - b.year).slice(-5),
    beds: state.beds.map((b) => ({ ...b, isNew: false, plantings: { spring: [], summer: [], fall: [] } })),
    year: year + 1,
    tasksDone: {},
    shoppingChecked: {}
  };
}

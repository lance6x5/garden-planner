// Crop database: bundled defaults (data/crops.json) merged with the user's custom crops and edits.
import cropData from '../../data/crops.json' with { type: 'json' };

export const DEFAULT_CROPS = cropData.crops;
export const CROP_DATA_NOTE = 'Values are typical estimates; local conditions vary.';

const DEFAULTS = {
  cat: 'vegetable',
  varieties: '',
  family: 'Other',
  sun: 'full',
  frost: 'tender',
  season: 'warm',
  method: 'direct',
  indoorWeeks: null,
  transplantWeeks: null,
  sowWeeks: 0,
  germDays: [7, 14],
  maturity: [60, 80],
  maturityFrom: 'sow',
  spacing: { inRow: 12, rows: 24 },
  perSquare: 1,
  yield: { amount: 1, unit: 'lb' },
  harvestWeeks: 4,
  succession: null,
  fallWeeks: null,
  perennial: false,
  perennialHarvest: null,
  height: 'medium',
  easy: false,
  container: false,
  space: 'small',
  perPerson: 1,
  seedsPerHole: 1,
  germRate: 0.8,
  perPacket: 50,
  seedLabel: 'seeds',
  packetLabel: 'seed packet',
  companions: [],
  avoid: [],
  tips: '',
  icon: { shape: 'herb', color: '#4c8a2c', accent: '#2e5d1c' }
};

const SHAPE_BY_CAT = { vegetable: 'leafy', herb: 'herb', flower: 'flower', fruit: 'berry' };
export const SUN_LEVELS = { full: 3, part: 2, shade: 1 };
export const SUN_LABELS = { full: 'Full sun (6–8+ h)', part: 'Part sun (4–6 h)', shade: 'Shade tolerant (3–4 h)' };
export const FROST_LABELS = { tender: 'Tender (no frost)', 'half-hardy': 'Half-hardy (light frost)', hardy: 'Hardy (frost OK)' };
export const METHOD_LABELS = { indoor: 'Start indoors', direct: 'Direct sow', both: 'Indoors or direct' };
export const HEX = /^#[0-9a-f]{6}$/i;

const num = (v, fallback) => (Number.isFinite(Number(v)) && v !== '' && v !== null ? Number(v) : fallback);
const numOrNull = (v) => (v === null || v === undefined || v === '' || !Number.isFinite(Number(v)) ? null : Number(v));
const range = (v, fallback) =>
  Array.isArray(v) && v.length === 2 && v.every((x) => Number.isFinite(Number(x)))
    ? [Number(v[0]), Math.max(Number(v[0]), Number(v[1]))]
    : fallback;
const oneOf = (v, list, fallback) => (list.includes(v) ? v : fallback);
const ids = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []);

/** Fill in defaults and coerce types so the rest of the app can trust every field. */
export function normalizeCrop(raw) {
  const c = { ...DEFAULTS, ...(raw || {}) };
  const icon = { ...DEFAULTS.icon, shape: SHAPE_BY_CAT[c.cat] || 'herb', ...(raw?.icon || {}) };
  return {
    ...c,
    id: String(c.id || ''),
    name: String(c.name || 'Unnamed crop').slice(0, 60),
    singular: String(c.singular || c.name || 'plant').slice(0, 60),
    cat: oneOf(c.cat, ['vegetable', 'herb', 'flower', 'fruit'], 'vegetable'),
    sun: oneOf(c.sun, ['full', 'part', 'shade'], 'full'),
    frost: oneOf(c.frost, ['tender', 'half-hardy', 'hardy'], 'tender'),
    season: oneOf(c.season, ['cool', 'warm'], 'warm'),
    method: oneOf(c.method, ['indoor', 'direct', 'both'], 'direct'),
    indoorWeeks: numOrNull(c.indoorWeeks),
    transplantWeeks: numOrNull(c.transplantWeeks),
    sowWeeks: numOrNull(c.sowWeeks),
    germDays: range(c.germDays, DEFAULTS.germDays),
    maturity: range(c.maturity, DEFAULTS.maturity),
    maturityFrom: oneOf(c.maturityFrom, ['sow', 'transplant'], 'sow'),
    spacing: { inRow: Math.max(1, num(c.spacing?.inRow, 12)), rows: Math.max(1, num(c.spacing?.rows, 24)) },
    perSquare: Math.max(0.01, num(c.perSquare, 1)),
    yield: { amount: Math.max(0, num(c.yield?.amount, 1)), unit: String(c.yield?.unit || 'lb').slice(0, 20) },
    harvestWeeks: Math.max(1, num(c.harvestWeeks, 4)),
    succession: numOrNull(c.succession),
    fallWeeks: numOrNull(c.fallWeeks),
    perennial: Boolean(c.perennial),
    height: oneOf(c.height, ['short', 'medium', 'tall'], 'medium'),
    easy: Boolean(c.easy),
    container: Boolean(c.container),
    space: oneOf(c.space, ['small', 'medium', 'large'], 'small'),
    perPerson: Math.max(0, num(c.perPerson, 1)),
    seedsPerHole: Math.max(1, num(c.seedsPerHole, 1)),
    germRate: Math.min(1, Math.max(0.05, num(c.germRate, 0.8))),
    perPacket: Math.max(1, num(c.perPacket, 50)),
    companions: ids(c.companions),
    avoid: ids(c.avoid),
    icon: {
      shape: String(icon.shape),
      color: HEX.test(icon.color) ? icon.color : DEFAULTS.icon.color,
      accent: HEX.test(icon.accent) ? icon.accent : DEFAULTS.icon.accent
    }
  };
}

/**
 * Merge defaults with user data. `custom` maps id -> partial overrides (for bundled crops) or a full
 * crop (custom: true) for user-added ones. Returns a sorted array of normalized crops.
 */
export function mergeCrops(custom = {}) {
  const out = new Map();
  for (const c of DEFAULT_CROPS) {
    const o = custom[c.id];
    out.set(c.id, normalizeCrop(o ? { ...c, ...o, id: c.id, edited: true } : c));
  }
  for (const [id, o] of Object.entries(custom)) {
    if (!out.has(id) && o && o.custom) out.set(id, normalizeCrop({ ...o, id, custom: true }));
  }
  return [...out.values()].sort((a, b) => a.name.localeCompare(b.name));
}

export function cropMap(crops) {
  return new Map(crops.map((c) => [c.id, c]));
}

/** URL/id-safe slug. */
export function slugify(s) {
  return String(s)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
}

/** Two crops are a "good" pair if either lists the other as a companion, "bad" if either avoids the other. */
export function relation(a, b) {
  if (!a || !b || a.id === b.id) return null;
  if (a.avoid.includes(b.id) || b.avoid.includes(a.id)) return 'avoid';
  if (a.companions.includes(b.id) || b.companions.includes(a.id)) return 'good';
  return null;
}

/** Filter crops for the browser. */
export function filterCrops(crops, f = {}) {
  const q = String(f.q || '').trim().toLowerCase();
  return crops.filter((c) => {
    if (q && !`${c.name} ${c.singular} ${c.family} ${c.varieties}`.toLowerCase().includes(q)) return false;
    if (f.easy && !c.easy) return false;
    if (f.container && !c.container) return false;
    if (f.season && c.season !== f.season) return false;
    if (f.cat && c.cat !== f.cat) return false;
    if (f.space && c.space !== f.space) return false;
    // Sun filter = "I have this much sun": show crops that need no more than that.
    if (f.sun && SUN_LEVELS[c.sun] > SUN_LEVELS[f.sun]) return false;
    return true;
  });
}

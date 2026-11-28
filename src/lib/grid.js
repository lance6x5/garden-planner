// Garden-bed grid: how much room each crop takes, what fits, and layout warnings
// (crowding, companion conflicts, shading, sun mismatch, crop rotation).
import { SUN_LEVELS, relation } from './crops.js';

export const SEASONS = ['spring', 'summer', 'fall'];
export const SEASON_LABELS = { spring: 'Spring', summer: 'Summer', fall: 'Fall' };
export const BED_TYPES = { raised: 'Raised bed', inground: 'In-ground rows', container: 'Container' };
const IN_PER_M = 39.3701;
const HEIGHT = { short: 1, medium: 2, tall: 3 };
/** How far (in grid cells) a tall crop's shade reaches. */
export const SHADE_REACH = 2;

export function newBed(partial = {}) {
  const unit = partial.unit === 'm' ? 'm' : 'ft';
  return {
    id: partial.id || `bed-${Math.random().toString(36).slice(2, 9)}`,
    name: partial.name || 'Bed 1',
    type: BED_TYPES[partial.type] ? partial.type : 'raised',
    unit,
    width: partial.width ?? (unit === 'm' ? 1.2 : 4),
    length: partial.length ?? (unit === 'm' ? 2.4 : 8),
    cell: partial.cell ?? (unit === 'm' ? 0.3 : 1),
    depth: partial.depth ?? (unit === 'm' ? 30 : 12), // inches for ft beds, cm for m beds
    isNew: partial.isNew ?? true,
    sun: SUN_LEVELS[partial.sun] ? partial.sun : 'full',
    south: ['top', 'bottom', 'left', 'right'].includes(partial.south) ? partial.south : 'bottom',
    plantings: partial.plantings || { spring: [], summer: [], fall: [] }
  };
}

/** Grid size of a bed in cells (partial cells at the edge are not used). */
export function gridSize(bed) {
  const cell = Math.max(0.05, Number(bed.cell) || 1);
  return {
    cols: Math.max(1, Math.min(60, Math.floor(Number(bed.width) / cell + 1e-6))),
    rows: Math.max(1, Math.min(60, Math.floor(Number(bed.length) / cell + 1e-6)))
  };
}

/** Grid cell side in inches. */
export function cellInches(bed) {
  return bed.unit === 'm' ? bed.cell * IN_PER_M : bed.cell * 12;
}

/** Square feet covered by n cells. */
export function cellsToSqFt(bed, n) {
  const ft = cellInches(bed) / 12;
  return n * ft * ft;
}

/**
 * The block of cells one "unit" of a crop needs and how many plants it holds.
 * Small crops pack several plants into one cell; big crops (squash) need several cells for one plant.
 * @returns {{ w: number, h: number, plants: number }}
 */
export function footprint(crop, bed) {
  const perCell = crop.perSquare * cellsToSqFt(bed, 1);
  if (perCell >= 0.99) return { w: 1, h: 1, plants: Math.max(1, Math.floor(perCell + 0.01)) };
  const cells = 1 / perCell;
  const w = Math.max(1, Math.ceil(Math.sqrt(cells) - 0.01));
  const h = Math.max(1, Math.ceil(cells / w - 0.01));
  return { w, h, plants: 1 };
}

/** Plants that fit in a w x h block of cells. */
export function capacity(crop, bed, w, h) {
  return Math.max(1, Math.floor(crop.perSquare * cellsToSqFt(bed, w * h) + 0.01));
}

/** How many plants of a crop fit in the whole bed (ignoring other crops). */
export function bedCapacity(crop, bed) {
  const { cols, rows } = gridSize(bed);
  const f = footprint(crop, bed);
  if (f.w === 1 && f.h === 1) return cols * rows * f.plants;
  const a = Math.floor(cols / f.w) * Math.floor(rows / f.h);
  const b = Math.floor(cols / f.h) * Math.floor(rows / f.w);
  return Math.max(a, b);
}

export function inBounds(bed, x, y, w, h) {
  const { cols, rows } = gridSize(bed);
  return x >= 0 && y >= 0 && x + w <= cols && y + h <= rows;
}

export function rectsOverlap(a, b) {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

/** True if a w x h block at (x, y) is inside the bed and doesn't overlap other plantings. */
export function canPlace(bed, plantings, x, y, w, h, ignoreId = null) {
  if (!inBounds(bed, x, y, w, h)) return false;
  const r = { x, y, w, h };
  return !plantings.some((p) => p.id !== ignoreId && rectsOverlap(p, r));
}

/** Find the first free spot for a w x h block (row by row), or null. */
export function findSpot(bed, plantings, w, h, near = null) {
  const { cols, rows } = gridSize(bed);
  const spots = [];
  for (let y = 0; y + h <= rows; y++) for (let x = 0; x + w <= cols; x++) if (canPlace(bed, plantings, x, y, w, h)) spots.push({ x, y });
  if (!spots.length) return null;
  if (!near) return spots[0];
  return spots.sort((a, b) => Math.hypot(a.x - near.x, a.y - near.y) - Math.hypot(b.x - near.x, b.y - near.y))[0];
}

/** Create a planting of a crop at (x, y) sized to one footprint, or null if it doesn't fit there. */
export function placeCrop(bed, plantings, crop, x, y) {
  const f = footprint(crop, bed);
  for (const [w, h] of f.w === f.h ? [[f.w, f.h]] : [[f.w, f.h], [f.h, f.w]]) {
    if (canPlace(bed, plantings, x, y, w, h)) {
      return { id: `p-${Math.random().toString(36).slice(2, 9)}`, cropId: crop.id, x, y, w, h, count: capacity(crop, bed, w, h) };
    }
  }
  return null;
}

/** Edge-or-corner touching (or overlapping) rectangles. */
export function touching(a, b) {
  const gx = Math.max(a.x - (b.x + b.w), b.x - (a.x + a.w));
  const gy = Math.max(a.y - (b.y + b.h), b.y - (a.y + a.h));
  return gx <= 0 && gy <= 0;
}

/**
 * Does `tall` cast shade on `short`? Sun comes from the bed's south side, so a tall crop shades
 * whatever is within SHADE_REACH cells on its north side.
 */
export function shades(tall, short, south) {
  const overlapX = tall.x < short.x + short.w && short.x < tall.x + tall.w;
  const overlapY = tall.y < short.y + short.h && short.y < tall.y + tall.h;
  switch (south) {
    case 'bottom': // south = larger y; tall is south of short
      return overlapX && tall.y >= short.y + short.h && tall.y - (short.y + short.h) < SHADE_REACH;
    case 'top':
      return overlapX && tall.y + tall.h <= short.y && short.y - (tall.y + tall.h) < SHADE_REACH;
    case 'right':
      return overlapY && tall.x >= short.x + short.w && tall.x - (short.x + short.w) < SHADE_REACH;
    case 'left':
      return overlapY && tall.x + tall.w <= short.x && short.x - (tall.x + tall.w) < SHADE_REACH;
    default:
      return false;
  }
}

/** Families grown in a bed in a given year's history entry. */
export function familiesInHistory(history, year, bedId, byId) {
  const entry = (history || []).find((h) => h.year === year);
  const bed = entry?.beds?.find((b) => b.bedId === bedId);
  if (!bed) return new Set();
  const fams = new Set();
  for (const s of SEASONS) for (const p of bed.plantings?.[s] || []) {
    const c = byId.get(p.cropId);
    if (c && !c.perennial && c.family && c.family !== 'Other') fams.add(c.family);
  }
  return fams;
}

/**
 * Warnings and good pairings for every planting in one bed/season.
 * @returns Map<plantingId, { warnings: {type, text}[], goods: string[] }>
 */
export function analyzeBed(bed, season, byId, lastYearFamilies = new Set()) {
  const list = bed.plantings?.[season] || [];
  const out = new Map(list.map((p) => [p.id, { warnings: [], goods: [] }]));
  const add = (p, type, text) => {
    const r = out.get(p.id);
    if (!r.warnings.some((w) => w.type === type && w.text === text)) r.warnings.push({ type, text });
  };
  for (const p of list) {
    const c = byId.get(p.cropId);
    if (!c) continue;
    const cap = capacity(c, bed, p.w, p.h);
    if (p.count > cap) add(p, 'crowded', `Overcrowded: ${p.count} plants in room for ${cap}.`);
    if (SUN_LEVELS[c.sun] > SUN_LEVELS[bed.sun]) add(p, 'sun', `${c.name} wants ${c.sun === 'full' ? 'full sun' : 'at least part sun'}; this bed is ${bed.sun === 'part' ? 'part sun' : 'shady'}.`);
    if (lastYearFamilies.has(c.family) && !c.perennial) add(p, 'rotation', `Rotation: the ${c.family} family grew in this bed last year.`);
  }
  for (let i = 0; i < list.length; i++) {
    for (let j = i + 1; j < list.length; j++) {
      const a = list[i];
      const b = list[j];
      const ca = byId.get(a.cropId);
      const cb = byId.get(b.cropId);
      if (!ca || !cb) continue;
      if (touching(a, b)) {
        const rel = relation(ca, cb);
        if (rel === 'avoid') {
          add(a, 'avoid', `Bad neighbour: ${cb.name}.`);
          add(b, 'avoid', `Bad neighbour: ${ca.name}.`);
        } else if (rel === 'good') {
          if (!out.get(a.id).goods.includes(cb.name)) out.get(a.id).goods.push(cb.name);
          if (!out.get(b.id).goods.includes(ca.name)) out.get(b.id).goods.push(ca.name);
        }
      }
      for (const [t, s, ct, cs] of [[a, b, ca, cb], [b, a, cb, ca]]) {
        if (HEIGHT[ct.height] === 3 && HEIGHT[cs.height] < 3 && shades(t, s, bed.south)) {
          add(s, 'shade', `Shaded by tall ${ct.name} on its south side.`);
        }
      }
    }
  }
  return out;
}

/** Plants per crop across a bed's plantings for a season (or all seasons). */
export function bedCounts(bed, seasons = SEASONS) {
  const counts = {};
  for (const s of seasons) for (const p of bed.plantings?.[s] || []) counts[p.cropId] = (counts[p.cropId] || 0) + (Number(p.count) || 0);
  return counts;
}

/**
 * Soil to fill a new raised bed or container.
 * @returns {{ cuFt: number, cuYd: number, liters: number }}
 */
export function soilVolume(bed) {
  const w = Math.max(0, Number(bed.width) || 0);
  const l = Math.max(0, Number(bed.length) || 0);
  const d = Math.max(0, Number(bed.depth) || 0);
  const cuFt = bed.unit === 'm' ? w * l * (d / 100) * 35.3147 : w * l * (d / 12);
  return { cuFt: round1(cuFt), cuYd: Math.round((cuFt / 27) * 100) / 100, liters: Math.round(cuFt * 28.3168) };
}

const round1 = (n) => Math.round(n * 10) / 10;

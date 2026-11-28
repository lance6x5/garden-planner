import { describe, it, expect } from 'vitest';
import { mergeCrops, cropMap } from '../src/lib/crops.js';
import { newBed, gridSize, footprint, capacity, bedCapacity, canPlace, placeCrop, findSpot, analyzeBed, shades, soilVolume, familiesInHistory, bedCounts } from '../src/lib/grid.js';

const by = cropMap(mergeCrops());
const bed = newBed({ id: 'b1', width: 4, length: 8 });

describe('grid spacing and fit', () => {
  it('sizes the grid from bed dimensions and cell size', () => {
    expect(gridSize(bed)).toEqual({ cols: 4, rows: 8 });
    expect(gridSize(newBed({ width: 4.5, length: 3, cell: 0.5 }))).toEqual({ cols: 9, rows: 6 });
    expect(gridSize(newBed({ unit: 'm', width: 1.2, length: 2.4 }))).toEqual({ cols: 4, rows: 8 });
  });

  it('packs small crops per square and gives big crops several squares', () => {
    expect(footprint(by.get('carrot'), bed)).toEqual({ w: 1, h: 1, plants: 16 });
    expect(footprint(by.get('lettuce'), bed)).toEqual({ w: 1, h: 1, plants: 4 });
    expect(footprint(by.get('tomato'), bed)).toEqual({ w: 2, h: 2, plants: 1 });
    expect(footprint(by.get('zucchini'), bed)).toEqual({ w: 3, h: 3, plants: 1 });
    expect(footprint(by.get('pumpkin'), bed)).toEqual({ w: 4, h: 4, plants: 1 });
    expect(footprint(by.get('sunflower'), bed)).toEqual({ w: 2, h: 1, plants: 1 });
    // 0.3 m squares are a little under 1 sq ft.
    expect(footprint(by.get('carrot'), newBed({ unit: 'm' })).plants).toBe(15);
    // 6-inch squares hold a quarter as many.
    expect(footprint(by.get('carrot'), newBed({ cell: 0.5 })).plants).toBe(4);
  });

  it('counts how many plants fit', () => {
    expect(capacity(by.get('carrot'), bed, 2, 1)).toBe(32);
    expect(capacity(by.get('zucchini'), bed, 3, 3)).toBe(1);
    expect(bedCapacity(by.get('tomato'), bed)).toBe(8);
    expect(bedCapacity(by.get('zucchini'), bed)).toBe(2);
    expect(bedCapacity(by.get('pumpkin'), bed)).toBe(2);
  });

  it('places crops only where they fit', () => {
    const p = placeCrop(bed, [], by.get('tomato'), 0, 0);
    expect(p).toBeTruthy();
    expect([p.w, p.h, p.count]).toEqual([2, 2, 1]);
    expect(canPlace(bed, [p], 1, 1, 1, 1)).toBe(false);
    expect(canPlace(bed, [p], 2, 0, 2, 2)).toBe(true);
    expect(placeCrop(bed, [p], by.get('tomato'), 3, 0)).toBeNull(); // would hang off the edge
    const sun = placeCrop(bed, [], by.get('sunflower'), 3, 0); // rotated to fit the last column
    expect([sun.w, sun.h]).toEqual([1, 2]);
    expect(findSpot(bed, [p], 2, 2)).toEqual({ x: 2, y: 0 });
  });
});

describe('layout warnings', () => {
  const plantings = [
    { id: 'tom', cropId: 'tomato', x: 0, y: 0, w: 2, h: 2, count: 1 },
    { id: 'pot', cropId: 'potato', x: 2, y: 0, w: 1, h: 1, count: 1 },
    { id: 'bas', cropId: 'basil', x: 0, y: 2, w: 1, h: 1, count: 4 },
    { id: 'let', cropId: 'lettuce', x: 2, y: 4, w: 1, h: 1, count: 9 },
    { id: 'corn', cropId: 'sweet-corn', x: 2, y: 5, w: 2, h: 2, count: 4 }
  ];
  const b = { ...bed, sun: 'part', south: 'bottom', plantings: { spring: plantings, summer: [], fall: [] } };
  const res = analyzeBed(b, 'spring', by, new Set(['Solanaceae']));
  const types = (id) => res.get(id).warnings.map((w) => w.type);

  it('flags companion conflicts on both plants and highlights good pairs', () => {
    expect(types('tom')).toContain('avoid');
    expect(types('pot')).toContain('avoid');
    expect(res.get('bas').goods).toContain('Tomatoes');
    expect(res.get('tom').goods).toContain('Basil');
  });

  it('flags overcrowding, sun mismatch, shading and rotation', () => {
    expect(types('let')).toContain('crowded');
    expect(types('tom')).toContain('sun');
    expect(types('let')).toContain('shade');
    expect(types('tom')).toContain('rotation');
    expect(types('bas')).not.toContain('rotation');
  });

  it('computes shade from the marked south side', () => {
    const tall = { x: 0, y: 3, w: 1, h: 1 };
    const short = { x: 0, y: 2, w: 1, h: 1 };
    expect(shades(tall, short, 'bottom')).toBe(true);
    expect(shades(tall, short, 'top')).toBe(false);
    expect(shades({ x: 0, y: 5, w: 1, h: 1 }, short, 'bottom')).toBe(false); // too far away
    expect(shades({ x: 3, y: 0, w: 1, h: 1 }, { x: 2, y: 0, w: 1, h: 1 }, 'right')).toBe(true);
  });

  it("reads last year's families from history", () => {
    const history = [{ year: 2026, beds: [{ bedId: 'b1', plantings: { spring: [{ cropId: 'tomato' }, { cropId: 'asparagus' }], summer: [], fall: [] } }] }];
    expect([...familiesInHistory(history, 2026, 'b1', by)]).toEqual(['Solanaceae']);
    expect(familiesInHistory(history, 2025, 'b1', by).size).toBe(0);
    expect(bedCounts(b)).toEqual({ tomato: 1, potato: 1, basil: 4, lettuce: 9, 'sweet-corn': 4 });
  });
});

describe('soil volume', () => {
  it('computes cubic feet and yards for a raised bed', () => {
    expect(soilVolume(newBed({ width: 4, length: 8, depth: 12 }))).toEqual({ cuFt: 32, cuYd: 1.19, liters: 906 });
    expect(soilVolume(newBed({ unit: 'm', width: 1, length: 2, depth: 30 })).liters).toBe(600);
  });
});

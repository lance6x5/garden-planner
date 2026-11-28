import { describe, it, expect } from 'vitest';
import { mergeCrops, cropMap } from '../src/lib/crops.js';
import { shoppingList, shoppingText, plantTotals } from '../src/lib/shopping.js';
import { harvestEstimates, actualByCrop, seasonTotals, weeklySeries, toCropUnit, logUnits } from '../src/lib/harvest.js';
import { defaultState, sanitizeState, startNewYear } from '../src/lib/state.js';
import { buildBackup, parseBackup } from '../src/lib/backup.js';
import { newBed } from '../src/lib/grid.js';
import { fitSize } from '../src/lib/photo.js';
import { cropIconSvg, ICON_SHAPES } from '../src/lib/icons.js';

const crops = mergeCrops();
const by = cropMap(crops);
const FROST = { lastFrost: '2027-04-15', firstFrost: '2027-10-20' };
const bed = newBed({
  id: 'b1',
  name: 'Back bed',
  width: 4,
  length: 8,
  depth: 12,
  isNew: true,
  plantings: { spring: [{ id: 'p1', cropId: 'carrot', x: 0, y: 0, w: 2, h: 1, count: 32 }], summer: [{ id: 'p2', cropId: 'tomato', x: 0, y: 0, w: 2, h: 2, count: 1 }], fall: [] }
});

describe('shopping list', () => {
  const plan = { tomato: { plants: 4, source: 'transplant' }, carrot: { plants: 10 }, basil: { plants: 3 } };

  it('uses layout counts first, then planned counts', () => {
    const { totals, fromLayout } = plantTotals([bed], plan);
    expect(totals).toEqual({ carrot: 32, tomato: 1, basil: 3 });
    expect(fromLayout.has('basil')).toBe(false);
  });

  it('lists seeds, packets, transplants and soil', () => {
    const list = shoppingList(crops, [bed], plan);
    const carrot = list.items.find((i) => i.cropId === 'carrot');
    expect(carrot).toMatchObject({ plants: 32, source: 'seed', seeds: 200, packets: 1 });
    const tomato = list.items.find((i) => i.cropId === 'tomato');
    expect(tomato).toMatchObject({ source: 'transplant', transplants: 1, seeds: 0 });
    expect(list.soil).toEqual([{ bedId: 'b1', name: 'Back bed', cuFt: 32, cuYd: 1.19, liters: 906 }]);
    expect(shoppingText(list)).toContain('Back bed: 32 cu ft');
  });
});

describe('harvest', () => {
  const logs = [
    { id: 'h1', cropId: 'tomato', date: '2027-07-05', amount: 2 },
    { id: 'h2', cropId: 'tomato', date: '2027-07-07', amount: 1.5 },
    { id: 'h3', cropId: 'tomato', date: '2027-07-20', amount: 3 },
    { id: 'h4', cropId: 'lettuce', date: '2027-05-01', amount: 2 },
    { id: 'h5', cropId: 'tomato', date: '2026-08-01', amount: 9 }
  ];

  it('estimates harvest windows and yield from the plan', () => {
    const rows = harvestEstimates(crops, { tomato: { plants: 4 } }, [], FROST);
    expect(rows[0]).toMatchObject({ cropId: 'tomato', plants: 4, expected: 40, unit: 'lb' });
    expect(rows[0].windows[0].start).toBe('2027-06-28');
  });

  it('totals actual harvests per crop, unit and week', () => {
    expect(actualByCrop(logs, 2027)).toEqual({ tomato: 6.5, lettuce: 2 });
    expect(seasonTotals(logs, crops, 2027)).toEqual({ lb: 6.5, heads: 2 });
    const s = weeklySeries(logs, crops, { cropId: 'tomato', year: 2027 });
    expect(s.map((x) => x.week)).toEqual(['2027-07-05', '2027-07-12', '2027-07-19']);
    expect(s.map((x) => x.amount)).toEqual([3.5, 0, 3]);
    expect(s[2].cumulative).toBe(6.5);
  });

  it('converts weights to the crop unit', () => {
    expect(toCropUnit(1, 'kg', by.get('tomato'))).toBe(2.2);
    expect(toCropUnit(8, 'oz', by.get('tomato'))).toBe(0.5);
    expect(toCropUnit(3, 'heads', by.get('lettuce'))).toBe(3);
    expect(logUnits(by.get('lettuce'))).toEqual(['heads']);
  });
});

describe('state, backup and reset', () => {
  it('sanitizes junk and keeps valid data', () => {
    const s = sanitizeState({
      profile: { zip: '02139', zone: '6B', lastFrost: '04-20', firstFrost: 'nope' },
      plan: { tomato: { plants: '3', method: 'weird' }, '<script>': {} },
      beds: [bed, { id: 'bad id!' }],
      harvests: [{ id: 'h1', cropId: 'tomato', date: '2027-07-01', amount: 2 }, { id: 'h2', cropId: 'tomato', date: 'x', amount: 1 }],
      household: 99
    });
    expect(s.profile).toEqual({ country: 'US', zip: '02139', zone: '6b', lastFrost: '04-20', firstFrost: null, units: 'ft' });
    expect(s.plan).toEqual({ tomato: { plants: 3, method: 'auto', source: 'seed', successions: false, fall: false } });
    expect(s.beds).toHaveLength(1);
    expect(s.beds[0].plantings.spring[0].count).toBe(32);
    expect(s.harvests).toHaveLength(1);
    expect(s.household).toBe(20);
    expect(sanitizeState(null)).toEqual(defaultState());
    expect(() => sanitizeState({ schema: 99 })).toThrow();
  });

  it('round-trips a backup with photos and rejects other files', () => {
    const state = sanitizeState({ ...defaultState(), beds: [bed], journal: [{ id: 'j1', date: '2027-05-01', text: 'First sprouts', photoIds: ['ph1'] }] });
    const text = buildBackup(state, { ph1: 'data:image/jpeg;base64,AAAA', evil: 'javascript:alert(1)' });
    const back = parseBackup(text);
    expect(back.state.journal[0].text).toBe('First sprouts');
    expect(back.state.beds[0].name).toBe('Back bed');
    expect(Object.keys(back.photos)).toEqual(['ph1']);
    expect(() => parseBackup('{"app":"other"}')).toThrow("isn't a Plotwise backup");
    expect(() => parseBackup('not json')).toThrow('valid JSON');
  });

  it('archives a year for crop rotation and clears the beds', () => {
    const s = startNewYear(sanitizeState({ beds: [bed] }), 2027);
    expect(s.year).toBe(2028);
    expect(s.history[0].year).toBe(2027);
    expect(s.history[0].beds[0].plantings.spring).toHaveLength(1);
    expect(s.beds[0].plantings.spring).toHaveLength(0);
    expect(s.beds[0].isNew).toBe(false);
  });
});

describe('misc', () => {
  it('fits photos inside the max size', () => {
    expect(fitSize(4000, 3000)).toEqual({ width: 1280, height: 960 });
    expect(fitSize(800, 600)).toEqual({ width: 800, height: 600 });
  });

  it('draws an original icon for every crop', () => {
    for (const c of crops) {
      expect(ICON_SHAPES).toContain(c.icon.shape);
      expect(cropIconSvg(c)).toMatch(/^<svg [^>]+>.*<\/svg>$/);
    }
  });
});

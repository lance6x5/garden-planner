import { describe, it, expect } from 'vitest';
import { mergeCrops, cropMap, normalizeCrop, filterCrops, relation } from '../src/lib/crops.js';
import { calculate, plantsForHarvest, plantsForHousehold, seedsNeeded, packetsNeeded, defaultHarvestPerPerson } from '../src/lib/quantity.js';
import { suggestGarden, sunFromHours } from '../src/lib/quiz.js';

const crops = mergeCrops();
const by = cropMap(crops);

describe('crop database', () => {
  it('bundles about 60 crops with valid companion references', () => {
    expect(crops.length).toBeGreaterThanOrEqual(55);
    for (const c of crops) {
      for (const id of [...c.companions, ...c.avoid]) expect(by.has(id)).toBe(true);
      expect(c.maturity[0] <= c.maturity[1]).toBe(true);
      expect(c.perSquare > 0).toBe(true);
    }
  });

  it('merges user edits and custom crops', () => {
    const merged = cropMap(mergeCrops({ tomato: { perPacket: 10 }, 'my-bean': { custom: true, name: 'My Bean', cat: 'vegetable' } }));
    expect(merged.get('tomato').perPacket).toBe(10);
    expect(merged.get('tomato').edited).toBe(true);
    expect(merged.get('my-bean').name).toBe('My Bean');
    expect(normalizeCrop({ id: 'x', germRate: 7, icon: { color: 'red' } }).germRate).toBe(1);
  });

  it('filters by sun, season, containers and beginners', () => {
    const shade = filterCrops(crops, { sun: 'shade' });
    expect(shade.every((c) => c.sun === 'shade')).toBe(true);
    const easyPots = filterCrops(crops, { easy: true, container: true, season: 'cool' });
    expect(easyPots.some((c) => c.id === 'lettuce')).toBe(true);
    expect(easyPots.some((c) => c.id === 'tomato')).toBe(false);
    expect(relation(by.get('tomato'), by.get('basil'))).toBe('good');
    expect(relation(by.get('bush-bean'), by.get('onion'))).toBe('avoid');
  });
});

describe('quantities and seeds', () => {
  it('estimates plants from desired harvest and yield per plant', () => {
    expect(plantsForHarvest(by.get('tomato'), 40)).toBe(4);
    expect(plantsForHarvest(by.get('tomato'), 41)).toBe(5);
    expect(plantsForHarvest(by.get('tomato'), 1)).toBe(1);
    expect(plantsForHarvest(by.get('tomato'), 0)).toBe(0);
  });

  it('estimates plants for a household', () => {
    expect(plantsForHousehold(by.get('carrot'), 3, 'lots')).toBe(240);
    expect(plantsForHousehold(by.get('zucchini'), 4, 'some')).toBe(2);
    expect(plantsForHousehold(by.get('zucchini'), 1, 'some')).toBe(1);
    expect(plantsForHousehold(by.get('zucchini'), 4, 'none')).toBe(0);
  });

  it('accounts for germination rate, seeds per hole and a buffer', () => {
    expect(seedsNeeded(by.get('tomato'), 4)).toBe(6); // 4 x 1.25 / 0.85 = 5.9
    expect(seedsNeeded(by.get('carrot'), 240)).toBe(1500); // 240 x 3 x 1.25 / 0.6
    expect(seedsNeeded(by.get('tomato'), 4, 0)).toBe(5);
    expect(packetsNeeded(by.get('carrot'), 1500)).toBe(3);
    expect(packetsNeeded(by.get('carrot'), 0)).toBe(0);
    expect(packetsNeeded(by.get('garlic'), 13)).toBe(2); // seed bulbs of ~8 cloves
  });

  it('runs the full calculator', () => {
    const r = calculate(by.get('tomato'), { household: 2 });
    expect(defaultHarvestPerPerson(by.get('tomato'))).toBe(20);
    expect(r).toEqual({ harvestPerPerson: 20, totalHarvest: 40, plants: 4, seeds: 6, packets: 1, area: 16, expected: 40 });
  });
});

describe('plan my garden quiz', () => {
  it('maps sun hours to sun levels', () => {
    expect(sunFromHours(8)).toBe('full');
    expect(sunFromHours(5)).toBe('part');
    expect(sunFromHours(2)).toBe('shade');
  });

  it('suggests crops that suit the sun and scales to the space', () => {
    const r = suggestGarden(crops, { household: 2, space: 32, sunHours: 5, appetite: { lettuce: 'lots', tomato: 'some', kale: 'some', carrot: 'none' } });
    expect(r.sun).toBe('part');
    expect(r.picks.map((p) => p.cropId)).toEqual(['lettuce', 'kale']);
    expect(r.skipped[0]).toEqual({ cropId: 'tomato', reason: 'needs more sun (6+ hours)' });
    expect(r.totalArea <= 32).toBe(true);

    const tight = suggestGarden(crops, { household: 4, space: 20, sunHours: 8, appetite: { zucchini: 'lots', lettuce: 'some', radish: 'some' } });
    expect(tight.picks.some((p) => p.cropId === 'zucchini')).toBe(false);
    expect(tight.totalArea <= 20).toBe(true);
  });
});

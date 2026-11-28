// "Plan my garden" quiz: suggest crops and quantities from household size, appetite, space and sun.
import { SUN_LEVELS } from './crops.js';
import { plantsForHousehold, areaNeeded, APPETITE } from './quantity.js';

/** Crops asked about in the quiz (popular, beginner-friendly picks). */
export const QUIZ_CROPS = [
  'tomato', 'cherry-tomato', 'pepper', 'lettuce', 'spinach', 'kale', 'carrot', 'radish', 'bush-bean',
  'pea', 'cucumber', 'zucchini', 'onion', 'garlic', 'potato', 'basil', 'strawberry', 'sweet-corn'
];

export function sunFromHours(hours) {
  const h = Number(hours);
  if (h >= 6) return 'full';
  if (h >= 4) return 'part';
  return 'shade';
}

/**
 * @param crops normalized crops
 * @param answers { household, space (sq ft), sunHours, appetite: { [id]: 'none'|'some'|'lots' }, containersOnly }
 * @returns { picks: [{ cropId, plants, area, appetite }], skipped: [{ cropId, reason }], totalArea, scaled, sun }
 */
export function suggestGarden(crops, answers) {
  const byId = new Map(crops.map((c) => [c.id, c]));
  const sun = sunFromHours(answers.sunHours);
  const space = Math.max(0, Number(answers.space) || 0);
  const household = Math.max(1, Math.floor(Number(answers.household) || 1));
  const picks = [];
  const skipped = [];

  for (const [id, appetite] of Object.entries(answers.appetite || {})) {
    const crop = byId.get(id);
    if (!crop || !APPETITE[appetite]) continue;
    if (SUN_LEVELS[crop.sun] > SUN_LEVELS[sun]) {
      skipped.push({ cropId: id, reason: `needs more sun (${crop.sun === 'full' ? '6+' : '4+'} hours)` });
      continue;
    }
    if (answers.containersOnly && !crop.container) {
      skipped.push({ cropId: id, reason: 'not a good container crop' });
      continue;
    }
    const plants = plantsForHousehold(crop, household, appetite);
    picks.push({ cropId: id, plants, area: areaNeeded(crop, plants), appetite, easy: crop.easy, space: crop.space });
  }

  // Lots-of first, then beginner-friendly, then smaller footprint.
  picks.sort((a, b) => APPETITE[b.appetite] - APPETITE[a.appetite] || Number(b.easy) - Number(a.easy) || a.area - b.area);

  let totalArea = sum(picks.map((p) => p.area));
  let scaled = false;
  if (space > 0 && totalArea > space) {
    // In small gardens, drop the space hogs first.
    if (space < 50) {
      for (const p of [...picks]) {
        if (totalArea <= space) break;
        if (p.space === 'large') {
          picks.splice(picks.indexOf(p), 1);
          skipped.push({ cropId: p.cropId, reason: 'needs more room than you have' });
          totalArea = sum(picks.map((x) => x.area));
        }
      }
    }
    if (totalArea > space) {
      const f = space / totalArea;
      for (const p of picks) {
        const crop = byId.get(p.cropId);
        p.plants = Math.max(1, Math.floor(p.plants * f));
        p.area = areaNeeded(crop, p.plants);
      }
      scaled = true;
      totalArea = sum(picks.map((p) => p.area));
    }
  }
  return { picks, skipped, totalArea: Math.round(totalArea * 10) / 10, scaled, sun, space };
}

const sum = (xs) => xs.reduce((a, b) => a + b, 0);

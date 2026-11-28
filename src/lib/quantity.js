// How many plants, seeds and packets to grow a target harvest.

export const APPETITE = { none: 0, some: 1, lots: 2 };
export const DEFAULT_BUFFER = 0.25; // 25% extra seed for losses, thinning and pests

/** Default harvest a household member eats in a season, in the crop's yield unit. */
export function defaultHarvestPerPerson(crop, appetite = 'some') {
  return round2(crop.perPerson * crop.yield.amount * (APPETITE[appetite] ?? 1));
}

/** Plants needed for a desired total harvest (in the crop's yield unit). Always at least 1 if anything is wanted. */
export function plantsForHarvest(crop, totalHarvest) {
  const want = Number(totalHarvest);
  if (!(want > 0) || !(crop.yield.amount > 0)) return 0;
  return Math.max(1, Math.ceil(want / crop.yield.amount - 1e-9));
}

/** Plants for a household: household size x appetite x plants-per-person guidance. */
export function plantsForHousehold(crop, household, appetite = 'some') {
  const people = Math.max(0, Math.floor(Number(household) || 0));
  const factor = APPETITE[appetite] ?? 1;
  if (!people || !factor) return 0;
  return Math.max(1, Math.ceil(people * crop.perPerson * factor - 1e-9));
}

/**
 * Seeds to sow for a number of plants, allowing for germination rate and an extra buffer.
 * seeds = plants x seedsPerHole / germRate x (1 + buffer), rounded up.
 */
export function seedsNeeded(crop, plants, buffer = DEFAULT_BUFFER) {
  const n = Math.max(0, Math.ceil(Number(plants) || 0));
  if (!n) return 0;
  return Math.ceil((n * crop.seedsPerHole * (1 + buffer)) / crop.germRate - 1e-9);
}

/** Packets (or bags, bulbs, bundles) to buy for a number of seeds. */
export function packetsNeeded(crop, seeds) {
  const n = Math.max(0, Number(seeds) || 0);
  return n ? Math.ceil(n / crop.perPacket - 1e-9) : 0;
}

/** Expected harvest from a number of plants, in the crop's yield unit. */
export function expectedYield(crop, plants) {
  return round2(Math.max(0, Number(plants) || 0) * crop.yield.amount);
}

/** Garden area the plants need, in square feet (from plants-per-square-foot). */
export function areaNeeded(crop, plants) {
  return round2(Math.max(0, Number(plants) || 0) / crop.perSquare);
}

/** One-stop calculator used by the UI. */
export function calculate(crop, { household = 2, perPerson, buffer = DEFAULT_BUFFER } = {}) {
  const per = perPerson ?? defaultHarvestPerPerson(crop);
  const total = round2(Math.max(0, Number(household) || 0) * Math.max(0, Number(per) || 0));
  const plants = plantsForHarvest(crop, total);
  const seeds = seedsNeeded(crop, plants, buffer);
  return {
    harvestPerPerson: per,
    totalHarvest: total,
    plants,
    seeds,
    packets: packetsNeeded(crop, seeds),
    area: areaNeeded(crop, plants),
    expected: expectedYield(crop, plants)
  };
}

export function round2(n) {
  return Math.round(n * 100) / 100;
}

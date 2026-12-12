// Printable plant stakes: one label per planned crop with the facts you want at the bed edge
// (when it went in, when to expect a harvest, spacing), plus a blank line for the variety.
import { planCrop } from './schedule.js';
import { formatShort } from './dates.js';

/**
 * @returns {{ cropId, name, family, start: string, inGround: string, harvest: string, spacing: string }[]}
 * `start` is the indoor sowing line ('' for direct-sown crops); dates come from the main planting.
 */
export function stakeLabels(crops, plan, frost) {
  const out = [];
  for (const crop of crops) {
    const opts = plan[crop.id];
    if (!opts) continue;
    const main = frost ? planCrop(crop, frost, opts)[0] : null;
    const how = main?.how === 'transplant' ? (opts.source === 'transplant' ? 'Planted' : 'Transplanted') : crop.seedLabel === 'seeds' ? 'Sown' : 'Planted';
    out.push({
      cropId: crop.id,
      name: crop.name,
      family: crop.family,
      start: main?.indoor && opts.source !== 'transplant' ? `Started indoors ${formatShort(main.indoor[0])}` : '',
      inGround: main ? `${how} ${formatShort(main.inGround)}` : `${how} ____`,
      harvest: main ? (main.tooLate ? 'Season may be too short' : `Pick from ${formatShort(main.harvest[0])}`) : `Ready in ${crop.maturity[0]}–${crop.maturity[1]} days`,
      spacing: `${crop.spacing.inRow} in apart`
    });
  }
  return out;
}

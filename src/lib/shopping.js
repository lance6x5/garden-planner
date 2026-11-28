// Shopping list: plants, seeds, packets and transplants from the layout (or the plan if a crop isn't
// placed in any bed yet), plus soil for new raised beds and containers.
import { bedCounts, soilVolume } from './grid.js';
import { seedsNeeded, packetsNeeded, DEFAULT_BUFFER } from './quantity.js';
import { resolveMethod } from './schedule.js';

/** Plants per crop: layout counts win; planned counts fill in crops not yet placed. */
export function plantTotals(beds, plan) {
  const totals = {};
  const fromLayout = new Set();
  for (const bed of beds || []) {
    for (const [id, n] of Object.entries(bedCounts(bed))) {
      totals[id] = (totals[id] || 0) + n;
      fromLayout.add(id);
    }
  }
  for (const [id, o] of Object.entries(plan || {})) {
    if (!fromLayout.has(id) && o && Number(o.plants) > 0) totals[id] = Number(o.plants);
  }
  return { totals, fromLayout };
}

/**
 * @returns {{ items: object[], soil: object[], totalSoil: { cuFt, cuYd, liters } }}
 */
export function shoppingList(crops, beds, plan, buffer = DEFAULT_BUFFER) {
  const byId = new Map(crops.map((c) => [c.id, c]));
  const { totals, fromLayout } = plantTotals(beds, plan);
  const items = [];
  for (const [id, plants] of Object.entries(totals)) {
    const crop = byId.get(id);
    if (!crop || !plants) continue;
    const o = plan?.[id] || {};
    const how = resolveMethod(crop, o.method);
    const buyTransplants = o.source === 'transplant' && how === 'transplant';
    const seeds = buyTransplants ? 0 : seedsNeeded(crop, plants, buffer);
    items.push({
      cropId: id,
      name: crop.name,
      plants,
      source: buyTransplants ? 'transplant' : 'seed',
      canBuyTransplants: how === 'transplant',
      seeds,
      seedLabel: crop.seedLabel,
      packets: packetsNeeded(crop, seeds),
      packetLabel: crop.packetLabel,
      transplants: buyTransplants ? plants : 0,
      fromLayout: fromLayout.has(id)
    });
  }
  items.sort((a, b) => a.name.localeCompare(b.name));
  const soil = (beds || [])
    .filter((b) => b.isNew && b.type !== 'inground')
    .map((b) => ({ bedId: b.id, name: b.name, ...soilVolume(b) }));
  const totalCuFt = soil.reduce((a, s) => a + s.cuFt, 0);
  return {
    items,
    soil,
    totalSoil: { cuFt: Math.round(totalCuFt * 10) / 10, cuYd: Math.round((totalCuFt / 27) * 100) / 100, liters: Math.round(totalCuFt * 28.3168) }
  };
}

/** Plain-text version for copying or printing. */
export function shoppingText(list) {
  const lines = ['Plotwise shopping list', ''];
  for (const i of list.items) {
    lines.push(
      i.source === 'transplant'
        ? `[ ] ${i.name}: ${i.transplants} transplants`
        : `[ ] ${i.name}: ${i.packets} × ${i.packetLabel} (${i.seeds} ${i.seedLabel} for ${i.plants} plants)`
    );
  }
  if (list.soil.length) {
    lines.push('', 'Soil for new beds:');
    for (const s of list.soil) lines.push(`[ ] ${s.name}: ${s.cuFt} cu ft (${s.cuYd} cu yd)`);
  }
  return lines.join('\n');
}

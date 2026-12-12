import { describe, it, expect } from 'vitest';
import { mergeCrops } from '../src/lib/crops.js';
import { buildTasks } from '../src/lib/schedule.js';
import { stripStart, stripMonths, seasonStrip, monthIndex, nextMilestone, distanceLabel } from '../src/lib/season.js';
import { stakeLabels } from '../src/lib/stakes.js';

const crops = mergeCrops();
const FROST = { lastFrost: '2027-04-15', firstFrost: '2027-10-20' };
const plan = {
  tomato: { plants: 4, method: 'auto', source: 'seed', successions: false, fall: false },
  garlic: { plants: 20, method: 'auto', source: 'seed', successions: false, fall: false },
  lettuce: { plants: 8, method: 'auto', source: 'seed', successions: false, fall: false }
};

describe('season strip', () => {
  it('reads January to December in the north and July to June in the south', () => {
    expect(stripStart(FROST)).toBe('2027-01-01');
    expect(stripStart({ lastFrost: '2027-09-20', firstFrost: '2028-05-01' })).toBe('2027-07-01');
    const months = stripMonths('2027-07-01');
    expect(months).toHaveLength(12);
    expect(months[0].label).toBe('Jul');
    expect(months[6]).toMatchObject({ label: 'Jan', year: 2028, start: '2028-01-01', end: '2028-01-31' });
  });

  it('marks indoor starts, growing and harvest months for each planned crop', () => {
    const { rows, months, frostMonths } = seasonStrip(crops, plan, FROST);
    expect(rows.map((r) => r.cropId)).toEqual(crops.filter((c) => plan[c.id]).map((c) => c.id));
    const tomato = rows.find((r) => r.cropId === 'tomato');
    expect(tomato.cells[2]).toContain('indoor'); // March: seeds started 6 weeks before the last frost
    expect(tomato.cells[0]).toEqual([]); // nothing in January
    expect(tomato.cells[7]).toContain('harvest'); // August
    expect(tomato.cells[11]).toEqual([]);
    expect(tomato.carries).toBe(false);
    expect(frostMonths).toEqual([3, 9]); // April and October
    expect(months[3].label).toBe('Apr');
  });

  it('flags crops that carry on past the last month shown', () => {
    const { rows } = seasonStrip(crops, plan, FROST);
    const garlic = rows.find((r) => r.cropId === 'garlic');
    expect(garlic.carries).toBe(true);
    expect(garlic.cells.slice(9).some((c) => c.includes('ground'))).toBe(true);
  });

  it('finds the month containing today', () => {
    const months = stripMonths('2027-01-01');
    expect(monthIndex(months, '2027-03-09')).toBe(2);
    expect(monthIndex(months, '2026-12-11')).toBe(-1);
  });
});

describe('next milestone', () => {
  const tasks = buildTasks(crops, plan, FROST);

  it('returns the first upcoming task that is not done, with a friendly distance', () => {
    const n = nextMilestone(tasks, '2026-12-11');
    expect(n.task.date >= '2026-12-11').toBe(true);
    expect(n.distance).toMatch(/^in \d+ (weeks|months)$/);
    const skip = nextMilestone(tasks, '2026-12-11', { [n.task.id]: true });
    expect(skip.task.id === n.task.id).toBe(false);
  });

  it('labels distances in days, weeks and months', () => {
    expect(distanceLabel(0)).toBe('today');
    expect(distanceLabel(1)).toBe('tomorrow');
    expect(distanceLabel(9)).toBe('in 9 days');
    expect(distanceLabel(21)).toBe('in 3 weeks');
    expect(distanceLabel(120)).toBe('in 4 months');
  });
});

describe('plant stakes', () => {
  it('makes one label per planned crop with planting and harvest lines', () => {
    const labels = stakeLabels(crops, plan, FROST);
    expect(labels).toHaveLength(3);
    const tomato = labels.find((l) => l.cropId === 'tomato');
    expect(tomato.start).toMatch(/^Started indoors Mar \d+$/);
    expect(tomato.inGround).toMatch(/^Transplanted (Apr|May) \d+$/);
    expect(tomato.harvest).toMatch(/^Pick from (Jun|Jul|Aug) \d+$/);
    expect(tomato.spacing).toBe('24 in apart');
    const lettuce = labels.find((l) => l.cropId === 'lettuce');
    expect(lettuce.start === '' || lettuce.start.startsWith('Started indoors')).toBe(true);
  });

  it('still prints useful stakes before frost dates are set', () => {
    const labels = stakeLabels(crops, plan, null);
    expect(labels[0].harvest).toMatch(/^Ready in \d+–\d+ days$/);
  });
});

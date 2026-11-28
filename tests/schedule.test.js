import { describe, it, expect } from 'vitest';
import { mergeCrops, cropMap } from '../src/lib/crops.js';
import { planCrop, buildTasks, tasksForWeek, tasksForMonth, resolveMethod } from '../src/lib/schedule.js';
import { buildICS, foldLine, icsEscape } from '../src/lib/ics.js';
import { diffDays } from '../src/lib/dates.js';

const crops = mergeCrops();
const by = cropMap(crops);
const FROST = { lastFrost: '2027-04-15', firstFrost: '2027-10-20' };

describe('planting dates relative to frost', () => {
  it('tomatoes: start indoors 6 weeks before last frost, transplant 2 weeks after', () => {
    const [p] = planCrop(by.get('tomato'), FROST, {});
    expect(p.how).toBe('transplant');
    expect(p.indoor[0]).toBe('2027-03-04');
    expect(p.harden).toEqual(['2027-04-22', '2027-04-28']);
    expect(p.inGround).toBe('2027-04-29');
    expect(p.harvest[0]).toBe('2027-06-28'); // 60 days after transplant
    expect(p.harvest[1] <= FROST.firstFrost).toBe(true);
  });

  it('peas are direct sown 6 weeks before the last frost', () => {
    const [p] = planCrop(by.get('pea'), FROST, {});
    expect(p.how).toBe('sow');
    expect(p.inGround).toBe('2027-03-04');
    expect(p.indoor).toBeNull();
  });

  it('respects the preferred method for crops that can go either way', () => {
    expect(resolveMethod(by.get('lettuce'), 'auto')).toBe('sow');
    expect(resolveMethod(by.get('lettuce'), 'transplant')).toBe('transplant');
    expect(resolveMethod(by.get('tomato'), 'sow')).toBe('transplant'); // indoor-only
    expect(resolveMethod(by.get('garlic'), 'auto')).toBeNull(); // fall only
  });

  it('adds lettuce successions every 2 weeks until early summer, plus a fall sowing', () => {
    const ps = planCrop(by.get('lettuce'), FROST, { successions: true, fall: true });
    const main = ps.filter((p) => p.kind === 'main');
    const succ = ps.filter((p) => p.kind === 'succession');
    const fall = ps.filter((p) => p.kind === 'fall');
    expect(main[0].inGround).toBe('2027-03-18');
    expect(succ.map((p) => p.inGround)).toEqual(['2027-04-01', '2027-04-15', '2027-04-29', '2027-05-13', '2027-05-27']);
    expect(fall[0].inGround).toBe('2027-08-25'); // 8 weeks before first fall frost
  });

  it('garlic is planted in fall and harvested the next summer (year boundary)', () => {
    const ps = planCrop(by.get('garlic'), FROST, {});
    expect(ps).toHaveLength(1);
    const [p] = ps;
    expect(p.kind).toBe('fall');
    expect(p.inGround).toBe('2027-11-03'); // 2 weeks after first fall frost
    expect(p.overwinter).toBe(true);
    expect(p.harvest[0].slice(0, 4)).toBe('2028');
    expect(diffDays(p.inGround, p.harvest[0])).toBe(240);
  });

  it('fall brassica transplants are started indoors in summer', () => {
    const fall = planCrop(by.get('broccoli'), FROST, { fall: true }).find((p) => p.kind === 'fall');
    expect(fall.inGround).toBe('2027-07-28'); // 12 weeks before Oct 20
    expect(fall.indoor[0]).toBe('2027-06-16'); // same seedling age as spring (6 weeks)
  });

  it('handles fall plantings that cross into the next calendar year', () => {
    const southern = { lastFrost: '2027-10-15', firstFrost: '2028-04-10' };
    const fall = planCrop(by.get('spinach'), southern, { fall: true }).find((p) => p.kind === 'fall');
    expect(fall.inGround).toBe('2028-02-28');
    const main = planCrop(by.get('spinach'), southern, {})[0];
    expect(main.inGround).toBe('2027-09-03');
  });

  it('flags crops that cannot mature before frost in a short season', () => {
    const short = { lastFrost: '2027-06-01', firstFrost: '2027-08-31' };
    const [p] = planCrop(by.get('pumpkin'), short, {});
    expect(p.tooLate).toBe(true);
    const tasks = buildTasks(crops, { pumpkin: {} }, short);
    expect(tasks.some((t) => t.type === 'harvest')).toBe(false);
  });

  it('perennials get a planting and an established-plant harvest window', () => {
    const [p] = planCrop(by.get('asparagus'), FROST, {});
    expect(p.perennial).toBe(true);
    expect(p.harvest).toEqual(['2027-04-01', '2027-05-13']);
  });
});

describe('tasks', () => {
  const tasks = buildTasks(crops, { tomato: {}, garlic: {}, lettuce: { successions: true } }, FROST);

  it('creates sorted, uniquely identified tasks', () => {
    const ids = tasks.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (let i = 1; i < tasks.length; i++) expect(tasks[i - 1].date <= tasks[i].date).toBe(true);
    expect(tasks.find((t) => t.id === 'tomato:main:indoor').title).toBe('Start tomato seeds indoors');
    expect(tasks.find((t) => t.id === 'garlic:fall:plant').title).toContain('cloves');
  });

  it('swaps seed starting for a "buy transplants" task when buying plants', () => {
    const t = buildTasks(crops, { tomato: { source: 'transplant' } }, FROST);
    expect(t.some((x) => x.type === 'indoor')).toBe(false);
    expect(t.find((x) => x.type === 'buy').date).toBe('2027-04-22');
  });

  it('filters by week and month', () => {
    const week = tasksForWeek(tasks, '2027-04-26');
    expect(week.some((t) => t.id === 'tomato:main:transplant')).toBe(true);
    expect(week.some((t) => t.id === 'tomato:main:harden')).toBe(true);
    const march = tasksForMonth(tasks, 2027, 2);
    expect(march.some((t) => t.id === 'tomato:main:indoor')).toBe(true);
    const dec = tasksForMonth(tasks, 2027, 11);
    expect(dec.every((t) => (t.end || t.date) >= '2027-12-01')).toBe(true);
  });
});

describe('ics export', () => {
  const ics = buildICS([{ id: 'tomato:main:sow', title: 'Sow, tomatoes; now', date: '2027-04-29', type: 'sow' }, { id: 'h', title: 'Harvest', date: '2027-12-30', end: '2028-01-02', type: 'harvest' }], { now: new Date('2026-11-27T10:00:00Z') });

  it('writes all-day events with reminders and CRLF line endings', () => {
    expect(ics.startsWith('BEGIN:VCALENDAR\r\nVERSION:2.0\r\n')).toBe(true);
    expect(ics).toContain('DTSTART;VALUE=DATE:20270429\r\nDTEND;VALUE=DATE:20270430');
    expect(ics).toContain('DTSTART;VALUE=DATE:20271230\r\nDTEND;VALUE=DATE:20280103');
    expect(ics).toContain('SUMMARY:Sow\\, tomatoes\\; now');
    expect(ics).toContain('BEGIN:VALARM');
    expect(ics).toContain('TRIGGER:-PT15H');
    expect(ics).toContain('DTSTAMP:20261127T100000Z');
    expect(ics.trim().endsWith('END:VCALENDAR')).toBe(true);
  });

  it('escapes and folds long lines', () => {
    expect(icsEscape('a\\b\nc')).toBe('a\\\\b\\nc');
    const line = `SUMMARY:${'é'.repeat(80)}`;
    const folded = foldLine(line).split('\r\n');
    const enc = new TextEncoder();
    for (const l of folded) expect(enc.encode(l).length <= 75).toBe(true);
    expect(folded.slice(1).every((l) => l.startsWith(' '))).toBe(true);
  });
});

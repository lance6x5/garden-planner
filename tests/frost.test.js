import { describe, it, expect } from 'vitest';
import { estimateFrostDates, frostDatesForYear, effectiveFrost, defaultPlanYear, normalizeZone, ZONES } from '../src/lib/frost.js';
import { addDays, addWeeks, diffDays, weekRange, isMonthDay } from '../src/lib/dates.js';

describe('frost estimates', () => {
  it('has estimates for every half-zone 1a-13b', () => {
    expect(ZONES).toHaveLength(26);
    for (const z of ZONES) {
      const e = estimateFrostDates(z);
      expect(isMonthDay(e.lastFrost)).toBe(true);
      expect(isMonthDay(e.firstFrost)).toBe(true);
    }
  });

  it('gets later spring frosts in colder zones', () => {
    const a = estimateFrostDates('4a').lastFrost;
    const b = estimateFrostDates('8b').lastFrost;
    expect(a > b).toBe(true);
  });

  it('estimates zone 7b and whole zone 7', () => {
    expect(estimateFrostDates('7B')).toEqual({ lastFrost: '04-01', firstFrost: '11-01', frostFree: false });
    const z7 = estimateFrostDates(7);
    expect(z7.lastFrost >= '04-01' && z7.lastFrost <= '04-10').toBe(true);
    expect(estimateFrostDates('11a').frostFree).toBe(true);
    expect(estimateFrostDates('zz')).toBeNull();
    expect(normalizeZone(' 6A ')).toBe('6a');
  });

  it('uses overrides over estimates', () => {
    expect(effectiveFrost({ zone: '7b', lastFrost: '04-20', firstFrost: null })).toEqual({ lastFrost: '04-20', firstFrost: '11-01', frostFree: false });
    expect(effectiveFrost({ country: 'other' })).toBeNull();
  });

  it('builds calendar dates for a year, rolling fall into next year when needed', () => {
    expect(frostDatesForYear({ zone: '7b' }, 2027)).toEqual({ year: 2027, lastFrost: '2027-04-01', firstFrost: '2027-11-01', seasonDays: 214, frostFree: false });
    // Southern-hemisphere style entry: spring frost in October, fall frost in April.
    const s = frostDatesForYear({ country: 'other', lastFrost: '10-15', firstFrost: '04-10' }, 2027);
    expect(s.lastFrost).toBe('2027-10-15');
    expect(s.firstFrost).toBe('2028-04-10');
  });

  it('plans next year once the fall frost has passed', () => {
    expect(defaultPlanYear({ zone: '7b' }, '2026-11-27')).toBe(2027);
    expect(defaultPlanYear({ zone: '7b' }, '2027-03-01')).toBe(2027);
  });
});

describe('date math', () => {
  it('adds days across month, year and leap-day boundaries', () => {
    expect(addDays('2027-12-30', 5)).toBe('2028-01-04');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(addDays('2027-03-01', -1)).toBe('2027-02-28');
    expect(addWeeks('2027-04-15', -6)).toBe('2027-03-04');
    expect(diffDays('2027-11-03', '2028-06-30')).toBe(240);
  });

  it('finds Monday-start weeks', () => {
    expect(weekRange('2027-04-15')).toEqual(['2027-04-12', '2027-04-18']);
    expect(weekRange('2027-01-03')).toEqual(['2026-12-28', '2027-01-03']);
  });
});

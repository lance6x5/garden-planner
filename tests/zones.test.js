import { describe, it, expect } from 'vitest';
import { encodeZones, decodeZones, lookupZone, normalizeZip } from '../src/lib/zones.js';
import { toZipZoneMap } from '../scripts/build-zones.mjs';

const SAMPLE = { '01001': '6a', '01002': '6A', '01005': '5b', '02139': '7a', '99950': '3b', '00501': '7a', bad: '6a', 12345: 'zz' };

describe('zone table', () => {
  const table = JSON.parse(JSON.stringify(encodeZones(SAMPLE)));
  const z = decodeZones(table);

  it('encodes compactly and skips invalid rows', () => {
    expect(table.v).toBe(1);
    expect(table.count).toBe(6);
    expect(table.zones).toEqual(['3b', '5b', '6a', '7a']);
    expect(typeof table.runs).toBe('string');
  });

  it('looks up exact ZIPs, with leading zeros and ZIP+4', () => {
    expect(lookupZone(z, '01001')).toEqual({ zone: '6a', approx: false });
    expect(lookupZone(z, '01002').zone).toBe('6a');
    expect(lookupZone(z, '02139-1234').zone).toBe('7a');
    expect(lookupZone(z, ' 99950 ').zone).toBe('3b');
    expect(lookupZone(z, '00501').zone).toBe('7a');
  });

  it('borrows the nearest neighbour for close, unlisted ZIPs', () => {
    expect(lookupZone(z, '01003')).toEqual({ zone: '6a', approx: true });
    expect(lookupZone(z, '01004')).toEqual({ zone: '5b', approx: true });
  });

  it('returns null for far-away or invalid ZIPs', () => {
    expect(lookupZone(z, '50000')).toBeNull();
    expect(lookupZone(z, 'abcde')).toBeNull();
    expect(lookupZone(z, '1234')).toBeNull();
    expect(lookupZone(null, '01001')).toBeNull();
  });

  it('rejects unknown table formats', () => {
    expect(() => decodeZones({ v: 2 })).toThrow();
  });

  it('normalizes ZIPs', () => {
    expect(normalizeZip('02139')).toBe(2139);
    expect(normalizeZip('2139')).toBeNull();
  });
});

describe('build-zones input parsing', () => {
  it('accepts the phzmapi.org all.json shape and arrays', () => {
    expect(toZipZoneMap({ source: 'USDA', count: 1, zipcodes: { '10001': { zone: '7b', coordinates: { lat: 40.7, lon: -74 } } } })).toEqual({ '10001': '7b' });
    expect(toZipZoneMap({ '20001': { zone: '7b', temperature_range: '5 to 10' } })).toEqual({ '20001': '7b' });
    expect(toZipZoneMap([{ zipcode: '501', zone: '7a' }])).toEqual({ '00501': '7a' });
    expect(toZipZoneMap({ '20001': '7b' })).toEqual({ '20001': '7b' });
  });
});

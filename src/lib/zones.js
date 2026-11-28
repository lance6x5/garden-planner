// ZIP code -> USDA hardiness zone, from a compact bundled table (public/data/zones.json, generated at
// build time by scripts/build-zones.mjs from the open phzmapi.org data). No API is called at runtime.
//
// Format (v1): { v: 1, zones: ['1a', ...], runs: '<run>,<run>,...' }
// ZIPs are sorted numerically and consecutive ZIPs (in the data) that share a zone are merged into a run.
// Each run is 'gap.len.zone' in base 36: gap = start - previous run's end, len = end - start, zone = index.

/** Encode { '01001': '6a', ... } into the compact table. Used by the build script and tests. */
export function encodeZones(map) {
  const entries = Object.entries(map)
    .map(([zip, zone]) => [Number(zip), String(zone).trim().toLowerCase()])
    .filter(([zip, zone]) => Number.isInteger(zip) && zip >= 0 && zip <= 99999 && /^\d{1,2}[ab]$/.test(zone))
    .sort((a, b) => a[0] - b[0]);
  const zones = [...new Set(entries.map((e) => e[1]))].sort(compareZone);
  const index = new Map(zones.map((z, i) => [z, i]));
  const runs = [];
  let cur = null;
  for (const [zip, zone] of entries) {
    if (cur && cur.zone === zone) cur.end = zip;
    else {
      if (cur) runs.push(cur);
      cur = { start: zip, end: zip, zone };
    }
  }
  if (cur) runs.push(cur);
  let prevEnd = 0;
  const parts = runs.map((r) => {
    const s = `${(r.start - prevEnd).toString(36)}.${(r.end - r.start).toString(36)}.${index.get(r.zone).toString(36)}`;
    prevEnd = r.end;
    return s;
  });
  return { v: 1, count: entries.length, zones, runs: parts.join(',') };
}

function compareZone(a, b) {
  return parseInt(a, 10) - parseInt(b, 10) || a.localeCompare(b);
}

/** Decode the compact table into sorted parallel arrays for binary search. */
export function decodeZones(table) {
  if (!table || table.v !== 1 || !Array.isArray(table.zones) || typeof table.runs !== 'string') {
    throw new Error('Unrecognized zone table');
  }
  const parts = table.runs ? table.runs.split(',') : [];
  const starts = new Int32Array(parts.length);
  const ends = new Int32Array(parts.length);
  const zi = new Uint8Array(parts.length);
  let prevEnd = 0;
  parts.forEach((p, i) => {
    const [gap, len, z] = p.split('.').map((x) => parseInt(x, 36));
    starts[i] = prevEnd + gap;
    ends[i] = starts[i] + len;
    zi[i] = z;
    prevEnd = ends[i];
  });
  return { starts, ends, zi, zones: table.zones };
}

/** Max distance (in ZIP numbers) to borrow a neighbouring ZIP's zone when a ZIP isn't in the data. */
const NEAR = 5;

/**
 * Look up a ZIP. Returns { zone, approx } or null.
 * approx = true means the ZIP isn't in the data and the zone of a numerically adjacent ZIP was used.
 */
export function lookupZone(decoded, zip) {
  const z = normalizeZip(zip);
  if (z === null || !decoded) return null;
  const { starts, ends, zi, zones } = decoded;
  let lo = 0;
  let hi = starts.length - 1;
  let idx = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (starts[mid] <= z) {
      idx = mid;
      lo = mid + 1;
    } else hi = mid - 1;
  }
  if (idx >= 0 && z <= ends[idx]) {
    // Inside a run. Run endpoints are real ZIPs; anything in between is the same zone on both sides.
    return { zone: zones[zi[idx]], approx: false };
  }
  // In a gap between runs: borrow the nearer neighbour if it is close.
  const before = idx >= 0 ? { d: z - ends[idx], zone: zones[zi[idx]] } : null;
  const after = idx + 1 < starts.length ? { d: starts[idx + 1] - z, zone: zones[zi[idx + 1]] } : null;
  const best = [before, after].filter((x) => x && x.d <= NEAR).sort((a, b) => a.d - b.d)[0];
  return best ? { zone: best.zone, approx: true } : null;
}

/** '02139', 2139, ' 02139-1234 ' -> 2139. Returns null when not a 5-digit US ZIP. */
export function normalizeZip(zip) {
  const m = /^\s*(\d{5})(?:-\d{4})?\s*$/.exec(String(zip ?? ''));
  return m ? Number(m[1]) : null;
}

let cached = null;

/** Fetch and decode the bundled table once (same-origin file, precached for offline use). */
export function loadZoneTable(baseUrl = '/') {
  if (!cached) {
    cached = fetch(`${baseUrl}data/zones.json`, { credentials: 'same-origin' })
      .then((r) => {
        if (!r.ok) throw new Error(`zones.json: ${r.status}`);
        return r.json();
      })
      .then(decodeZones)
      .catch((e) => {
        cached = null;
        throw e;
      });
  }
  return cached;
}

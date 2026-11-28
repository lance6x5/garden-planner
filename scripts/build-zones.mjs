// Build-time only: download the open ZIP -> USDA hardiness zone data published by the Frostline project
// at phzmapi.org (https://github.com/waldoj/frostline, derived from PRISM Climate Group / USDA PHZM data)
// and write a compact table to public/data/zones.json. The app never calls this (or any) API at runtime.
//
// Usage: node scripts/build-zones.mjs [--source <url-or-file>]
// Runs in CI before `npm run build`. Exits non-zero if the data can't be fetched or looks wrong, so a
// broken ZIP lookup is never deployed.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { encodeZones } from '../src/lib/zones.js';

const DEFAULT_SOURCE = 'https://phzmapi.org/all.json';
const OUT = new URL('../public/data/zones.json', import.meta.url);
const MIN_ZIPS = 20000; // the full data set has ~40k ZIPs; anything far smaller is a bad download

const argIdx = process.argv.indexOf('--source');
const source = argIdx > 0 ? process.argv[argIdx + 1] : DEFAULT_SOURCE;

async function fetchJson(url) {
  let lastErr;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(url, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(60000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (e) {
      lastErr = e;
      console.warn(`Attempt ${attempt} failed: ${e.message}`);
      await new Promise((r) => setTimeout(r, attempt * 2000));
    }
  }
  throw lastErr;
}

/** Accept { zipcodes: { zip: { zone } } } (phzmapi.org all.json), { zip: { zone } }, { zip: 'zone' } or [{ zipcode, zone }]. */
export function toZipZoneMap(data) {
  if (data && !Array.isArray(data) && typeof data.zipcodes === 'object' && data.zipcodes) return toZipZoneMap(data.zipcodes);
  const map = {};
  const put = (zip, zone) => {
    if (zip == null || zone == null) return;
    const z = String(zip).padStart(5, '0');
    if (/^\d{5}$/.test(z)) map[z] = String(zone);
  };
  if (Array.isArray(data)) {
    for (const row of data) put(row.zipcode ?? row.zip, row.zone);
  } else if (data && typeof data === 'object') {
    for (const [zip, v] of Object.entries(data)) put(zip, typeof v === 'object' && v ? v.zone : v);
  }
  return map;
}

async function main() {
  console.log(`Reading ZIP zone data from ${source}`);
  const raw = /^https?:/.test(source) ? await fetchJson(source) : JSON.parse(await readFile(source, 'utf8'));
  const map = toZipZoneMap(raw);
  const table = encodeZones(map);
  if (table.count < MIN_ZIPS) {
    console.error(`Unexpected data shape: ${JSON.stringify(raw).slice(0, 600)}`);
    throw new Error(`Only ${table.count} ZIPs parsed; refusing to write a partial table.`);
  }
  const out = {
    ...table,
    source: `phzmapi.org (Frostline), derived from the ${raw?.source_vintage || ''} USDA Plant Hardiness Zone Map data by PRISM Climate Group, Oregon State University`.replace('  ', ' '),
    generated: new Date().toISOString().slice(0, 10)
  };
  await mkdir(new URL('.', OUT), { recursive: true });
  const json = JSON.stringify(out);
  await writeFile(OUT, json);
  const sample = ['10001', '60601', '90210', '98101', '33101', '80202', '55401', '02139'].map((z) => `${z}=${map[z] ?? '?'}`);
  console.log(`Wrote ${OUT.pathname}: ${table.count} ZIPs, ${table.zones.length} zones, ${(json.length / 1024).toFixed(0)} KB`);
  console.log(`Sample: ${sample.join(' ')}`);
}

if (import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` || process.argv[1]?.endsWith('build-zones.mjs')) {
  main().catch((e) => {
    console.error(`build-zones failed: ${e.message}`);
    process.exit(1);
  });
}

// Build step (after `vite build`): statically generate one SEO page per crop at dist/grow/<slug>/,
// an index at dist/grow/, plus dist/sitemap.xml and dist/robots.txt. Pure HTML + CSS, no JavaScript.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { mergeCrops, slugify, SUN_LABELS, FROST_LABELS, METHOD_LABELS, CROP_DATA_NOTE } from '../src/lib/crops.js';
import { estimateFrostDates } from '../src/lib/frost.js';
import { planCrop, resolveMethod, lowerName } from '../src/lib/schedule.js';
import { formatShort, monthDayToISO } from '../src/lib/dates.js';
import { cropIconSvg } from '../src/lib/icons.js';

const SITE = 'https://lance6x5.github.io';
const BASE = '/garden-planner/';
const ORIGIN_BASE = `${SITE}${BASE}`;
const DIST = new URL('../dist/', import.meta.url);
const REF_YEAR = 2027; // any non-leap year: tables show month/day only
const ZONE_ROWS = [3, 4, 5, 6, 7, 8, 9, 10];
const LICENSE_URL = 'https://github.com/lance6x5/garden-planner/blob/main/LICENSE.md';
const ISSUES_URL = 'https://github.com/lance6x5/garden-planner/issues';

const pkg = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
const crops = mergeCrops();
const byId = new Map(crops.map((c) => [c.id, c]));
export const cropSlug = (c) => slugify(c.name);

const esc = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
// JSON-LD inside <script>: escape "<" so text can never close the tag.
const ld = (obj) => JSON.stringify(obj).replace(/</g, '\\u003c');

const range = ([a, b], unit) => (a === b ? `${a} ${unit}` : `${a}–${b} ${unit}`);
const weeksText = (w, ref) => (w === 0 ? `around the ${ref}` : `${Math.abs(w)} week${Math.abs(w) === 1 ? '' : 's'} ${w < 0 ? 'before' : 'after'} the ${ref}`);

/** Planting dates for one crop in one whole zone (3–10). */
function zoneRow(crop, zone) {
  const est = estimateFrostDates(zone);
  const frost = { lastFrost: monthDayToISO(REF_YEAR, est.lastFrost), firstFrost: monthDayToISO(REF_YEAR, est.firstFrost) };
  const canT = resolveMethod(crop, 'transplant') === 'transplant';
  const canS = resolveMethod(crop, 'sow') === 'sow';
  const t = canT ? planCrop(crop, frost, { method: 'transplant' })[0] : null;
  const s = canS ? planCrop(crop, frost, { method: 'sow' })[0] : null;
  const fall = crop.fallWeeks !== null ? planCrop(crop, frost, { method: canS ? 'sow' : 'auto', fall: true }).find((p) => p.kind === 'fall') : null;
  const first = s || t || fall;
  return {
    zone,
    lastFrost: formatShort(frost.lastFrost),
    firstFrost: formatShort(frost.firstFrost),
    indoor: t?.indoor ? formatShort(t.indoor[0]) : '—',
    transplant: t && !crop.perennial ? formatShort(t.inGround) : crop.perennial && t ? formatShort(t.inGround) : '—',
    sow: s ? formatShort(s.inGround) : '—',
    fall: fall ? formatShort(fall.inGround) : '—',
    harvest: first && !first.tooLate ? `${formatShort(first.harvest[0])}${first.harvest[0].slice(0, 4) !== String(REF_YEAR) ? ' (next year)' : ''}` : 'Season too short',
    tooLate: Boolean(first?.tooLate)
  };
}

function howToSteps(crop) {
  const steps = [];
  const name = lowerName(crop.name);
  if (crop.perennial) {
    steps.push(['Plant', `Plant ${name} ${crop.seedLabel === 'seeds' ? '' : `(${crop.seedLabel}) `}${weeksText(crop.sowWeeks ?? crop.transplantWeeks ?? 0, 'last spring frost')}.`]);
  } else {
    if (crop.indoorWeeks !== null && crop.method !== 'direct') {
      steps.push(['Start seeds indoors', `Sow ${lowerName(crop.singular)} seeds indoors about ${crop.indoorWeeks} weeks before your last spring frost. Seeds sprout in ${range(crop.germDays, 'days')}.`]);
      steps.push(['Harden off', 'Set seedlings outside for a few hours a day for about a week, gradually increasing sun and wind exposure.']);
      steps.push(['Transplant', `Transplant outdoors ${weeksText(crop.transplantWeeks, 'last spring frost')}.`]);
    }
    if (crop.sowWeeks !== null && crop.method !== 'indoor') {
      steps.push([crop.method === 'both' ? 'Or sow directly' : 'Sow outdoors', `Sow ${name} directly in the garden ${weeksText(crop.sowWeeks, 'last spring frost')}. Seeds sprout in ${range(crop.germDays, 'days')}.`]);
    }
    if (crop.fallWeeks !== null) {
      steps.push([crop.sowWeeks === null && crop.transplantWeeks === null ? 'Plant in fall' : 'Plant again for fall', `Plant ${crop.fallWeeks >= 0 ? `about ${crop.fallWeeks} weeks before` : `about ${-crop.fallWeeks} weeks after`} your first fall frost.`]);
    }
  }
  steps.push(['Space plants', `Space plants ${crop.spacing.inRow} inches apart in rows ${crop.spacing.rows} inches apart, or about ${perSquareText(crop)} in a square-foot garden.`]);
  if (crop.succession) steps.push(['Sow in succession', `Sow a new batch every ${Math.round(crop.succession / 7)} week${crop.succession >= 14 ? 's' : ''} for a steady harvest.`]);
  if (crop.tips) steps.push(['Care', crop.tips]);
  steps.push(['Harvest', crop.perennial && crop.maturity[0] >= 365 ? `New plantings take ${Math.round(crop.maturity[0] / 365)}+ years to establish; established plants are harvested for about ${crop.harvestWeeks} weeks.` : `Expect a harvest about ${range(crop.maturity, 'days')} after ${crop.maturityFrom === 'transplant' ? 'transplanting' : 'sowing'}. Each plant yields about ${crop.yield.amount} ${crop.yield.unit}.`]);
  return steps;
}

function perSquareText(c) {
  if (c.perSquare >= 1) return `${Math.round(c.perSquare)} per square foot`;
  return `1 plant per ${Math.round(1 / c.perSquare)} square feet`;
}

function faq(crop, rows) {
  const name = lowerName(crop.name);
  const z6 = rows.find((r) => r.zone === 6);
  const when = crop.perennial
    ? `Plant ${name} in early spring, ${weeksText(crop.sowWeeks ?? 0, 'last frost')}.`
    : crop.sowWeeks === null && crop.transplantWeeks === null
      ? `Plant ${name} in fall, ${crop.fallWeeks >= 0 ? `about ${crop.fallWeeks} weeks before` : `about ${-crop.fallWeeks} weeks after`} the first fall frost (around ${z6.fall} in zone 6).`
      : `Plant ${name} outdoors ${weeksText(crop.method === 'indoor' || (crop.sowWeeks === null) ? crop.transplantWeeks : crop.sowWeeks, 'last spring frost')}. In zone 6 that is around ${crop.method === 'indoor' || crop.sowWeeks === null ? z6.transplant : z6.sow}.`;
  const comp = crop.companions.map((id) => byId.get(id)?.name).filter(Boolean);
  const avoid = crop.avoid.map((id) => byId.get(id)?.name).filter(Boolean);
  return [
    [`When should I plant ${name}?`, when],
    [`How far apart should I plant ${name}?`, `Space ${name} ${crop.spacing.inRow} inches apart in rows ${crop.spacing.rows} inches apart (${perSquareText(crop)} in a square-foot garden).`],
    [`How long do ${name} take to grow?`, crop.perennial && crop.maturity[0] >= 365 ? `${crop.name} are perennial: new plantings need ${Math.round(crop.maturity[0] / 365)}+ years before a full harvest.` : `About ${range(crop.maturity, 'days')} from ${crop.maturityFrom === 'transplant' ? 'transplanting' : 'sowing'} to harvest.`],
    [`What grows well with ${name}?`, comp.length ? `Good companions: ${comp.join(', ')}.${avoid.length ? ` Keep away from: ${avoid.join(', ')}.` : ''}` : `No strong companions are traditionally listed.${avoid.length ? ` Keep away from: ${avoid.join(', ')}.` : ''}`]
  ];
}

const CREDIT = `<p class="credit"><img src="${BASE}silverlight-mark.svg" alt="" width="16" height="16"><span>A Silverlight DevTech project</span><span aria-hidden="true">·</span><span>© 2026 Silverlight DevTech</span><span aria-hidden="true">·</span><a href="${LICENSE_URL}">Noncommercial license</a><span aria-hidden="true">·</span><a href="https://lance6x5.github.io/">More apps</a></p>`;

const CSP = "default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'none'; object-src 'none'; base-uri 'self'; form-action 'none'";

function layout({ title, description, path, body, jsonld, ogType = 'article' }) {
  const url = `${ORIGIN_BASE}${path}`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta http-equiv="Content-Security-Policy" content="${CSP}">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="author" content="Silverlight DevTech">
<meta name="copyright" content="© 2026 Silverlight DevTech">
<meta name="theme-color" content="#2f6b3a">
<link rel="canonical" href="${url}">
<link rel="icon" type="image/svg+xml" href="${BASE}favicon.svg">
<link rel="apple-touch-icon" href="${BASE}apple-touch-icon.png">
<link rel="stylesheet" href="${BASE}grow/grow.css">
<meta property="og:type" content="${ogType}">
<meta property="og:site_name" content="Plotwise">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${ORIGIN_BASE}og-image.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
${jsonld ? `<script type="application/ld+json">${ld(jsonld)}</script>` : ''}
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="top"><a class="brand" href="${BASE}"><img src="${BASE}logo.svg" alt="Plotwise" width="150" height="32"></a><nav aria-label="Site"><a href="${BASE}grow/">All crops</a><a class="btn" href="${BASE}">Open the planner</a></nav></header>
<main id="main">
${body}
</main>
<footer class="foot">
<p>Plotwise v${esc(pkg.version)} · Free garden planner that runs in your browser. Your garden data never leaves your device. · <a href="${ISSUES_URL}">Feedback</a></p>
${CREDIT}
</footer>
</body>
</html>
`;
}

function cropPage(crop) {
  const slug = cropSlug(crop);
  const name = crop.name;
  const lname = lowerName(name);
  const rows = ZONE_ROWS.map((z) => zoneRow(crop, z));
  const steps = howToSteps(crop);
  const faqs = faq(crop, rows);
  const comp = crop.companions.map((id) => byId.get(id)).filter(Boolean);
  const avoid = crop.avoid.map((id) => byId.get(id)).filter(Boolean);
  const showIndoor = rows.some((r) => r.indoor !== '—');
  const showTransplant = rows.some((r) => r.transplant !== '—');
  const showSow = rows.some((r) => r.sow !== '—');
  const showFall = rows.some((r) => r.fall !== '—');
  const title = `When to Plant ${name} – Planting Dates by Zone, Spacing & Companions`;
  const description = `When to plant ${lname} in USDA zones 3–10: planting dates, spacing (${crop.spacing.inRow}" apart), ${crop.perennial && crop.maturity[0] >= 365 ? 'establishment time' : `${range(crop.maturity, 'days')} to harvest`}, companion plants and growing tips.`;
  const facts = [
    ['Sun', SUN_LABELS[crop.sun]],
    ['Frost tolerance', FROST_LABELS[crop.frost]],
    ['Season', crop.season === 'cool' ? 'Cool season' : 'Warm season'],
    ['Start method', METHOD_LABELS[crop.method]],
    ['Days to sprout', range(crop.germDays, 'days')],
    ['Days to maturity', `${range(crop.maturity, 'days')} (from ${crop.maturityFrom === 'transplant' ? 'transplant' : 'sowing'})`],
    ['Spacing', `${crop.spacing.inRow}" in the row, ${crop.spacing.rows}" between rows`],
    ['Square-foot garden', perSquareText(crop)],
    ['Typical yield', `${crop.yield.amount} ${crop.yield.unit} per plant`],
    ['Plant family', crop.family],
    ...(crop.succession ? [['Succession sowing', `every ${Math.round(crop.succession / 7)} weeks`]] : []),
    ...(crop.perennial ? [['Lifespan', 'Perennial']] : [])
  ];
  const cropLink = (c) => `<li><a href="${BASE}grow/${cropSlug(c)}/">${cropIconSvg(c, 28)}<span>${esc(c.name)}</span></a></li>`;
  const body = `
<article class="crop">
<div class="hero">
<div class="icon">${cropIconSvg(crop, 96)}</div>
<div>
<p class="eyebrow">${esc(crop.cat === 'herb' ? 'Herb' : crop.cat === 'flower' ? 'Companion flower' : crop.cat === 'fruit' ? 'Fruit' : 'Vegetable')} growing guide</p>
<h1>When to plant ${esc(lname)}</h1>
<p class="lede">${esc(crop.varieties)}</p>
<p><a class="btn big" href="${BASE}#/add/${esc(crop.id)}">Plan your garden with this crop</a></p>
</div>
</div>

<section aria-labelledby="facts"><h2 id="facts">Quick facts</h2>
<dl class="facts">${facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
</section>

<section aria-labelledby="dates"><h2 id="dates">Planting dates by USDA zone</h2>
<p>Dates are estimates based on typical average frost dates for each hardiness zone. Your local frost dates can differ by several weeks; confirm them with your local university extension office, or enter your own dates in the planner.</p>
<div class="table-wrap"><table>
<caption>${esc(name)} planting calendar, zones 3–10</caption>
<thead><tr><th scope="col">Zone</th><th scope="col">Avg. last frost</th>${showIndoor ? '<th scope="col">Start indoors</th>' : ''}${showTransplant ? `<th scope="col">${crop.perennial ? 'Plant out' : 'Transplant'}</th>` : ''}${showSow ? `<th scope="col">${crop.perennial ? 'Plant' : 'Direct sow'}</th>` : ''}${showFall ? '<th scope="col">Fall planting</th>' : ''}<th scope="col">${crop.perennial ? 'Harvest (established)' : 'First harvest'}</th></tr></thead>
<tbody>${rows.map((r) => `<tr><th scope="row">${r.zone}</th><td>${r.lastFrost}</td>${showIndoor ? `<td>${r.indoor}</td>` : ''}${showTransplant ? `<td>${r.transplant}</td>` : ''}${showSow ? `<td>${r.sow}</td>` : ''}${showFall ? `<td>${r.fall}</td>` : ''}<td${r.tooLate ? ' class="warn"' : ''}>${r.harvest}</td></tr>`).join('')}</tbody>
</table></div>
</section>

<section aria-labelledby="how"><h2 id="how">How to grow ${esc(lname)}</h2>
<ol class="steps">${steps.map(([k, v]) => `<li><strong>${esc(k)}.</strong> ${esc(v)}</li>`).join('')}</ol>
</section>

<section aria-labelledby="comp"><h2 id="comp">Companion plants</h2>
${comp.length ? `<p>Traditionally good neighbours for ${esc(lname)}:</p><ul class="crop-links good">${comp.map(cropLink).join('')}</ul>` : `<p>No strong companions are traditionally listed for ${esc(lname)}.</p>`}
${avoid.length ? `<p>Keep these away from ${esc(lname)}:</p><ul class="crop-links bad">${avoid.map(cropLink).join('')}</ul>` : ''}
<p class="note">Companion planting is traditional garden wisdom with mixed scientific support; treat it as a helpful hint.</p>
</section>

<section aria-labelledby="faq"><h2 id="faq">Frequently asked questions</h2>
${faqs.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}
</section>

<aside class="cta">
<h2>Plan your garden with ${esc(lname)}</h2>
<p>Get a personal planting calendar from your ZIP code or frost dates, a drag-and-drop bed layout, a seed shopping list and a harvest log. Free, works offline, no account.</p>
<p><a class="btn big" href="${BASE}#/add/${esc(crop.id)}">Plan your garden with this crop</a></p>
</aside>
<p class="note">${esc(CROP_DATA_NOTE)} Based on widely published US extension guidance. <a href="https://github.com/lance6x5/garden-planner/blob/main/data/SOURCES.md">Sources</a>.</p>
</article>`;
  const jsonld = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'HowTo',
        name: `How to grow ${lname}`,
        description,
        totalTime: crop.perennial && crop.maturity[0] >= 365 ? undefined : `P${crop.maturity[1]}D`,
        step: steps.map(([k, v], i) => ({ '@type': 'HowToStep', position: i + 1, name: k, text: v }))
      },
      {
        '@type': 'FAQPage',
        mainEntity: faqs.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } }))
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Plotwise', item: ORIGIN_BASE },
          { '@type': 'ListItem', position: 2, name: 'Grow guides', item: `${ORIGIN_BASE}grow/` },
          { '@type': 'ListItem', position: 3, name, item: `${ORIGIN_BASE}grow/${slug}/` }
        ]
      }
    ]
  };
  return { slug, html: layout({ title, description, path: `grow/${slug}/`, body, jsonld }) };
}

function indexPage() {
  const groups = [
    ['Vegetables', crops.filter((c) => c.cat === 'vegetable')],
    ['Fruit', crops.filter((c) => c.cat === 'fruit')],
    ['Herbs', crops.filter((c) => c.cat === 'herb')],
    ['Companion flowers', crops.filter((c) => c.cat === 'flower')]
  ];
  const body = `
<h1>When to plant: growing guides for ${crops.length} crops</h1>
<p class="lede">Planting dates by USDA zone (3–10), spacing, days to maturity and companion plants for common vegetables, herbs and flowers.</p>
${groups.map(([g, list]) => `<section><h2>${g}</h2><ul class="crop-links grid">${list.map((c) => `<li><a href="${BASE}grow/${cropSlug(c)}/">${cropIconSvg(c, 36)}<span>${esc(c.name)}</span></a></li>`).join('')}</ul></section>`).join('')}
<aside class="cta"><h2>Make your own plan</h2><p>Enter your ZIP code or frost dates and Plotwise builds your calendar, layout and shopping list.</p><p><a class="btn big" href="${BASE}">Open the planner</a></p></aside>`;
  return layout({
    title: 'When to Plant Vegetables & Herbs – Planting Dates by Zone | Plotwise',
    description: `Free growing guides for ${crops.length} vegetables, herbs and flowers: planting dates by USDA zone 3–10, spacing, days to maturity and companion plants.`,
    path: 'grow/',
    body,
    ogType: 'website'
  });
}

const CSS = `:root{color-scheme:light dark;--bg:#faf6ee;--surface:#fff;--text:#2b2118;--muted:#5d4b38;--brand:#2f6b3a;--brand-ink:#fff;--accent:#a84a22;--border:#e3d7c3;--warn:#a3341a;--good:#2f6b3a;--font:system-ui,-apple-system,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif}
@media (prefers-color-scheme:dark){:root{--bg:#1b1712;--surface:#25201a;--text:#f3ebde;--muted:#cdbda6;--brand:#8fcf98;--brand-ink:#10210f;--accent:#eb9467;--border:#3e352a;--warn:#ffab91;--good:#8fcf98}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);font-family:var(--font);line-height:1.55}
a{color:var(--brand)}a:focus-visible,summary:focus-visible{outline:3px solid var(--accent);outline-offset:2px;border-radius:4px}
.skip{position:absolute;left:-999px}.skip:focus{left:8px;top:8px;background:var(--surface);padding:8px;z-index:9}
.top{display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;justify-content:space-between;padding:10px 16px;border-bottom:1px solid var(--border);background:var(--surface)}
.top nav{display:flex;gap:12px;align-items:center;flex-wrap:wrap}.brand img{display:block;height:32px;width:auto}
main{max-width:920px;margin:0 auto;padding:16px}
h1{font-size:clamp(1.7rem,5vw,2.4rem);line-height:1.15;margin:.2em 0 .3em}h2{font-size:1.3rem;margin:1.6em 0 .5em}
.lede{font-size:1.08rem;color:var(--muted)}.eyebrow{margin:0;color:var(--accent);font-weight:700;text-transform:uppercase;font-size:.8rem;letter-spacing:.06em}
.hero{display:flex;gap:16px;align-items:flex-start}.hero .icon{flex:none;background:var(--surface);border:1px solid var(--border);border-radius:20px;padding:10px;line-height:0}
@media (max-width:520px){.hero{flex-direction:column}.hero .icon svg{width:72px;height:72px}}
.btn{display:inline-block;background:var(--brand);color:var(--brand-ink);text-decoration:none;font-weight:700;border-radius:999px;padding:8px 16px;min-height:44px;line-height:28px}.btn.big{padding:10px 20px;font-size:1.05rem}
.facts{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:8px;margin:0}.facts div{background:var(--surface);border:1px solid var(--border);border-radius:12px;padding:8px 12px}
dt{font-size:.8rem;color:var(--muted);font-weight:600}dd{margin:0;font-weight:600}
.table-wrap{overflow-x:auto;border:1px solid var(--border);border-radius:12px;background:var(--surface)}
table{border-collapse:collapse;width:100%;min-width:520px;font-variant-numeric:tabular-nums}caption{text-align:left;padding:8px 12px;font-weight:700}
th,td{padding:8px 12px;border-top:1px solid var(--border);text-align:left;white-space:nowrap}thead th{font-size:.85rem;color:var(--muted)}td.warn{color:var(--warn);font-weight:600}
.steps li{margin:.4em 0}
.crop-links{list-style:none;padding:0;display:flex;flex-wrap:wrap;gap:8px}.crop-links a{display:flex;align-items:center;gap:6px;padding:4px 10px 4px 4px;border:1px solid var(--border);border-radius:999px;background:var(--surface);text-decoration:none;color:var(--text);min-height:44px}
.crop-links.good a{border-color:var(--good)}.crop-links.bad a{border-color:var(--warn)}
.crop-links.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr))}
details{background:var(--surface);border:1px solid var(--border);border-radius:12px;padding:8px 12px;margin:8px 0}summary{cursor:pointer;font-weight:700;min-height:28px}
.cta{margin:2em 0 1em;padding:16px;border-radius:16px;background:var(--surface);border:2px solid var(--brand)}.cta h2{margin-top:0}
.note{font-size:.88rem;color:var(--muted)}
.foot{border-top:1px solid var(--border);padding:16px;text-align:center;font-size:.85rem;color:var(--muted)}
.credit{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:4px 6px}.credit img{width:16px;height:16px}
`;

async function main() {
  await mkdir(new URL('grow/', DIST), { recursive: true });
  await writeFile(new URL('grow/grow.css', DIST), CSS);
  await writeFile(new URL('grow/index.html', DIST), indexPage());
  const urls = [ORIGIN_BASE, `${ORIGIN_BASE}grow/`];
  const seen = new Set();
  for (const crop of crops) {
    const { slug, html } = cropPage(crop);
    if (seen.has(slug)) throw new Error(`Duplicate slug ${slug}`);
    seen.add(slug);
    await mkdir(new URL(`grow/${slug}/`, DIST), { recursive: true });
    await writeFile(new URL(`grow/${slug}/index.html`, DIST), html);
    urls.push(`${ORIGIN_BASE}grow/${slug}/`);
  }
  const today = new Date().toISOString().slice(0, 10);
  await writeFile(
    new URL('sitemap.xml', DIST),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${u}</loc><lastmod>${today}</lastmod></url>`).join('\n')}\n</urlset>\n`
  );
  await writeFile(new URL('robots.txt', DIST), `User-agent: *\nAllow: /\n\nSitemap: ${ORIGIN_BASE}sitemap.xml\n`);
  console.log(`SEO: wrote ${crops.length} crop pages, grow/index.html, sitemap.xml (${urls.length} URLs) and robots.txt`);
}

if (process.argv[1]?.replace(/\\/g, '/').endsWith('scripts/generate-seo.mjs')) {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}

export { cropPage, indexPage, zoneRow };

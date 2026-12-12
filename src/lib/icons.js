// Original, simple SVG crop icons (48 x 48), drawn from a few shape templates and each crop's colors.
// Returned as SVG strings so they work in React, in the PNG layout export and in the static SEO pages.
// Each shape is hand-tinted and outlined in a fine ink line, like the engraved plates on old seed packets.
import { HEX } from './crops.js';

const LEAF = '#4c8a2c';
const LEAF_DARK = '#2f5e1a';
/** Ink outline shared by every drawing. Highlights and seed dots stay unoutlined. */
const INK = '#3a2a1c';

const petals = (n, rx, ry, dist, fill, cx = 24, cy = 24) =>
  Array.from({ length: n }, (_, i) => `<ellipse cx="${cx}" cy="${cy - dist}" rx="${rx}" ry="${ry}" fill="${fill}" transform="rotate(${(360 / n) * i} ${cx} ${cy})"/>`).join('');

const SHAPES = {
  round: (c, a) =>
    `<circle cx="24" cy="27" r="15" fill="${c}"/><ellipse cx="18" cy="22" rx="4" ry="3" fill="#fff" opacity=".3"/><path d="M24 11l3 4 5-1-3 4 4 3-5 0-4 3-1-4-5 1 3-4-3-3 5 0z" fill="${a}"/>`,
  cluster: (c, a) =>
    `<path d="M24 6v10M24 12l-8 6M24 12l8 6" stroke="${a}" stroke-width="2.5" fill="none" stroke-linecap="round"/><circle cx="16" cy="24" r="7.5" fill="${c}"/><circle cx="32" cy="24" r="7.5" fill="${c}"/><circle cx="24" cy="36" r="8" fill="${c}"/><circle cx="14" cy="22" r="2" fill="#fff" opacity=".35"/><circle cx="30" cy="22" r="2" fill="#fff" opacity=".35"/><circle cx="22" cy="34" r="2" fill="#fff" opacity=".35"/>`,
  pepper: (c, a) =>
    `<path d="M13 19c0-6 5-7 11-6 6-1 11 0 11 6l-1.5 14c-1 7-5.5 9-9.5 8-4 1-8.5-1-9.5-8z" fill="${c}"/><path d="M24 14v20" stroke="#000" opacity=".15" stroke-width="2"/><path d="M24 14c0-4 2-7 5-8" stroke="${a}" stroke-width="3" fill="none" stroke-linecap="round"/>`,
  long: (c, a) =>
    `<ellipse cx="24" cy="28" rx="9" ry="17" fill="${c}" transform="rotate(-35 24 28)"/><ellipse cx="20" cy="27" rx="2" ry="9" fill="#fff" opacity=".2" transform="rotate(-35 24 28)"/><path d="M31 12l4-6M28 14c3-4 8-4 10-1-3 2-6 3-10 1z" stroke="${a}" fill="${a}" stroke-width="2.5" stroke-linecap="round"/>`,
  leafy: (c, a) =>
    `<path d="M24 42C10 40 5 28 9 16c7 2 12 9 15 18 3-9 8-16 15-18 4 12-1 24-15 26z" fill="${c}"/><path d="M24 42c-6-6-8-18-1-32 7 14 6 26 1 32z" fill="${a}"/><path d="M24 40V16" stroke="#fff" opacity=".35" stroke-width="1.5"/>`,
  chard: (c, a) =>
    `<path d="M24 44V24M24 44l-8-16M24 44l8-16" stroke="${a}" stroke-width="3" stroke-linecap="round"/><ellipse cx="14" cy="18" rx="7" ry="11" fill="${c}" transform="rotate(-20 14 18)"/><ellipse cx="34" cy="18" rx="7" ry="11" fill="${c}" transform="rotate(20 34 18)"/><ellipse cx="24" cy="14" rx="7" ry="11" fill="${c}"/>`,
  cabbage: (c, a) =>
    `<circle cx="24" cy="26" r="17" fill="${a}"/><circle cx="24" cy="26" r="12" fill="${c}"/><path d="M14 22c5-6 15-6 20 0M16 30c4 4 12 4 16 0" stroke="${a}" stroke-width="1.6" fill="none"/>`,
  floret: (c, a) =>
    `<path d="M21 44V28h6v16z" fill="${a}"/><circle cx="16" cy="22" r="7" fill="${c}"/><circle cx="32" cy="22" r="7" fill="${c}"/><circle cx="24" cy="15" r="8" fill="${c}"/><circle cx="24" cy="26" r="7" fill="${c}"/><circle cx="21" cy="13" r="2" fill="#fff" opacity=".25"/>`,
  sprouts: (c, a) =>
    `<rect x="22" y="6" width="4" height="38" rx="2" fill="${a}"/>${[12, 20, 28, 36].map((y, i) => `<circle cx="${i % 2 ? 31 : 17}" cy="${y}" r="5" fill="${c}"/>`).join('')}`,
  root: (c, a) =>
    `<path d="M16 18h16L25 44h-2z" fill="${c}"/><path d="M18 24h5M22 31h5M20 37h4" stroke="#000" opacity=".15" stroke-width="1.5"/><path d="M24 18c-1-6-5-10-9-12M24 18c0-6 1-10 2-13M24 18c2-5 6-9 10-10" stroke="${a}" stroke-width="3" fill="none" stroke-linecap="round"/>`,
  roundroot: (c, a) =>
    `<path d="M24 20c-2-6-6-10-10-12M24 20c0-6 0-9 0-13M24 20c2-6 6-10 10-12" stroke="${LEAF}" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="24" cy="30" r="12" fill="${c}"/><path d="M12 28a12 12 0 0 1 24 0z" fill="${a}" opacity=".7"/><path d="M24 42v4" stroke="${c}" stroke-width="2" stroke-linecap="round"/>`,
  tuber: (c, a) =>
    `<path d="M9 28c0-9 8-14 17-13 9 0 14 5 13 12s-7 12-16 12S9 35 9 28z" fill="${c}"/>${[[17, 24], [27, 21], [31, 30], [20, 32]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.6" fill="${a}"/>`).join('')}`,
  bulb: (c, a) =>
    `<path d="M24 6v8M21 7l3 7 3-7" stroke="${a}" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M24 14c10 6 14 12 12 19-2 6-7 9-12 9s-10-3-12-9c-2-7 2-13 12-19z" fill="${c}"/><path d="M24 15c-4 8-4 18 0 27M24 15c4 8 4 18 0 27" stroke="#000" opacity=".15" stroke-width="1.5" fill="none"/>`,
  garlic: (c, a) =>
    `<path d="M24 5v10" stroke="${a}" stroke-width="3" stroke-linecap="round"/><path d="M24 14c11 4 16 11 14 19-2 6-8 9-14 9s-12-3-14-9c-2-8 3-15 14-19z" fill="${c}" stroke="${a}" stroke-width="1.5"/><path d="M24 15c-6 8-6 18 0 27M24 15c6 8 6 18 0 27M24 15v27" stroke="${a}" stroke-width="1.2" fill="none"/>`,
  stalk: (c, a) =>
    `${[16, 24, 32].map((x, i) => `<rect x="${x - 3}" y="${6 + i % 2 * 4}" width="6" height="${36 - (i % 2) * 4}" rx="3" fill="${c}"/>`).join('')}<rect x="12" y="32" width="24" height="10" rx="4" fill="${a}"/>`,
  pod: (c, a) =>
    `<path d="M10 36C14 18 26 9 39 8c1 4-1 8-4 9C30 30 20 38 10 36z" fill="${c}"/>${[[17, 30], [23, 25], [29, 19]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.2" fill="none" stroke="${a}" stroke-width="1.5"/>`).join('')}<path d="M39 8l3-3" stroke="${a}" stroke-width="2.5" stroke-linecap="round"/>`,
  okra: (c, a) =>
    `<path d="M24 6c5 0 6 4 6 8l-4 30h-4l-4-30c0-4 1-8 6-8z" fill="${c}"/><path d="M22 14l1.5 28M26 14l-1.5 28" stroke="${a}" stroke-width="1.4"/><rect x="20" y="4" width="8" height="5" rx="2" fill="${a}"/>`,
  squash: (c, a) =>
    `<path d="M24 10c5 0 7 3 7 8 0 3 5 7 5 14 0 7-6 11-12 11s-12-4-12-11c0-7 5-11 5-14 0-5 2-8 7-8z" fill="${c}"/><path d="M24 10V5" stroke="${a}" stroke-width="3.5" stroke-linecap="round"/>`,
  pumpkin: (c, a) =>
    `<ellipse cx="15" cy="29" rx="9" ry="12" fill="${c}"/><ellipse cx="33" cy="29" rx="9" ry="12" fill="${c}"/><ellipse cx="24" cy="29" rx="9" ry="13" fill="${c}" stroke="#000" stroke-opacity=".15" stroke-width="1.5"/><path d="M24 16c0-4 1-7 4-9" stroke="${a}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`,
  melon: (c, a) =>
    `<circle cx="24" cy="26" r="16" fill="${c}"/><path d="M12 18l24 16M12 34l24-16M24 10v32M8 26h32" stroke="${a}" stroke-width="1.3" opacity=".8"/>`,
  watermelon: (c, a) =>
    `<ellipse cx="24" cy="26" rx="18" ry="14" fill="${c}"/><path d="M12 15c4 7 4 15 0 22M20 12c3 9 3 19 0 28M28 12c-3 9-3 19 0 28M36 15c-4 7-4 15 0 22" stroke="${a}" stroke-width="2.4" fill="none"/>`,
  corn: (c, a) =>
    `<ellipse cx="24" cy="22" rx="8" ry="16" fill="${c}"/><path d="M18 14h12M17 20h14M17 26h14M18 32h12M21 8v28M27 8v28" stroke="#000" opacity=".12" stroke-width="1.2"/><path d="M24 44c-10-2-14-12-12-22 3 8 7 12 12 14 5-2 9-6 12-14 2 10-2 20-12 22z" fill="${a}"/>`,
  asparagus: (c, a) =>
    `${[16, 24, 32].map((x, i) => `<path d="M${x} 44V${12 + (i % 2) * 4}" stroke="${c}" stroke-width="5" stroke-linecap="round"/><path d="M${x - 3} ${14 + (i % 2) * 4}l3-6 3 6z" fill="${a}"/>`).join('')}`,
  berry: (c, a) =>
    `<path d="M24 44C14 38 9 28 11 20c2-5 8-6 13-3 5-3 11-2 13 3 2 8-3 18-13 24z" fill="${c}"/>${[[17, 23], [24, 22], [31, 23], [20, 30], [28, 30], [24, 37]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx=".9" ry="1.4" fill="#ffe082"/>`).join('')}<path d="M14 17l6-6 4 5 4-5 6 6-10 1z" fill="${a}"/>`,
  herb: (c, a) =>
    `<path d="M24 44V8" stroke="${a}" stroke-width="2.5" stroke-linecap="round"/>${[[12, -1], [18, 1], [24, -1], [30, 1], [36, -1]].map(([y, s]) => `<ellipse cx="${24 + s * 8}" cy="${y}" rx="7" ry="3.6" fill="${c}" transform="rotate(${s * -25} ${24 + s * 8} ${y})"/>`).join('')}<ellipse cx="24" cy="8" rx="3.5" ry="5" fill="${c}"/>`,
  basil: (c, a) =>
    `<path d="M24 44V20" stroke="${a}" stroke-width="2.5" stroke-linecap="round"/><ellipse cx="15" cy="26" rx="8" ry="12" fill="${c}" transform="rotate(-40 15 26)"/><ellipse cx="33" cy="26" rx="8" ry="12" fill="${c}" transform="rotate(40 33 26)"/><ellipse cx="24" cy="14" rx="7" ry="10" fill="${c}"/><path d="M24 22V7M15 32l-5-11M33 32l5-11" stroke="${a}" stroke-width="1.2" opacity=".8"/>`,
  fern: (c, a) =>
    `<path d="M24 44V12" stroke="${LEAF_DARK}" stroke-width="2" stroke-linecap="round"/>${[18, 24, 30, 36].map((y) => `<path d="M24 ${y}l-10-6M24 ${y}l10-6M24 ${y}l-6-8M24 ${y}l6-8" stroke="${c}" stroke-width="1.6" stroke-linecap="round"/>`).join('')}${petals(7, 1.6, 1.6, 5, a, 24, 9)}<circle cx="24" cy="9" r="2" fill="${a}"/>`,
  needle: (c, a) =>
    `<path d="M24 44V6" stroke="${LEAF_DARK}" stroke-width="2.5" stroke-linecap="round"/>${[10, 15, 20, 25, 30, 35, 40].map((y) => `<path d="M24 ${y}l-9-3M24 ${y}l9-3" stroke="${c}" stroke-width="2.2" stroke-linecap="round"/>`).join('')}<circle cx="15" cy="12" r="2" fill="${a}"/><circle cx="33" cy="22" r="2" fill="${a}"/>`,
  flower: (c, a) =>
    `<path d="M24 44V30" stroke="${LEAF}" stroke-width="3" stroke-linecap="round"/>${petals(8, 4.5, 8, 9, c, 24, 20)}<circle cx="24" cy="20" r="5.5" fill="${a}"/>`,
  nasturtium: (c, a) =>
    `<circle cx="15" cy="32" r="10" fill="${LEAF}"/><path d="M15 32l-6-4M15 32l7-3M15 32l1 8" stroke="#fff" opacity=".4" stroke-width="1"/>${petals(5, 5.5, 7, 7, c, 30, 18)}<circle cx="30" cy="18" r="3.5" fill="${a}"/>`,
  sunflower: (c, a) =>
    `<path d="M24 46V32" stroke="${LEAF}" stroke-width="3.5" stroke-linecap="round"/>${petals(14, 3.4, 7, 13, c, 24, 20)}<circle cx="24" cy="20" r="9" fill="${a}"/><circle cx="24" cy="20" r="5" fill="#000" opacity=".2"/>`
};

export const ICON_SHAPES = Object.keys(SHAPES);

export function iconMarkup(icon) {
  const shape = SHAPES[icon?.shape] ? icon.shape : 'herb';
  const c = HEX.test(icon?.color) ? icon.color : '#4c8a2c';
  const a = HEX.test(icon?.accent) ? icon.accent : '#2e5d1c';
  const body = SHAPES[shape](c, a).replace(/fill="(#fff|#ffe082)"/g, 'fill="$1" stroke="none"');
  return `<g stroke="${INK}" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round">${body}</g>`;
}

/** Full standalone SVG string for a crop icon. */
export function cropIconSvg(crop, size = 48) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="${size}" height="${size}" aria-hidden="true" focusable="false">${iconMarkup(crop?.icon)}</svg>`;
}

/** data: URL for drawing an icon onto a canvas. */
export function cropIconDataUrl(crop, size = 96) {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(cropIconSvg(crop, size))}`;
}

// PNG export of a bed layout, drawn on a canvas (icons are our own SVGs loaded as data: URLs).
import { gridSize, SEASON_LABELS } from './grid.js';
import { cropIconDataUrl } from './icons.js';

function loadImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/** @returns {Promise<Blob>} */
export async function bedToPng(bed, season, byId, { analysis } = {}) {
  const { cols, rows } = gridSize(bed);
  const cell = Math.max(36, Math.min(96, Math.floor(900 / Math.max(cols, rows))));
  const pad = 24;
  const head = 64;
  const plantings = bed.plantings[season] || [];
  const legendIds = [...new Set(plantings.map((p) => p.cropId))].filter((id) => byId.has(id));
  const legendRows = Math.ceil(legendIds.length / 3);
  const w = Math.max(cols * cell + pad * 2, 520);
  const h = head + rows * cell + pad * 2 + legendRows * 28 + 30;
  const canvas = document.createElement('canvas');
  const scale = 2;
  canvas.width = w * scale;
  canvas.height = h * scale;
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);
  ctx.fillStyle = '#faf6ee';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#2b2118';
  ctx.font = '700 22px system-ui, "Segoe UI", Roboto, Arial, sans-serif';
  ctx.fillText(`${bed.name} – ${SEASON_LABELS[season]}`, pad, 34);
  ctx.font = '13px system-ui, "Segoe UI", Roboto, Arial, sans-serif';
  ctx.fillStyle = '#5d4b38';
  ctx.fillText(`${bed.width} × ${bed.length} ${bed.unit}, ${bed.cell} ${bed.unit} squares · south: ${bed.south} · ${bed.sun} sun · Plotwise`, pad, 54);

  const ox = pad;
  const oy = head;
  ctx.fillStyle = '#9a6338';
  ctx.fillRect(ox - 6, oy - 6, cols * cell + 12, rows * cell + 12);
  ctx.fillStyle = '#7d4f2c';
  ctx.fillRect(ox, oy, cols * cell, rows * cell);
  ctx.strokeStyle = 'rgba(243,226,196,.45)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= cols; x++) {
    ctx.beginPath();
    ctx.moveTo(ox + x * cell, oy);
    ctx.lineTo(ox + x * cell, oy + rows * cell);
    ctx.stroke();
  }
  for (let y = 0; y <= rows; y++) {
    ctx.beginPath();
    ctx.moveTo(ox, oy + y * cell);
    ctx.lineTo(ox + cols * cell, oy + y * cell);
    ctx.stroke();
  }

  const icons = new Map();
  await Promise.all(legendIds.map(async (id) => icons.set(id, await loadImage(cropIconDataUrl(byId.get(id), 128)))));

  for (const p of plantings) {
    const crop = byId.get(p.cropId);
    if (!crop) continue;
    const x = ox + p.x * cell;
    const y = oy + p.y * cell;
    const pw = p.w * cell;
    const ph = p.h * cell;
    ctx.fillStyle = 'rgba(250,246,238,.92)';
    ctx.fillRect(x + 2, y + 2, pw - 4, ph - 4);
    const warn = analysis?.get(p.id)?.warnings?.some((wn) => wn.type === 'avoid');
    if (warn) {
      ctx.strokeStyle = '#c62828';
      ctx.lineWidth = 3;
      ctx.strokeRect(x + 3, y + 3, pw - 6, ph - 6);
    }
    const s = Math.min(pw, ph) * 0.6;
    const img = icons.get(p.cropId);
    if (img) ctx.drawImage(img, x + (pw - s) / 2, y + (ph - s) / 2 - 6, s, s);
    ctx.fillStyle = '#2b2118';
    ctx.font = `600 ${Math.max(10, Math.min(13, cell / 4))}px system-ui, Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(`×${p.count}`, x + pw / 2, y + ph - 6);
    ctx.textAlign = 'left';
  }

  // Legend
  ctx.font = '13px system-ui, "Segoe UI", Roboto, Arial, sans-serif';
  const ly = oy + rows * cell + pad + 10;
  legendIds.forEach((id, i) => {
    const crop = byId.get(id);
    const lx = pad + (i % 3) * 170;
    const yy = ly + Math.floor(i / 3) * 28;
    const img = icons.get(id);
    if (img) ctx.drawImage(img, lx, yy - 16, 22, 22);
    const n = plantings.filter((p) => p.cropId === id).reduce((a, p) => a + p.count, 0);
    ctx.fillStyle = '#2b2118';
    ctx.fillText(`${crop.name} (${n})`, lx + 28, yy);
  });
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('PNG export failed'))), 'image/png'));
}

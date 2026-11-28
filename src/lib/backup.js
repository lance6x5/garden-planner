// JSON export / import of everything Plotwise stores, so nothing is trapped in one browser.
import { sanitizeState, SCHEMA } from './state.js';

export const BACKUP_APP = 'plotwise';
const MAX_PHOTO_CHARS = 3_000_000; // ~2.2 MB per photo as a data URL
const PHOTO_RE = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;

/**
 * @param state app state
 * @param photos { [photoId]: dataURL } (optional)
 */
export function buildBackup(state, photos = {}) {
  return JSON.stringify(
    { app: BACKUP_APP, schema: SCHEMA, exported: new Date().toISOString(), state, photos },
    null,
    1
  );
}

/** Parse and validate a backup file. Throws a friendly Error on anything unexpected. */
export function parseBackup(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error("That file isn't valid JSON.");
  }
  if (!data || data.app !== BACKUP_APP || typeof data.state !== 'object') {
    throw new Error("That file isn't a Plotwise backup.");
  }
  const state = sanitizeState(data.state);
  const photos = {};
  if (data.photos && typeof data.photos === 'object') {
    for (const [k, v] of Object.entries(data.photos)) {
      if (/^[\w:.-]{1,80}$/.test(k) && typeof v === 'string' && v.length < MAX_PHOTO_CHARS && PHOTO_RE.test(v)) photos[k] = v;
    }
  }
  return { state, photos };
}

export function dataUrlToBlob(dataUrl) {
  const [head, b64] = dataUrl.split(',');
  const type = /data:([^;]+)/.exec(head)?.[1] || 'image/jpeg';
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type });
}

export function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
}

export function downloadFile(name, content, type) {
  const blob = content instanceof Blob ? content : new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

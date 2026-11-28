// Local persistence. The garden (profile, plan, beds, logs, journal text) is one JSON document in
// IndexedDB; journal photos are compressed JPEG blobs in a second store. If IndexedDB is unavailable
// (some private modes) the document falls back to localStorage and photos are disabled.
// Every call is wrapped in try/catch; nothing ever leaves the browser.

const DB_NAME = 'plotwise';
const DB_VERSION = 1;
const KV = 'kv';
const PHOTOS = 'photos';
const STATE_KEY = 'state';
const LS_STATE = 'plotwise:state';

let dbPromise = null;

function openDb() {
  if (typeof indexedDB === 'undefined') return Promise.reject(new Error('no indexedDB'));
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(KV)) db.createObjectStore(KV);
        if (!db.objectStoreNames.contains(PHOTOS)) db.createObjectStore(PHOTOS);
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
      req.onblocked = () => reject(new Error('IndexedDB blocked'));
    }).catch((e) => {
      dbPromise = null;
      throw e;
    });
  }
  return dbPromise;
}

function run(store, mode, fn) {
  return openDb().then(
    (db) =>
      new Promise((resolve, reject) => {
        const t = db.transaction(store, mode);
        const req = fn(t.objectStore(store));
        t.oncomplete = () => resolve(req?.result);
        t.onerror = () => reject(t.error);
        t.onabort = () => reject(t.error);
      })
  );
}

export async function loadState() {
  try {
    const v = await run(KV, 'readonly', (s) => s.get(STATE_KEY));
    if (v) return v;
  } catch {
    /* fall through to localStorage */
  }
  try {
    const raw = localStorage.getItem(LS_STATE);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/** @returns {Promise<boolean>} true if saved somewhere */
export async function saveState(state) {
  try {
    await run(KV, 'readwrite', (s) => s.put(state, STATE_KEY));
    return true;
  } catch {
    try {
      localStorage.setItem(LS_STATE, JSON.stringify(state));
      return true;
    } catch {
      return false;
    }
  }
}

export async function photosAvailable() {
  try {
    await openDb();
    return true;
  } catch {
    return false;
  }
}

export async function putPhoto(id, blob) {
  return run(PHOTOS, 'readwrite', (s) => s.put(blob, id));
}

export async function getPhoto(id) {
  try {
    return (await run(PHOTOS, 'readonly', (s) => s.get(id))) || null;
  } catch {
    return null;
  }
}

export async function deletePhoto(id) {
  try {
    await run(PHOTOS, 'readwrite', (s) => s.delete(id));
  } catch {
    /* ignore */
  }
}

export async function allPhotoIds() {
  try {
    return (await run(PHOTOS, 'readonly', (s) => s.getAllKeys())) || [];
  } catch {
    return [];
  }
}

/** Delete everything Plotwise stored in this browser. */
export async function clearAll() {
  try {
    await run(KV, 'readwrite', (s) => s.clear());
    await run(PHOTOS, 'readwrite', (s) => s.clear());
  } catch {
    /* ignore */
  }
  try {
    localStorage.removeItem(LS_STATE);
  } catch {
    /* ignore */
  }
}

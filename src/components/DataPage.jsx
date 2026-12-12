import { useState } from 'react';
import { buildBackup, parseBackup, downloadFile, blobToDataUrl, dataUrlToBlob } from '../lib/backup.js';
import { getPhoto, putPhoto, clearAll } from '../lib/db.js';
import { defaultState } from '../lib/state.js';
import Icon from './Icon.jsx';

export default function DataPage({ app }) {
  const { state, update, today } = app;
  const [withPhotos, setWithPhotos] = useState(true);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const photoCount = state.journal.reduce((a, j) => a + j.photoIds.length, 0);

  async function exportJson() {
    setError('');
    const photos = {};
    if (withPhotos) {
      for (const j of state.journal) {
        for (const id of j.photoIds) {
          const b = await getPhoto(id);
          if (b) photos[id] = await blobToDataUrl(b);
        }
      }
    }
    downloadFile(`plotwise-backup-${today}.json`, buildBackup(state, photos), 'application/json');
    setMsg(`Exported your garden${withPhotos && photoCount ? ` with ${Object.keys(photos).length} photos` : ''}.`);
  }

  async function importJson(e) {
    setError('');
    setMsg('');
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 60 * 1024 * 1024) {
      setError('That file is too large.');
      return;
    }
    try {
      const { state: incoming, photos } = parseBackup(await file.text());
      if (!window.confirm('Replace everything in Plotwise with this backup? Export first if you want to keep your current data.')) return;
      let n = 0;
      for (const [id, url] of Object.entries(photos)) {
        try {
          await putPhoto(id, dataUrlToBlob(url));
          n++;
        } catch {
          /* photos unavailable in this browser */
        }
      }
      update(() => incoming);
      setMsg(`Imported ${incoming.beds.length} beds, ${Object.keys(incoming.plan).length} planned crops, ${incoming.harvests.length} harvests and ${incoming.journal.length} journal entries${n ? ` (${n} photos)` : ''}.`);
    } catch (err) {
      setError(err.message || "Couldn't read that file.");
    }
  }

  async function reset() {
    await clearAll();
    update(() => defaultState());
    setConfirmReset(false);
    setMsg('All Plotwise data on this device was deleted.');
  }

  return (
    <div className="stack narrow">
      <h1>Your data</h1>
      <p className="lede">
        Everything you enter (location, plan, beds, harvests, journal and photos) is stored only in this browser. Back it up or move it to another device with a JSON file.
      </p>

      <section className="card stack">
        <h2>Export</h2>
        <label className="check">
          <input type="checkbox" checked={withPhotos} onChange={(e) => setWithPhotos(e.target.checked)} /> Include journal photos ({photoCount})
        </label>
        <div className="actions"><button type="button" className="btn primary" onClick={exportJson}><Icon name="download" /> Download backup (.json)</button></div>
      </section>

      <section className="card stack">
        <h2>Import</h2>
        <p className="small muted">Replaces the data on this device with a Plotwise backup file.</p>
        <label className="btn file-btn" style={{ alignSelf: 'flex-start' }}>
          <Icon name="box" /> Choose a backup file…
          <input type="file" accept="application/json,.json" onChange={importJson} className="visually-hidden" />
        </label>
      </section>

      {msg && <p className="banner ok" role="status">{msg}</p>}
      {error && <p className="banner warn" role="alert">{error}</p>}

      <section className="card stack danger-zone">
        <h2>Reset all data</h2>
        <p>Deletes your location, plan, custom crops, beds, harvest log, journal and photos from this device. This can't be undone.</p>
        {!confirmReset ? (
          <div className="actions"><button type="button" className="btn danger" onClick={() => setConfirmReset(true)}><Icon name="trash" /> Reset all data…</button></div>
        ) : (
          <div className="actions" role="group" aria-label="Confirm reset">
            <strong>Are you sure?</strong>
            <button type="button" className="btn danger" onClick={reset}>Yes, delete everything</button>
            <button type="button" className="btn" onClick={() => setConfirmReset(false)}>Cancel</button>
          </div>
        )}
      </section>

      <section className="card">
        <h2>Privacy</h2>
        <p>
          Plotwise has no accounts and no server. Your garden data, ZIP code and location never leave your device. The ZIP-to-zone lookup uses a table bundled with the app. The only outside request is an anonymous visit count (see the README), which never includes any of your data.
        </p>
      </section>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { compressPhoto } from '../lib/photo.js';
import { putPhoto, getPhoto, deletePhoto, photosAvailable } from '../lib/db.js';
import { uid } from '../lib/state.js';
import { formatLong } from '../lib/dates.js';
import Icon from './Icon.jsx';

const MAX_PHOTOS = 6;

export default function Journal({ app }) {
  const { state, update, today } = app;
  const [date, setDate] = useState(today);
  const [text, setText] = useState('');
  const [files, setFiles] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [canPhoto, setCanPhoto] = useState(true);

  useEffect(() => {
    photosAvailable().then(setCanPhoto);
  }, []);

  async function save(e) {
    e.preventDefault();
    setError('');
    if (!text.trim() && !files.length) {
      setError('Write a note or add a photo.');
      return;
    }
    setBusy(true);
    try {
      const photoIds = [];
      for (const f of files.slice(0, MAX_PHOTOS)) {
        const blob = await compressPhoto(f);
        const id = uid('ph');
        await putPhoto(id, blob);
        photoIds.push(id);
      }
      const entry = { id: uid('j'), date, text: text.trim().slice(0, 5000), photoIds };
      update((s) => ({ ...s, journal: [entry, ...s.journal].sort((a, b) => b.date.localeCompare(a.date)) }));
      setText('');
      setFiles([]);
      e.target.reset();
    } catch (err) {
      setError(err?.message || "Couldn't save that photo.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(entry) {
    if (!window.confirm('Delete this journal entry and its photos?')) return;
    for (const id of entry.photoIds) await deletePhoto(id);
    update((s) => ({ ...s, journal: s.journal.filter((j) => j.id !== entry.id) }));
  }

  return (
    <div className="stack">
      <div className="page-head">
        <h1>Garden journal</h1>
        <p className="sub">What came up, what the weather did, what to change next year. Photos are shrunk on this device before they are saved.</p>
      </div>
      <form className="card stack" onSubmit={save}>
        <div className="grid-2">
          <label className="field">
            <span>Date</span>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
          </label>
          {canPhoto && (
            <label className="field">
              <span>Photos (up to {MAX_PHOTOS}, compressed on your device)</span>
              <input type="file" accept="image/*" multiple onChange={(e) => setFiles([...e.target.files].slice(0, MAX_PHOTOS))} />
            </label>
          )}
        </div>
        <label className="field">
          <span>Notes</span>
          <textarea rows="4" maxLength={5000} value={text} onChange={(e) => setText(e.target.value)} placeholder="First tomatoes set fruit. Aphids on the kale; sprayed with water." />
        </label>
        {!canPhoto && <p className="small muted">Photos need IndexedDB, which this browser has turned off (private mode?). Notes still work.</p>}
        {error && <p className="banner warn" role="alert">{error}</p>}
        <div className="actions">
          <button type="submit" className="btn primary big" disabled={busy}><Icon name="pencil" /> {busy ? 'Saving…' : 'Add entry'}</button>
        </div>
      </form>

      {state.journal.length === 0 ? (
        <p className="muted">No entries yet. Notes and photos stay on this device (include photos in a backup from the Data page).</p>
      ) : (
        <ul className="journal">
          {state.journal.map((j) => (
            <li key={j.id} className="card">
              <div className="row-between">
                <h2 className="h3">{formatLong(j.date)}</h2>
                <button type="button" className="btn small icon-only quiet" onClick={() => remove(j)} aria-label={`Delete the entry from ${formatLong(j.date)}`}><Icon name="trash" /></button>
              </div>
              {j.text && <p className="pre">{j.text}</p>}
              {j.photoIds.length > 0 && (
                <div className="photos">
                  {j.photoIds.map((id) => <Photo key={id} id={id} />)}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Photo({ id }) {
  const [url, setUrl] = useState(null);
  useEffect(() => {
    let u = null;
    let alive = true;
    getPhoto(id).then((blob) => {
      if (blob && alive) {
        u = URL.createObjectURL(blob);
        setUrl(u);
      }
    });
    return () => {
      alive = false;
      if (u) URL.revokeObjectURL(u);
    };
  }, [id]);
  if (!url) return <span className="photo missing">Photo not on this device</span>;
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className="photo">
      <img src={url} alt="Garden journal photo" loading="lazy" />
    </a>
  );
}

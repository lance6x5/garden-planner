import { useState } from 'react';
import { DEFAULT_CROPS, SUN_LABELS, FROST_LABELS, METHOD_LABELS, CROP_DATA_NOTE, slugify, normalizeCrop, HEX } from '../lib/crops.js';
import { planCrop, resolveMethod } from '../lib/schedule.js';
import { formatShort } from '../lib/dates.js';
import { ICON_SHAPES } from '../lib/icons.js';
import { plantsForHousehold } from '../lib/quantity.js';
import CropIcon from './CropIcon.jsx';
import { planEntry } from './Crops.jsx';
import Icon from './Icon.jsx';

const KIND = { main: 'Main planting', succession: 'Succession', fall: 'Fall planting' };

export default function CropDetail({ app, id }) {
  const { byId, state, update, frost, go } = app;
  const [editing, setEditing] = useState(id === 'new');
  if (id === 'new') return <CropForm app={app} crop={null} onDone={(newId) => go(newId ? `crop/${newId}` : 'crops')} />;
  const crop = byId.get(id);
  if (!crop) {
    return (
      <div className="card">
        <h1>Crop not found</h1>
        <a href="#/crops">Back to crops</a>
      </div>
    );
  }
  if (editing) return <CropForm app={app} crop={crop} onDone={(x) => (x ? setEditing(false) : go('crops'))} />;

  const opts = state.plan[crop.id];
  const setOpt = (patch) => update((s) => ({ ...s, plan: { ...s.plan, [crop.id]: { ...(s.plan[crop.id] || planEntry(crop, 0)), ...patch } } }));
  const toggle = () =>
    update((s) => {
      const plan = { ...s.plan };
      if (plan[crop.id]) delete plan[crop.id];
      else plan[crop.id] = planEntry(crop, plantsForHousehold(crop, s.household, 'some'));
      return { ...s, plan };
    });
  const how = resolveMethod(crop, opts?.method);
  const plantings = frost ? planCrop(crop, frost, opts || {}) : [];
  const name = (cid) => byId.get(cid)?.name || cid;

  return (
    <article className="stack">
      <p style={{ margin: 0 }}><a className="back-link" href="#/crops"><Icon name="chevron-left" /> All crops</a></p>
      <header className="crop-head card">
        <span className="packet-window"><CropIcon crop={crop} size={104} seal /></span>
        <div>
          <h1>{crop.name}</h1>
          <p className="muted">{crop.varieties}</p>
          <div className="actions">
            <button type="button" className={`btn ${opts ? 'on' : 'primary'}`} aria-pressed={Boolean(opts)} onClick={toggle}>
              <Icon name={opts ? 'check' : 'plus'} />
              {opts ? 'In my plan (remove)' : 'Add to my plan'}
            </button>
            <button type="button" className="btn" onClick={() => setEditing(true)}><Icon name="pencil" /> Edit values</button>
          </div>
        </div>
      </header>

      {opts && (
        <section className="card">
          <h2>In your plan</h2>
          <div className="grid-2">
            <label className="field">
              <span>Plants planned</span>
              <input type="number" min="0" max="9999" value={opts.plants} onChange={(e) => setOpt({ plants: Math.max(0, Math.round(Number(e.target.value) || 0)) })} />
              <span className="small muted">Plants placed in the layout override this.</span>
            </label>
            {crop.method === 'both' && (
              <label className="field">
                <span>How to start</span>
                <select value={opts.method} onChange={(e) => setOpt({ method: e.target.value })}>
                  <option value="auto">Direct sow (default)</option>
                  <option value="transplant">Start indoors, then transplant</option>
                  <option value="sow">Direct sow</option>
                </select>
              </label>
            )}
            {how === 'transplant' && (
              <label className="field">
                <span>Transplants</span>
                <select value={opts.source} onChange={(e) => setOpt({ source: e.target.value })}>
                  <option value="seed">Grow my own from seed</option>
                  <option value="transplant">Buy plants from a nursery</option>
                </select>
              </label>
            )}
          </div>
          {crop.succession && crop.method !== 'indoor' && (
            <label className="check">
              <input type="checkbox" checked={opts.successions} onChange={(e) => setOpt({ successions: e.target.checked })} /> Succession sowings every {Math.round(crop.succession / 7)} weeks
            </label>
          )}
          {crop.fallWeeks !== null && (crop.sowWeeks !== null || crop.transplantWeeks !== null) && (
            <label className="check">
              <input type="checkbox" checked={opts.fall} onChange={(e) => setOpt({ fall: e.target.checked })} /> Add a fall planting
            </label>
          )}
        </section>
      )}

      <section className="card">
        <h2>Your dates</h2>
        {!frost ? (
          <p><a href="#/setup">Set your location</a> to see dates.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th scope="col">Planting</th><th scope="col">Start indoors</th><th scope="col">In the ground</th><th scope="col">Harvest</th></tr>
              </thead>
              <tbody>
                {plantings.map((p) => (
                  <tr key={`${p.kind}${p.n}`}>
                    <th scope="row">{KIND[p.kind]}{p.n ? ` ${p.n + 1}` : ''}</th>
                    <td>{p.indoor ? formatShort(p.indoor[0]) : '—'}</td>
                    <td>{formatShort(p.inGround)} <span className="small muted">({p.how === 'transplant' ? 'transplant' : crop.seedLabel === 'seeds' ? 'sow' : 'plant'})</span></td>
                    <td className={p.tooLate ? 'warn' : ''}>
                      {p.tooLate ? 'Season too short' : `${formatShort(p.harvest[0])} – ${formatShort(p.harvest[1])}${p.harvest[0].slice(0, 4) !== p.inGround.slice(0, 4) ? ' (next year)' : ''}`}
                      {p.perennial && p.establishYears ? <span className="small muted"> from year {p.establishYears + 1}</span> : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="card">
        <h2>Growing facts</h2>
        <dl className="facts">
          <div><dt>Sun</dt><dd>{SUN_LABELS[crop.sun]}</dd></div>
          <div><dt>Frost tolerance</dt><dd>{FROST_LABELS[crop.frost]}</dd></div>
          <div><dt>Start</dt><dd>{METHOD_LABELS[crop.method]}{crop.indoorWeeks !== null && crop.method !== 'direct' ? `, ${crop.indoorWeeks} wk before last frost` : ''}</dd></div>
          <div><dt>Germination</dt><dd>{crop.germDays[0]}–{crop.germDays[1]} days</dd></div>
          <div><dt>Maturity</dt><dd>{crop.maturity[0]}–{crop.maturity[1]} days from {crop.maturityFrom === 'transplant' ? 'transplant' : 'sowing'}</dd></div>
          <div><dt>Spacing</dt><dd>{crop.spacing.inRow}" in row, {crop.spacing.rows}" rows</dd></div>
          <div><dt>Per square foot</dt><dd>{crop.perSquare >= 1 ? Math.round(crop.perSquare) : `1 per ${Math.round(1 / crop.perSquare)} sq ft`}</dd></div>
          <div><dt>Yield</dt><dd>{crop.yield.amount} {crop.yield.unit} per plant</dd></div>
          <div><dt>Family</dt><dd>{crop.family}</dd></div>
          <div><dt>Height</dt><dd>{crop.height}</dd></div>
          {crop.succession && <div><dt>Succession</dt><dd>every {crop.succession} days</dd></div>}
          {crop.fallWeeks !== null && <div><dt>Fall planting</dt><dd>{crop.fallWeeks >= 0 ? `${crop.fallWeeks} wk before` : `${-crop.fallWeeks} wk after`} first fall frost</dd></div>}
        </dl>
        {crop.tips && <p className="tip"><Icon name="tip" /> <span>{crop.tips}</span></p>}
        <h3>Companions</h3>
        <p>{crop.companions.length ? crop.companions.map(name).join(', ') : 'None listed.'}</p>
        <h3>Keep apart from</h3>
        <p>{crop.avoid.length ? crop.avoid.map(name).join(', ') : 'None listed.'}</p>
        <p className="small muted">{CROP_DATA_NOTE}</p>
      </section>
    </article>
  );
}

const NUM_FIELDS = [
  ['indoorWeeks', 'Start indoors (weeks before last frost)', true],
  ['transplantWeeks', 'Transplant (weeks after last frost, negative = before)', true],
  ['sowWeeks', 'Direct sow (weeks after last frost, negative = before)', true],
  ['harvestWeeks', 'Harvest lasts (weeks)'],
  ['succession', 'Succession interval (days)', true],
  ['fallWeeks', 'Fall planting (weeks before first fall frost)', true],
  ['perSquare', 'Plants per square foot'],
  ['perPerson', 'Plants per person'],
  ['seedsPerHole', 'Seeds per spot'],
  ['perPacket', 'Seeds per packet']
];

function CropForm({ app, crop, onDone }) {
  const { update, byId, crops } = app;
  const base = crop || normalizeCrop({ id: '', name: '', cat: 'vegetable', custom: true });
  const [c, setC] = useState(() => JSON.parse(JSON.stringify(base)));
  const [error, setError] = useState('');
  const isDefault = crop && !crop.custom;
  const set = (k, v) => setC((o) => ({ ...o, [k]: v }));
  const num = (v) => (v === '' ? null : Number(v));
  const toggleList = (k, cid) => setC((o) => ({ ...o, [k]: o[k].includes(cid) ? o[k].filter((x) => x !== cid) : [...o[k], cid] }));

  function save(e) {
    e.preventDefault();
    if (!c.name.trim()) {
      setError('Give the crop a name.');
      return;
    }
    if (c.sowWeeks === null && c.transplantWeeks === null && c.fallWeeks === null) {
      setError('Set at least one of: transplant, direct sow or fall planting timing.');
      return;
    }
    let id = crop?.id;
    if (!id) {
      const s = slugify(c.name) || 'crop';
      id = `custom-${s}`;
      let i = 2;
      while (byId.has(id)) id = `custom-${s}-${i++}`;
    }
    const clean = normalizeCrop({ ...c, id });
    update((s) => {
      const customCrops = { ...s.customCrops };
      if (isDefault) {
        const def = DEFAULT_CROPS.find((d) => d.id === id);
        const diff = {};
        for (const [k, v] of Object.entries(clean)) {
          if (['id', 'edited', 'custom'].includes(k)) continue;
          if (JSON.stringify(v) !== JSON.stringify(normalizeCrop(def)[k])) diff[k] = v;
        }
        if (Object.keys(diff).length) customCrops[id] = diff;
        else delete customCrops[id];
      } else {
        const { edited, ...rest } = clean;
        customCrops[id] = { ...rest, custom: true };
      }
      return { ...s, customCrops };
    });
    onDone(id);
  }

  function resetOrDelete() {
    const id = crop.id;
    const msg = isDefault ? `Reset ${crop.name} to the bundled values?` : `Delete ${crop.name}? It will also be removed from your plan and beds.`;
    if (!window.confirm(msg)) return;
    update((s) => {
      const customCrops = { ...s.customCrops };
      delete customCrops[id];
      if (isDefault) return { ...s, customCrops };
      const plan = { ...s.plan };
      delete plan[id];
      const beds = s.beds.map((b) => ({ ...b, plantings: Object.fromEntries(Object.entries(b.plantings).map(([k, l]) => [k, l.filter((p) => p.cropId !== id)])) }));
      return { ...s, customCrops, plan, beds };
    });
    onDone(isDefault ? id : null);
  }

  const others = crops.filter((o) => o.id !== c.id);
  return (
    <form className="stack" onSubmit={save}>
      <h1>{crop ? `Edit ${crop.name}` : 'Add a custom crop'}</h1>
      <p className="muted">Your values are saved on this device and override the defaults everywhere in the app.</p>
      <fieldset className="card">
        <legend>Basics</legend>
        <div className="grid-2">
          <label className="field"><span>Name (plural, e.g. "Tomatillos")</span><input required maxLength={60} value={c.name} onChange={(e) => set('name', e.target.value)} /></label>
          <label className="field"><span>Singular (e.g. "tomatillo")</span><input maxLength={60} value={c.singular} onChange={(e) => set('singular', e.target.value)} /></label>
          <label className="field"><span>Type</span>
            <select value={c.cat} onChange={(e) => set('cat', e.target.value)}>
              <option value="vegetable">Vegetable</option><option value="fruit">Fruit</option><option value="herb">Herb</option><option value="flower">Flower</option>
            </select>
          </label>
          <label className="field"><span>Plant family (for rotation)</span><input maxLength={40} value={c.family} onChange={(e) => set('family', e.target.value)} /></label>
          <label className="field"><span>Sun</span>
            <select value={c.sun} onChange={(e) => set('sun', e.target.value)}>{Object.entries(SUN_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
          </label>
          <label className="field"><span>Frost tolerance</span>
            <select value={c.frost} onChange={(e) => set('frost', e.target.value)}>{Object.entries(FROST_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
          </label>
          <label className="field"><span>Season</span>
            <select value={c.season} onChange={(e) => set('season', e.target.value)}><option value="cool">Cool</option><option value="warm">Warm</option></select>
          </label>
          <label className="field"><span>Start method</span>
            <select value={c.method} onChange={(e) => set('method', e.target.value)}>{Object.entries(METHOD_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
          </label>
          <label className="field"><span>Height</span>
            <select value={c.height} onChange={(e) => set('height', e.target.value)}><option value="short">Short</option><option value="medium">Medium</option><option value="tall">Tall (shades neighbours)</option></select>
          </label>
          <label className="field"><span>Varieties note</span><input maxLength={200} value={c.varieties} onChange={(e) => set('varieties', e.target.value)} /></label>
        </div>
        <label className="check"><input type="checkbox" checked={c.easy} onChange={(e) => set('easy', e.target.checked)} /> Easy for beginners</label>
        <label className="check"><input type="checkbox" checked={c.container} onChange={(e) => set('container', e.target.checked)} /> Grows well in containers</label>
        <label className="check"><input type="checkbox" checked={c.perennial} onChange={(e) => set('perennial', e.target.checked)} /> Perennial</label>
      </fieldset>

      <fieldset className="card">
        <legend>Timing, spacing and yield</legend>
        <div className="grid-3">
          <label className="field"><span>Germination days (min)</span><input type="number" min="1" value={c.germDays[0]} onChange={(e) => set('germDays', [Number(e.target.value), c.germDays[1]])} /></label>
          <label className="field"><span>Germination days (max)</span><input type="number" min="1" value={c.germDays[1]} onChange={(e) => set('germDays', [c.germDays[0], Number(e.target.value)])} /></label>
          <label className="field"><span>Days to maturity (min)</span><input type="number" min="1" value={c.maturity[0]} onChange={(e) => set('maturity', [Number(e.target.value), c.maturity[1]])} /></label>
          <label className="field"><span>Days to maturity (max)</span><input type="number" min="1" value={c.maturity[1]} onChange={(e) => set('maturity', [c.maturity[0], Number(e.target.value)])} /></label>
          <label className="field"><span>Maturity counted from</span>
            <select value={c.maturityFrom} onChange={(e) => set('maturityFrom', e.target.value)}><option value="sow">Sowing</option><option value="transplant">Transplanting</option></select>
          </label>
          <label className="field"><span>Spacing in row (in)</span><input type="number" min="1" value={c.spacing.inRow} onChange={(e) => set('spacing', { ...c.spacing, inRow: Number(e.target.value) })} /></label>
          <label className="field"><span>Between rows (in)</span><input type="number" min="1" value={c.spacing.rows} onChange={(e) => set('spacing', { ...c.spacing, rows: Number(e.target.value) })} /></label>
          <label className="field"><span>Yield per plant</span><input type="number" min="0" step="any" value={c.yield.amount} onChange={(e) => set('yield', { ...c.yield, amount: Number(e.target.value) })} /></label>
          <label className="field"><span>Yield unit</span><input maxLength={20} value={c.yield.unit} onChange={(e) => set('yield', { ...c.yield, unit: e.target.value })} /></label>
          <label className="field"><span>Germination rate (%)</span><input type="number" min="5" max="100" value={Math.round(c.germRate * 100)} onChange={(e) => set('germRate', Number(e.target.value) / 100)} /></label>
          {NUM_FIELDS.map(([k, label, nullable]) => (
            <label key={k} className="field">
              <span>{label}{nullable ? ' – blank if n/a' : ''}</span>
              <input type="number" step="any" value={c[k] ?? ''} onChange={(e) => set(k, nullable ? num(e.target.value) : Number(e.target.value))} />
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="card">
        <legend>Companions and tips</legend>
        <details>
          <summary>Good companions ({c.companions.length})</summary>
          <div className="check-grid">{others.map((o) => <label key={o.id} className="check"><input type="checkbox" checked={c.companions.includes(o.id)} onChange={() => toggleList('companions', o.id)} /> {o.name}</label>)}</div>
        </details>
        <details>
          <summary>Keep apart from ({c.avoid.length})</summary>
          <div className="check-grid">{others.map((o) => <label key={o.id} className="check"><input type="checkbox" checked={c.avoid.includes(o.id)} onChange={() => toggleList('avoid', o.id)} /> {o.name}</label>)}</div>
        </details>
        <label className="field"><span>Growing tips</span><textarea rows="3" maxLength={600} value={c.tips} onChange={(e) => set('tips', e.target.value)} /></label>
        <div className="grid-3">
          <label className="field"><span>Icon shape</span>
            <select value={c.icon.shape} onChange={(e) => set('icon', { ...c.icon, shape: e.target.value })}>{ICON_SHAPES.map((s) => <option key={s} value={s}>{s}</option>)}</select>
          </label>
          <label className="field"><span>Icon color</span><input type="color" value={HEX.test(c.icon.color) ? c.icon.color : '#4c8a2c'} onChange={(e) => set('icon', { ...c.icon, color: e.target.value })} /></label>
          <label className="field"><span>Accent color</span><input type="color" value={HEX.test(c.icon.accent) ? c.icon.accent : '#2e5d1c'} onChange={(e) => set('icon', { ...c.icon, accent: e.target.value })} /></label>
        </div>
        <p className="row"><CropIcon crop={c} size={64} seal /> Preview</p>
      </fieldset>

      {error && <p className="banner warn" role="alert">{error}</p>}
      <div className="actions">
        <button type="submit" className="btn primary">Save</button>
        <button type="button" className="btn" onClick={() => onDone(crop?.id)}>Cancel</button>
        {crop && (crop.custom || crop.edited) && (
          <button type="button" className="btn danger" onClick={resetOrDelete}>{isDefault ? 'Reset to defaults' : 'Delete crop'}</button>
        )}
      </div>
    </form>
  );
}

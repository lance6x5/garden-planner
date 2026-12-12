import { useMemo, useState } from 'react';
import { filterCrops, CROP_DATA_NOTE, SUN_LABELS } from '../lib/crops.js';
import { QUIZ_CROPS, suggestGarden } from '../lib/quiz.js';
import { calculate, plantsForHousehold, defaultHarvestPerPerson, DEFAULT_BUFFER } from '../lib/quantity.js';
import CropIcon from './CropIcon.jsx';
import Icon from './Icon.jsx';

export function planEntry(crop, plants) {
  return { plants: Math.max(0, Math.round(plants)), method: 'auto', source: 'seed', successions: Boolean(crop.succession), fall: false };
}

const TABS = [
  ['browse', 'Browse'],
  ['quiz', 'Plan my garden quiz'],
  ['calc', 'Quantity calculator']
];

export default function Crops({ app, tab }) {
  return (
    <div className="stack">
      <div className="page-head">
        <h1>Crops</h1>
        <a className="btn" href="#/crop/new"><Icon name="plus" /> Add a custom crop</a>
        <p className="sub">Sixty seed packets to choose from. Add the ones you want to grow; your calendar and shopping list follow.</p>
      </div>
      <nav className="tabs" aria-label="Crop tools">
        {TABS.map(([id, label]) => (
          <a key={id} href={`#/crops/${id}`} aria-current={tab === id ? 'page' : undefined}>
            {label}
          </a>
        ))}
      </nav>
      {tab === 'quiz' ? <Quiz app={app} /> : tab === 'calc' ? <Calculator app={app} /> : <Browse app={app} />}
      <p className="small muted">{CROP_DATA_NOTE} Based on widely published US extension guidance.</p>
      {Object.keys(app.state.plan).length > 0 && (
        <div className="sticky-next">
          <a className="btn primary" href="#/calendar">
            <span className="next-label">{Object.keys(app.state.plan).length} in your plan ·</span> See your calendar <Icon name="arrow-right" />
          </a>
        </div>
      )}
    </div>
  );
}

function Browse({ app }) {
  const { crops, state, update } = app;
  const [f, setF] = useState({ q: '', easy: false, container: false, sun: '', season: '', cat: '', space: '' });
  const list = useMemo(() => filterCrops(crops, f), [crops, f]);
  const set = (k) => (e) => setF((o) => ({ ...o, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const toggle = (crop) => {
    app.notify(state.plan[crop.id] ? `Removed ${crop.name} from your plan.` : `Added ${crop.name} to your plan.`, { undoable: Boolean(state.plan[crop.id]) });
    update((s) => {
      const plan = { ...s.plan };
      if (plan[crop.id]) delete plan[crop.id];
      else plan[crop.id] = planEntry(crop, plantsForHousehold(crop, s.household, 'some'));
      return { ...s, plan };
    });
  };
  const clear = () => setF({ q: '', easy: false, container: false, sun: '', season: '', cat: '', space: '' });
  const filtered = f.q || f.easy || f.container || f.sun || f.season || f.cat || f.space;

  return (
    <>
      <div className="filters card" role="search">
        <label className="field grow">
          <span>Search</span>
          <input type="search" value={f.q} onChange={set('q')} placeholder="Tomato, herbs, Brassicaceae…" />
        </label>
        <label className="field">
          <span>My sun</span>
          <select value={f.sun} onChange={set('sun')}>
            <option value="">Any</option>
            {Object.entries(SUN_LABELS).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Season</span>
          <select value={f.season} onChange={set('season')}>
            <option value="">Any</option>
            <option value="cool">Cool season</option>
            <option value="warm">Warm season</option>
          </select>
        </label>
        <label className="field">
          <span>Space</span>
          <select value={f.space} onChange={set('space')}>
            <option value="">Any</option>
            <option value="small">Small</option>
            <option value="medium">Medium</option>
            <option value="large">Large (sprawling)</option>
          </select>
        </label>
        <label className="field">
          <span>Type</span>
          <select value={f.cat} onChange={set('cat')}>
            <option value="">All</option>
            <option value="vegetable">Vegetables</option>
            <option value="fruit">Fruit</option>
            <option value="herb">Herbs</option>
            <option value="flower">Flowers</option>
          </select>
        </label>
        <label className="check">
          <input type="checkbox" checked={f.easy} onChange={set('easy')} /> Easy for beginners
        </label>
        <label className="check">
          <input type="checkbox" checked={f.container} onChange={set('container')} /> Containers OK
        </label>
      </div>
      <div className="row-between wrap">
        <p className="small muted result-count" aria-live="polite">{list.length} {list.length === 1 ? 'crop' : 'crops'}{filtered ? ' match' : ''}</p>
        {filtered && <button type="button" className="btn small quiet" onClick={clear}><Icon name="close" /> Clear filters</button>}
      </div>
      {list.length === 0 ? (
        <div className="card empty-state">
          <p>No crops match those filters. Try a broader season or sun setting, or add your own crop.</p>
          <button type="button" className="btn" onClick={clear}>Clear filters</button>
        </div>
      ) : (
        <ul className="crop-grid">
          {list.map((c) => {
            const inPlan = Boolean(state.plan[c.id]);
            return (
              <li key={c.id} className={`packet${inPlan ? ' in-plan' : ''}`}>
                {inPlan && <span className="packet-flag" aria-hidden="true"><Icon name="check" /></span>}
                <a className="packet-link" href={`#/crop/${c.id}`}>
                  <span className="packet-window"><CropIcon crop={c} size={72} seal /></span>
                  <span className="packet-name">{c.name}</span>
                  <span className="packet-meta">
                    {c.season === 'cool' ? 'Cool season' : 'Warm season'} · {c.sun === 'full' ? 'Full sun' : c.sun === 'part' ? 'Part sun' : 'Shade OK'}
                  </span>
                  <span className="packet-meta">{c.maturity[0]}–{c.maturity[1]} days to harvest</span>
                  <span className="tags">
                    {c.easy && <span className="badge good">Easy</span>}
                    {c.container && <span className="badge">Pots</span>}
                    {c.custom && <span className="badge">Custom</span>}
                    {c.edited && <span className="badge">Edited</span>}
                  </span>
                </a>
                <div className="packet-foot">
                  <button type="button" className={`btn small ${inPlan ? 'on' : ''}`} aria-pressed={inPlan} onClick={() => toggle(c)}>
                    <Icon name={inPlan ? 'check' : 'plus'} />
                    {inPlan ? 'In your plan' : 'Add to plan'}
                    <span className="visually-hidden"> {c.name}</span>
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

function Quiz({ app }) {
  const { crops, byId, state, update, go } = app;
  const [a, setA] = useState({ household: state.household, space: 32, sunHours: 7, containersOnly: false, appetite: {} });
  const [result, setResult] = useState(null);
  const set = (k) => (e) => setA((o) => ({ ...o, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const setApp = (id, v) => setA((o) => ({ ...o, appetite: { ...o.appetite, [id]: v } }));

  function run(e) {
    e.preventDefault();
    setResult(suggestGarden(crops, a));
  }
  function apply() {
    update((s) => {
      const plan = { ...s.plan };
      for (const p of result.picks) plan[p.cropId] = { ...(plan[p.cropId] || planEntry(byId.get(p.cropId), 0)), plants: p.plants };
      return { ...s, plan, household: Math.max(1, Math.round(Number(a.household) || 1)) };
    });
    go(state.profile ? 'calendar' : 'setup');
  }

  return (
    <form className="stack" onSubmit={run}>
      <fieldset className="card">
        <legend>Your garden</legend>
        <div className="grid-3">
          <label className="field">
            <span>Household size</span>
            <input type="number" min="1" max="20" value={a.household} onChange={set('household')} />
          </label>
          <label className="field">
            <span>Growing space (sq ft)</span>
            <input type="number" min="1" max="10000" value={a.space} onChange={set('space')} />
          </label>
          <label className="field">
            <span>Hours of direct sun</span>
            <input type="number" min="0" max="16" value={a.sunHours} onChange={set('sunHours')} />
          </label>
        </div>
        <label className="check">
          <input type="checkbox" checked={a.containersOnly} onChange={set('containersOnly')} /> I'm growing in containers only
        </label>
      </fieldset>
      <fieldset className="card">
        <legend>How much do you eat?</legend>
        <ul className="appetite">
          {QUIZ_CROPS.filter((id) => byId.has(id)).map((id) => {
            const c = byId.get(id);
            const v = a.appetite[id] || 'none';
            return (
              <li key={id}>
                <span className="appetite-name">
                  <CropIcon crop={c} size={34} seal /> {c.name}
                </span>
                <span className="seg small" role="radiogroup" aria-label={`${c.name}: how much`}>
                  {['none', 'some', 'lots'].map((opt) => (
                    <label key={opt} className={v === opt ? 'on' : ''}>
                      <input type="radio" name={`ap-${id}`} value={opt} checked={v === opt} onChange={() => setApp(id, opt)} />
                      {opt === 'none' ? 'None' : opt === 'some' ? 'Some' : 'Lots'}
                    </label>
                  ))}
                </span>
              </li>
            );
          })}
        </ul>
      </fieldset>
      <div className="actions">
        <button type="submit" className="btn primary big">Suggest my garden</button>
      </div>
      {result && (
        <section className="card" aria-live="polite">
          <h2>Suggested plan</h2>
          {result.picks.length === 0 ? (
            <p>Choose "Some" or "Lots" for a few crops above.</p>
          ) : (
            <>
              <ul className="result-list">
                {result.picks.map((p) => (
                  <li key={p.cropId}>
                    <CropIcon crop={byId.get(p.cropId)} size={34} seal /> <strong>{byId.get(p.cropId).name}</strong>: {p.plants} plant{p.plants === 1 ? '' : 's'} <span className="muted">(~{p.area} sq ft)</span>
                  </li>
                ))}
              </ul>
              <p className="small">
                Uses about {result.totalArea} of {result.space} sq ft.{' '}
                {result.scaled && 'Quantities were scaled down to fit your space.'}
              </p>
            </>
          )}
          {result.skipped.length > 0 && (
            <p className="small muted">
              Skipped: {result.skipped.map((s) => `${byId.get(s.cropId).name} (${s.reason})`).join(', ')}.
            </p>
          )}
          {result.picks.length > 0 && (
            <button type="button" className="btn primary" onClick={apply}>Add these to my plan</button>
          )}
        </section>
      )}
    </form>
  );
}

function Calculator({ app }) {
  const { crops, byId, state, update } = app;
  const [id, setId] = useState(Object.keys(state.plan)[0] || 'tomato');
  const crop = byId.get(id) || crops[0];
  const [household, setHousehold] = useState(state.household);
  const [per, setPer] = useState('');
  const [buffer, setBuffer] = useState(Math.round(DEFAULT_BUFFER * 100));
  const perPerson = per === '' ? defaultHarvestPerPerson(crop) : Number(per);
  const r = calculate(crop, { household, perPerson, buffer: Math.max(0, Number(buffer) || 0) / 100 });
  const unit = crop.yield.unit;

  const use = () => update((s) => ({ ...s, plan: { ...s.plan, [crop.id]: { ...(s.plan[crop.id] || planEntry(crop, 0)), plants: r.plants } } }));

  return (
    <section className="card stack">
      <div className="grid-2">
        <label className="field">
          <span>Crop</span>
          <select value={crop.id} onChange={(e) => { setId(e.target.value); setPer(''); }}>
            {crops.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Household size</span>
          <input type="number" min="1" max="20" value={household} onChange={(e) => setHousehold(e.target.value)} />
        </label>
        <label className="field">
          <span>Harvest per person ({unit} per season)</span>
          <input type="number" min="0" step="any" value={per === '' ? perPerson : per} onChange={(e) => setPer(e.target.value)} />
        </label>
        <label className="field">
          <span>Extra seed buffer (%)</span>
          <input type="number" min="0" max="200" value={buffer} onChange={(e) => setBuffer(e.target.value)} />
        </label>
      </div>
      <dl className="stats" aria-live="polite">
        <div><dt>Total harvest</dt><dd>{r.totalHarvest} {unit}</dd></div>
        <div><dt>Plants needed</dt><dd>{r.plants}</dd><dd className="small muted">at ~{crop.yield.amount} {unit} each</dd></div>
        <div><dt>{crop.seedLabel === 'seeds' ? 'Seeds to sow' : `${crop.seedLabel[0].toUpperCase()}${crop.seedLabel.slice(1)}`}</dt><dd>{r.seeds}</dd><dd className="small muted">{Math.round(crop.germRate * 100)}% germination{crop.seedsPerHole > 1 ? `, ${crop.seedsPerHole} per spot` : ''}</dd></div>
        <div><dt>To buy</dt><dd>{r.packets}</dd><dd className="small muted">{crop.packetLabel} (~{crop.perPacket} each)</dd></div>
        <div><dt>Space</dt><dd>{r.area} sq ft</dd></div>
      </dl>
      <div className="actions">
        <button type="button" className="btn primary" onClick={use}>
          {state.plan[crop.id] ? `Set ${crop.name} to ${r.plants} plants in my plan` : `Add ${r.plants} ${crop.name} to my plan`}
        </button>
      </div>
    </section>
  );
}

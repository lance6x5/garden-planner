import { useState } from 'react';
import { shoppingList, shoppingText } from '../lib/shopping.js';
import { DEFAULT_BUFFER } from '../lib/quantity.js';
import { stakeLabels } from '../lib/stakes.js';
import CropIcon from './CropIcon.jsx';
import Icon from './Icon.jsx';

export default function Shopping({ app }) {
  const { crops, state, update, byId, frost } = app;
  const [buffer, setBuffer] = useState(Math.round(DEFAULT_BUFFER * 100));
  const [copied, setCopied] = useState('');
  const list = shoppingList(crops, state.beds, state.plan, Math.max(0, Number(buffer) || 0) / 100);
  const checked = state.shoppingChecked;
  const toggle = (key) =>
    update((s) => {
      const shoppingChecked = { ...s.shoppingChecked };
      if (shoppingChecked[key]) delete shoppingChecked[key];
      else shoppingChecked[key] = true;
      return { ...s, shoppingChecked };
    });
  const setSource = (id, source) => update((s) => ({ ...s, plan: { ...s.plan, [id]: { ...(s.plan[id] || { plants: 0, method: 'auto', successions: false, fall: false }), source } } }));

  async function copy() {
    try {
      await navigator.clipboard.writeText(shoppingText(list));
      setCopied('Copied to the clipboard.');
    } catch {
      setCopied("Couldn't copy; use Print instead.");
    }
  }

  const totalPlants = list.items.reduce((a, i) => a + i.plants, 0);
  const stakes = stakeLabels(crops, state.plan, frost);

  function printStakes() {
    document.body.classList.add('print-stakes');
    const done = () => {
      document.body.classList.remove('print-stakes');
      window.removeEventListener('afterprint', done);
    };
    window.addEventListener('afterprint', done);
    window.print();
    setTimeout(done, 1000);
  }

  return (
    <div className="stack">
      <div className="page-head">
        <h1>Counts and shopping list</h1>
        <div className="actions no-print">
          <button type="button" className="btn" onClick={copy}><Icon name="copy" /> Copy as text</button>
          <button type="button" className="btn" onClick={() => window.print()}><Icon name="print" /> Print</button>
        </div>
      </div>
      {copied && <p className="small" role="status">{copied}</p>}
      {list.items.length === 0 ? (
        <div className="card empty-state">
          <p>Add crops to your plan or lay out a bed, and your seed and plant list builds itself.</p>
          <a className="btn primary" href="#/crops"><Icon name="packet" /> Pick crops</a>
        </div>
      ) : (
        <section className="card" aria-labelledby="seeds-h">
          <div className="row-between wrap">
            <h2 id="seeds-h">Seeds and plants</h2>
            <label className="field inline no-print">
              <span>Extra seed buffer (%)</span>
              <input type="number" min="0" max="200" value={buffer} onChange={(e) => setBuffer(e.target.value)} style={{ width: '5.5em' }} />
            </label>
          </div>
          <p className="muted small">
            {totalPlants} plants across {list.items.length} crops. Counts come from your bed layout; crops not placed in a bed use the number in your plan.
          </p>
          <ul className="shop-list">
            {list.items.map((i) => {
              const key = `${i.cropId}:${i.source}`;
              const crop = byId.get(i.cropId);
              return (
                <li key={i.cropId} className={checked[key] ? 'done' : ''}>
                  <label className="shop-main">
                    <input type="checkbox" checked={Boolean(checked[key])} onChange={() => toggle(key)} />
                    <CropIcon crop={crop} size={40} seal />
                    <span>
                      <strong>{i.name}</strong>{' '}
                      {i.source === 'transplant' ? (
                        <span>{i.transplants} transplant{i.transplants === 1 ? '' : 's'} to buy</span>
                      ) : (
                        <span>
                          {i.packets} × {i.packetLabel}
                          <span className="small muted"> · {i.seeds} {i.seedLabel} for {i.plants} plants</span>
                        </span>
                      )}
                      <span className="small muted"> {i.fromLayout ? '(from layout)' : '(from plan)'}</span>
                    </span>
                  </label>
                  {i.canBuyTransplants && (
                    <label className="field inline no-print">
                      <span className="visually-hidden">{i.name}: seeds or transplants</span>
                      <select value={i.source} onChange={(e) => setSource(i.cropId, e.target.value)}>
                        <option value="seed">Grow from seed</option>
                        <option value="transplant">Buy transplants</option>
                      </select>
                    </label>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}
      {stakes.length > 0 && (
        <section className="card no-print" aria-labelledby="stakes-h">
          <div className="row-between wrap">
            <h2 id="stakes-h">Plant stakes</h2>
            <button type="button" className="btn primary" onClick={printStakes}><Icon name="print" /> Print {stakes.length} stakes</button>
          </div>
          <p className="small muted">One label per crop with its planting and picking dates and spacing, plus a line to write the variety. Print on card stock, cut out and push into the bed.</p>
          <div className="stake-preview" aria-hidden="true">
            {stakes.slice(0, 3).map((k) => <Stake key={k.cropId} k={k} crop={byId.get(k.cropId)} />)}
          </div>
        </section>
      )}
      <section className="card">
        <h2>Soil for new beds</h2>
        {list.soil.length ? (
          <>
            <ul className="shop-list">
              {list.soil.map((s) => {
                const key = `soil:${s.bedId}`;
                return (
                  <li key={s.bedId} className={checked[key] ? 'done' : ''}>
                    <label className="shop-main">
                      <input type="checkbox" checked={Boolean(checked[key])} onChange={() => toggle(key)} />
                      <span><strong>{s.name}</strong>: {s.cuFt} cu ft ({s.cuYd} cu yd, {s.liters} L)</span>
                    </label>
                  </li>
                );
              })}
            </ul>
            <p>
              Total: <strong>{list.totalSoil.cuFt} cu ft</strong> = {list.totalSoil.cuYd} cu yd ≈ {Math.ceil(list.totalSoil.cuFt / 1.5)} bags of 1.5 cu ft.
            </p>
          </>
        ) : (
          <p className="muted">No new raised beds or containers. Mark a bed as "new" in its settings to add soil here.</p>
        )}
      </section>
      {stakes.length > 0 && (
        <div className="stake-sheet-host">
          <div className="stake-sheet">
            {stakes.map((k) => <Stake key={k.cropId} k={k} crop={byId.get(k.cropId)} />)}
          </div>
        </div>
      )}
    </div>
  );
}

function Stake({ k, crop }) {
  return (
    <div className="stake-card">
      <span className="stake-name"><CropIcon crop={crop} size={34} seal /> {k.name}</span>
      {k.start && <span className="stake-line">{k.start}</span>}
      <span className="stake-line">{k.inGround}</span>
      <span className="stake-line">{k.harvest}</span>
      <span className="stake-line">{k.spacing} · {k.family}</span>
      <span className="stake-blank" />
    </div>
  );
}

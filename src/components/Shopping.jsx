import { useState } from 'react';
import { shoppingList, shoppingText } from '../lib/shopping.js';
import { DEFAULT_BUFFER } from '../lib/quantity.js';
import CropIcon from './CropIcon.jsx';

export default function Shopping({ app }) {
  const { crops, state, update, byId } = app;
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

  return (
    <div className="stack">
      <div className="row-between wrap">
        <h1>Counts and shopping list</h1>
        <div className="actions no-print">
          <button type="button" className="btn" onClick={copy}>Copy as text</button>
          <button type="button" className="btn" onClick={() => window.print()}>Print</button>
        </div>
      </div>
      {copied && <p className="small" role="status">{copied}</p>}
      {list.items.length === 0 ? (
        <div className="card">
          <p>Add crops to your plan or lay out a bed and your list builds itself.</p>
          <a className="btn primary" href="#/crops">Pick crops</a>
        </div>
      ) : (
        <>
          <p className="muted">
            {totalPlants} plants across {list.items.length} crops. Counts come from your bed layout; crops not placed in a bed use the number in your plan.
          </p>
          <label className="field inline no-print">
            <span>Extra seed buffer (%)</span>
            <input type="number" min="0" max="200" value={buffer} onChange={(e) => setBuffer(e.target.value)} />
          </label>
          <ul className="shop-list">
            {list.items.map((i) => {
              const key = `${i.cropId}:${i.source}`;
              const crop = byId.get(i.cropId);
              return (
                <li key={i.cropId} className={checked[key] ? 'done' : ''}>
                  <label className="shop-main">
                    <input type="checkbox" checked={Boolean(checked[key])} onChange={() => toggle(key)} />
                    <CropIcon crop={crop} size={32} />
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
        </>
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
    </div>
  );
}

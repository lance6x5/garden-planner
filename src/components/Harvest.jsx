import { useState } from 'react';
import { harvestEstimates, actualByCrop, seasonTotals, weeklySeries, toCropUnit, logUnits } from '../lib/harvest.js';
import { formatShort, isISODate } from '../lib/dates.js';
import { uid } from '../lib/state.js';
import CropIcon from './CropIcon.jsx';
import Icon from './Icon.jsx';

export default function Harvest({ app }) {
  const { crops, byId, state, update, notify, frost, today, year: planYear } = app;
  const logYears = [...new Set(state.harvests.map((h) => Number(h.date.slice(0, 4))))];
  const years = [...new Set([planYear, ...logYears])].sort((a, b) => b - a);
  const [picked, setPicked] = useState(null);
  const year = picked && years.includes(picked) ? picked : logYears.includes(planYear) || !logYears.length ? planYear : Math.max(...logYears);
  const planned = crops.filter((c) => state.plan[c.id]);
  const estimates = frost ? harvestEstimates(crops, state.plan, state.beds, frost) : [];
  const yearStr = String(year);
  const actual = actualByCrop(state.harvests, year);
  const totals = seasonTotals(state.harvests, crops, year);
  const choices = planned.length ? planned : crops;
  const [cropId, setCropId] = useState(choices[0]?.id || '');
  const crop = byId.get(cropId);
  const [date, setDate] = useState(today);
  const [amount, setAmount] = useState('');
  const [unit, setUnit] = useState(crop ? logUnits(crop)[0] : 'lb');
  const [error, setError] = useState('');
  const logged = [...new Set(state.harvests.filter((h) => h.date.startsWith(yearStr)).map((h) => h.cropId))].filter((id) => byId.has(id));
  const [chartCrop, setChartCrop] = useState('');
  const chartId = logged.includes(chartCrop) ? chartCrop : logged[0] || '';

  function add(e) {
    e.preventDefault();
    setError('');
    const n = Number(amount);
    if (!crop || !(n > 0) || !isISODate(date)) {
      setError('Pick a crop, a date and an amount above zero.');
      return;
    }
    const entry = { id: uid('h'), cropId, date, amount: toCropUnit(n, unit, crop) };
    update((s) => ({ ...s, harvests: [...s.harvests, entry].sort((a, b) => b.date.localeCompare(a.date)) }));
    notify(`Logged ${entry.amount} ${crop.yield.unit} of ${crop.name.toLowerCase()}.`);
    setAmount('');
  }
  const remove = (h) => {
    notify(`Deleted the ${byId.get(h.cropId)?.name || ''} entry from ${formatShort(h.date)}.`, { undoable: true });
    update((s) => ({ ...s, harvests: s.harvests.filter((x) => x.id !== h.id) }));
  };

  return (
    <div className="stack">
      <div className="page-head">
        <h1>Harvest {year}</h1>
        {years.length > 1 && (
          <label className="field inline">
            <span>Season</span>
            <select value={year} onChange={(e) => setPicked(Number(e.target.value))}>
              {years.map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
          </label>
        )}
      </div>

      <form className="card log-form" onSubmit={add}>
        <h2>Log a harvest</h2>
        <div className="grid-4">
          <label className="field">
            <span>Crop</span>
            <select value={cropId} onChange={(e) => { setCropId(e.target.value); setUnit(logUnits(byId.get(e.target.value))[0]); }}>
              {choices.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          <label className="field">
            <span>Date</span>
            <input type="date" value={date} max={`${Number(today.slice(0, 4)) + 1}-12-31`} onChange={(e) => setDate(e.target.value)} />
          </label>
          <label className="field">
            <span>Amount</span>
            <input type="number" inputMode="decimal" min="0" step="any" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0" />
          </label>
          <label className="field">
            <span>Unit</span>
            <select value={unit} onChange={(e) => setUnit(e.target.value)}>
              {crop && logUnits(crop).map((u) => <option key={u} value={u}>{u}</option>)}
            </select>
          </label>
        </div>
        {error && <p className="banner warn" role="alert">{error}</p>}
        <div className="actions" style={{ marginTop: '14px' }}>
          <button type="submit" className="btn primary big"><Icon name="basket" /> Add to log</button>
        </div>
      </form>

      <section className="card">
        <h2>Season total</h2>
        {Object.keys(totals).length ? (
          <p className="big-number">{Object.entries(totals).map(([u, n]) => `${n} ${u}`).join(' · ')}</p>
        ) : (
          <p className="muted">Nothing logged for {year} yet.</p>
        )}
      </section>

      <section className="card">
        <h2>Estimated vs. actual</h2>
        {year !== planYear && <p className="small muted">Estimates are for your {planYear} plan; actual amounts are from {year}.</p>}
        {!frost ? (
          <p><a href="#/setup">Set your location</a> to see harvest windows.</p>
        ) : estimates.length === 0 ? (
          <p className="muted">Add crops to your plan to see estimates.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th scope="col">Crop</th><th scope="col">Harvest window</th><th scope="col">Plants</th><th scope="col">Expected</th><th scope="col">Actual</th></tr>
              </thead>
              <tbody>
                {estimates.map((r) => {
                  const a = actual[r.cropId] || 0;
                  const pct = r.expected ? Math.min(100, Math.round((a / r.expected) * 100)) : 0;
                  return (
                    <tr key={r.cropId}>
                      <th scope="row"><span className="row"><CropIcon crop={byId.get(r.cropId)} size={32} seal /> {r.name}</span></th>
                      <td>{r.windows.length ? r.windows.map((w) => `${formatShort(w.start)} – ${formatShort(w.end)}${w.start.slice(0, 4) !== yearStr ? ` (${w.start.slice(0, 4)})` : ''}`).join(', ') : 'Season too short'}</td>
                      <td>{r.plants || '—'}</td>
                      <td>{r.expected ? `${r.expected} ${r.unit}` : '—'}</td>
                      <td>
                        {a ? `${a} ${r.unit}` : '—'}
                        {r.expected > 0 && <meter className="meter" min="0" max="100" value={pct} aria-label={`${pct}% of expected`} />}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <p className="small muted">Estimates use typical yields per plant; local conditions vary.</p>
      </section>

      <section className="card">
        <div className="row-between wrap">
          <h2>Harvest over time</h2>
          {logged.length > 1 && (
            <label className="field inline">
              <span className="visually-hidden">Chart crop</span>
              <select value={chartId} onChange={(e) => setChartCrop(e.target.value)}>
                {logged.map((id) => <option key={id} value={id}>{byId.get(id).name}</option>)}
              </select>
            </label>
          )}
        </div>
        {chartId ? <Chart series={weeklySeries(state.harvests, crops, { cropId: chartId, year })} unit={byId.get(chartId).yield.unit} name={byId.get(chartId).name} /> : <p className="muted">Log a harvest to see the chart.</p>}
      </section>

      <section className="card">
        <h2>Log</h2>
        {state.harvests.length === 0 ? (
          <p className="muted">No entries yet. Weigh or count what you pick and log it above; the chart and season total follow.</p>
        ) : (
          <ul className="log-list">
            {state.harvests.slice(0, 200).map((h) => {
              const c = byId.get(h.cropId);
              return (
                <li key={h.id}>
                  <CropIcon crop={c} size={32} seal />
                  <span>{formatShort(h.date)} {h.date.slice(0, 4) !== yearStr ? h.date.slice(0, 4) : ''}</span>
                  <strong>{c?.name || h.cropId}</strong>
                  <span>{h.amount} {c?.yield.unit}</span>
                  <button type="button" className="btn small icon-only quiet" onClick={() => remove(h)} aria-label={`Delete ${c?.name} entry from ${formatShort(h.date)}`}><Icon name="trash" /></button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

/** Weekly bars plus a cumulative line, as an accessible SVG with a data table fallback. */
function Chart({ series, unit, name }) {
  if (!series.length) return null;
  const W = 640;
  const H = 220;
  const pad = { l: 44, r: 44, t: 12, b: 34 };
  const maxBar = Math.max(...series.map((s) => s.amount), 1);
  const maxCum = Math.max(series[series.length - 1].cumulative, 1);
  const bw = (W - pad.l - pad.r) / series.length;
  const y = (v, m) => pad.t + (H - pad.t - pad.b) * (1 - v / m);
  const line = series.map((s, i) => `${i ? 'L' : 'M'}${pad.l + bw * i + bw / 2},${y(s.cumulative, maxCum)}`).join(' ');
  const every = Math.ceil(series.length / 8);
  return (
    <figure className="chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${name}: weekly harvest in ${unit}, total ${maxCum} ${unit}`}>
        {[0.5, 1].map((f) => <line key={f} x1={pad.l} x2={W - pad.r} y1={y(maxBar * f, maxBar)} y2={y(maxBar * f, maxBar)} className="grid" />)}
        <line x1={pad.l} x2={W - pad.r} y1={H - pad.b} y2={H - pad.b} className="axis" />
        {[0, 0.5, 1].map((f) => (
          <g key={f}>
            <text x={pad.l - 6} y={y(maxBar * f, maxBar) + 4} textAnchor="end" className="tick">{Math.round(maxBar * f * 10) / 10}</text>
            <text x={W - pad.r + 6} y={y(maxCum * f, maxCum) + 4} className="tick cum">{Math.round(maxCum * f * 10) / 10}</text>
          </g>
        ))}
        {series.map((s, i) => (
          <g key={s.week}>
            <rect x={pad.l + bw * i + bw * 0.15} width={bw * 0.7} y={y(s.amount, maxBar)} height={H - pad.b - y(s.amount, maxBar)} className="bar-fill" rx="3" />
            {i % every === 0 && <text x={pad.l + bw * i + bw / 2} y={H - pad.b + 18} textAnchor="middle" className="tick">{formatShort(s.week)}</text>}
          </g>
        ))}
        <path d={line} className="cum-line" fill="none" />
      </svg>
      <figcaption className="small muted">Bars: {unit} per week (left axis). Line: running total (right axis).</figcaption>
      <details>
        <summary className="small">Data table</summary>
        <table>
          <thead><tr><th scope="col">Week of</th><th scope="col">{unit}</th><th scope="col">Running total</th></tr></thead>
          <tbody>{series.map((s) => <tr key={s.week}><td>{formatShort(s.week)}</td><td>{s.amount}</td><td>{s.cumulative}</td></tr>)}</tbody>
        </table>
      </details>
    </figure>
  );
}

import { useState } from 'react';
import { seasonStrip, monthIndex } from '../lib/season.js';
import CropIcon from './CropIcon.jsx';

const LABEL = { indoor: 'start indoors', ground: 'growing', harvest: 'harvest' };
const SHOW = 8;

/** Twelve-month sowing and harvest strip for the planned crops. */
export default function SeasonStrip({ app }) {
  const { crops, state, frost, today, byId } = app;
  const [all, setAll] = useState(false);
  const { months, rows, frostMonths } = seasonStrip(crops, state.plan, frost);
  const now = monthIndex(months, today);
  const shown = all ? rows : rows.slice(0, SHOW);
  const carries = rows.filter((r) => r.carries);
  const range = `${months[0].label} ${months[0].year} to ${months[11].label} ${months[11].year}`;

  return (
    <section className="card" aria-labelledby="strip-h">
      <div className="row-between wrap">
        <h2 id="strip-h">The year at a glance</h2>
        <a href="#/calendar/timeline">Week-by-week timeline</a>
      </div>
      <ul className="strip-legend" aria-label="Key">
        <li><span className="sw indoor" /> Start indoors</li>
        <li><span className="sw ground" /> Growing</li>
        <li><span className="sw harvest" /> Harvest</li>
        <li><span className="sw frostline" /> Frost month</li>
      </ul>
      <div className="strip-wrap">
        <div className="strip" role="table" aria-label={`Sowing and harvest months, ${range}`}>
          <div role="row" style={{ display: 'contents' }}>
            <span role="columnheader" className="m-head" style={{ textAlign: 'left' }}>Crop</span>
            {months.map((m, i) => (
              <span key={m.start} role="columnheader" aria-label={`${m.label} ${m.year}`} className={`m-head${i === now ? ' now' : ''}${frostMonths.includes(i) ? ' frost' : ''}`}>
                {m.label[0]}<span className="m-rest">{m.label.slice(1)}</span>
              </span>
            ))}
          </div>
          {shown.map((r) => (
            <div key={r.cropId} role="row" style={{ display: 'contents' }}>
              <span role="rowheader" className="s-name">
                <CropIcon crop={byId.get(r.cropId)} size={28} seal />
                <a href={`#/crop/${r.cropId}`}>{r.name}</a>
              </span>
              {r.cells.map((phases, i) => (
                <span key={i} role="cell" className={`s-cell${i === now ? ' now' : ''}`} aria-label={`${months[i].label}: ${phases.length ? phases.map((p) => LABEL[p]).join(', ') : 'nothing'}`}>
                  {phases.map((p) => <span key={p} className={`ph-${p}`} />)}
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
      {rows.length > SHOW && (
        <button type="button" className="btn small quiet" aria-expanded={all} onClick={() => setAll((v) => !v)}>
          {all ? 'Show fewer crops' : `Show all ${rows.length} crops`}
        </button>
      )}
      {carries.length > 0 && (
        <p className="small muted strip-note">
          Still growing after {months[11].label}: {carries.map((r) => r.name).join(', ')}. Their harvest comes the next season.
        </p>
      )}
    </section>
  );
}

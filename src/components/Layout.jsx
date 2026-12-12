import { useMemo, useRef, useState } from 'react';
import {
  newBed, gridSize, footprint, capacity, placeCrop, canPlace, analyzeBed, familiesInHistory, bedCapacity,
  SEASONS, SEASON_LABELS, BED_TYPES
} from '../lib/grid.js';
import { startNewYear } from '../lib/state.js';
import { bedToPng } from '../lib/layoutImage.js';
import { downloadFile } from '../lib/backup.js';
import { slugify } from '../lib/crops.js';
import CropIcon from './CropIcon.jsx';
import Icon from './Icon.jsx';

const WARN_ICON = { avoid: 'avoid', crowded: 'warn', shade: 'shade', sun: 'sun', rotation: 'rotate' };
const WarnIcon = ({ type }) => <Icon name={WARN_ICON[type] || 'warn'} />;

export default function Layout({ app }) {
  const { state, update, notify, byId, crops, year } = app;
  const [bedId, setBedId] = useState(state.beds[0]?.id || null);
  const [season, setSeason] = useState('spring');
  const [selectedCrop, setSelectedCrop] = useState(null);
  const [selectedPlanting, setSelectedPlanting] = useState(null);
  const [msg, setMsg] = useState('');
  const [showSettings, setShowSettings] = useState(false);
  const units = state.profile?.units || 'ft';
  const bed = state.beds.find((b) => b.id === bedId) || state.beds[0] || null;

  const updateBed = (id, fn) => update((s) => ({ ...s, beds: s.beds.map((b) => (b.id === id ? fn(b) : b)) }));
  const setList = (fn) => bed && updateBed(bed.id, (b) => ({ ...b, plantings: { ...b.plantings, [season]: fn(b.plantings[season] || []) } }));

  const lastYear = useMemo(() => (bed ? familiesInHistory(state.history, year - 1, bed.id, byId) : new Set()), [state.history, year, bed, byId]);
  const analysis = useMemo(() => (bed ? analyzeBed(bed, season, byId, lastYear) : new Map()), [bed, season, byId, lastYear]);

  function addBed(partial = {}) {
    const n = state.beds.length + 1;
    const b = newBed({ unit: units, name: `Bed ${n}`, ...partial });
    update((s) => ({ ...s, beds: [...s.beds, b] }));
    setBedId(b.id);
    setShowSettings(true);
  }

  function place(cropId, x, y) {
    const crop = byId.get(cropId);
    if (!crop || !bed) return;
    const list = bed.plantings[season] || [];
    const { cols, rows } = gridSize(bed);
    const f = footprint(crop, bed);
    let p = placeCrop(bed, list, crop, x, y) || placeCrop(bed, list, crop, Math.max(0, Math.min(x, cols - f.w)), Math.max(0, Math.min(y, rows - f.h)));
    if (!p) {
      setMsg(`No room for ${crop.name} there (needs ${f.w}×${f.h} squares).`);
      return;
    }
    setList((l) => [...l, p]);
    setSelectedPlanting(p.id);
    setMsg(`Placed ${p.count} ${crop.name} (${p.w}×${p.h} squares).`);
  }

  function move(id, x, y) {
    const list = bed.plantings[season] || [];
    const p = list.find((q) => q.id === id);
    if (!p) return;
    const { cols, rows } = gridSize(bed);
    const nx = Math.max(0, Math.min(x, cols - p.w));
    const ny = Math.max(0, Math.min(y, rows - p.h));
    if (!canPlace(bed, list, nx, ny, p.w, p.h, id)) {
      setMsg("Can't move there: it overlaps another crop.");
      return;
    }
    setList((l) => l.map((q) => (q.id === id ? { ...q, x: nx, y: ny } : q)));
  }

  async function exportPng() {
    try {
      const blob = await bedToPng(bed, season, byId, { analysis });
      downloadFile(`plotwise-${slugify(bed.name) || 'bed'}-${season}.png`, blob, 'image/png');
    } catch {
      setMsg("Couldn't create the image in this browser.");
    }
  }

  function newYear() {
    if (!window.confirm(`Start ${year + 1}? This year's layout is saved for crop-rotation warnings, and the beds are cleared. Your crop list, harvest log and journal stay.`)) return;
    update((s) => startNewYear(s, year));
    setMsg(`Saved the ${year} layout. Rotation warnings now compare against it.`);
  }

  if (!bed) {
    return (
      <div className="stack narrow">
        <h1>Garden layout</h1>
        <div className="card stack">
          <p>Start with a bed, then drag crops onto its grid. Each square is 1 ft by default (square-foot gardening), and Plotwise works out how many plants fit.</p>
          <div className="actions">
            <button type="button" className="btn primary big" onClick={() => addBed({ type: 'raised' })}><Icon name="plus" /> Raised bed, 4 × 8 ft</button>
            <button type="button" className="btn" onClick={() => addBed({ type: 'inground', width: units === 'm' ? 3 : 10, length: units === 'm' ? 3 : 10, isNew: false })}><Icon name="plus" /> In-ground plot</button>
            <button type="button" className="btn" onClick={() => addBed({ type: 'container', name: 'Container', width: units === 'm' ? 0.6 : 2, length: units === 'm' ? 0.6 : 2, depth: units === 'm' ? 30 : 12 })}><Icon name="plus" /> Container</button>
          </div>
        </div>
      </div>
    );
  }

  const list = bed.plantings[season] || [];
  const sel = list.find((p) => p.id === selectedPlanting) || null;
  const lastYearEntry = state.history.find((h) => h.year === year - 1)?.beds.find((b) => b.bedId === bed.id);

  return (
    <div className="stack layout-page">
      <div className="page-head no-print">
        <h1>Garden layout {year}</h1>
        <div className="actions">
          <button type="button" className="btn" onClick={exportPng}><Icon name="download" /> Export PNG</button>
          <button type="button" className="btn" onClick={() => window.print()}><Icon name="print" /> Print / PDF</button>
        </div>
      </div>

      <nav className="tabs no-print" aria-label="Beds">
        {state.beds.map((b) => (
          <button key={b.id} type="button" aria-pressed={b.id === bed.id} onClick={() => { setBedId(b.id); setSelectedPlanting(null); }}>
            {b.name}
          </button>
        ))}
        <button type="button" className="add" onClick={() => addBed()}><Icon name="plus" /> Add a bed</button>
      </nav>

      <div className="row-between wrap no-print">
        <div className="seg" role="group" aria-label="Season">
          {SEASONS.map((s) => (
            <button key={s} type="button" className={season === s ? 'on' : ''} aria-pressed={season === s} onClick={() => { setSeason(s); setSelectedPlanting(null); }}>
              {SEASON_LABELS[s]} <span className="count">{(bed.plantings[s] || []).length}</span>
            </button>
          ))}
        </div>
        <button type="button" className="btn" aria-expanded={showSettings} onClick={() => setShowSettings((v) => !v)}>
          {showSettings ? 'Hide bed settings' : 'Bed settings'}
        </button>
      </div>

      {showSettings && <BedSettings bed={bed} onChange={(fn) => updateBed(bed.id, fn)} onDelete={() => {
        if (!window.confirm(`Delete ${bed.name} and everything planted in it?`)) return;
        update((s) => ({ ...s, beds: s.beds.filter((b) => b.id !== bed.id) }));
        setBedId(null);
      }} onCopySeason={(from) => {
        updateBed(bed.id, (b) => ({ ...b, plantings: { ...b.plantings, [season]: (b.plantings[from] || []).map((p) => ({ ...p, id: `p-${Math.random().toString(36).slice(2, 9)}` })) } }));
      }} season={season} />}

      <Palette app={app} bed={bed} selected={selectedCrop} onSelect={(id) => { setSelectedCrop(id === selectedCrop ? null : id); setSelectedPlanting(null); }} onDrop={place} />

      <p className="small muted no-print place-hint" aria-live="polite">
        {selectedCrop && <CropIcon crop={byId.get(selectedCrop)} size={24} seal />}
        {msg || (selectedCrop ? `Now tap a square (or press Enter on it) to plant ${byId.get(selectedCrop)?.name}.` : 'Drag a crop onto the bed, or tap a crop and then a square. Tap a planted crop to adjust it.')}
      </p>

      <BedGrid
        app={app}
        bed={bed}
        list={list}
        analysis={analysis}
        selectedCrop={selectedCrop}
        selectedPlanting={selectedPlanting}
        onCell={(x, y) => {
          if (selectedCrop) place(selectedCrop, x, y);
          else if (sel) move(sel.id, x, y);
        }}
        onSelectPlanting={(id) => { setSelectedPlanting(id === selectedPlanting ? null : id); setSelectedCrop(null); }}
        onDropCrop={place}
        onMove={move}
      />

      {sel && (
        <PlantingPanel
          crop={byId.get(sel.cropId)}
          p={sel}
          bed={bed}
          info={analysis.get(sel.id)}
          onCount={(n) => setList((l) => l.map((q) => (q.id === sel.id ? { ...q, count: Math.max(1, n) } : q)))}
          onNudge={(dx, dy) => move(sel.id, sel.x + dx, sel.y + dy)}
          onResize={(w, h) => {
            if (w < 1 || h < 1) return;
            if (!canPlace(bed, list, sel.x, sel.y, w, h, sel.id)) {
              setMsg("Not enough free squares to grow it that way.");
              return;
            }
            const c = byId.get(sel.cropId);
            setList((l) => l.map((q) => (q.id === sel.id ? { ...q, w, h, count: capacity(c, bed, w, h) } : q)));
          }}
          onRemove={() => {
            notify(`Removed ${byId.get(sel.cropId)?.name || 'the crop'} from ${bed.name}.`, { undoable: true });
            setList((l) => l.filter((q) => q.id !== sel.id));
            setSelectedPlanting(null);
          }}
          onClose={() => setSelectedPlanting(null)}
        />
      )}

      <section className="card">
        <h2>Warnings and pairings</h2>
        <Summary list={list} analysis={analysis} byId={byId} />
        <ul className="key-list small muted" aria-label="Key">
          <li><span className="key-swatch bad" /> Companions that shouldn't touch</li>
          <li><span className="key-swatch good" /> Good neighbours</li>
          <li><Icon name="shade" /> Tall crop shades shorter ones within 2 squares on its north side</li>
          <li><Icon name="rotate" /> Same plant family as last year in this bed</li>
          <li><Icon name="warn" /> More plants than the space holds</li>
          <li><Icon name="sun" /> Needs more sun than this bed gets</li>
        </ul>
      </section>

      <section className="card no-print">
        <h2>Crop rotation</h2>
        {lastYearEntry ? (
          <p>Last year ({year - 1}) this bed grew: {[...new Set(SEASONS.flatMap((s) => (lastYearEntry.plantings[s] || []).map((p) => byId.get(p.cropId)?.name).filter(Boolean)))].join(', ') || 'nothing'}. Families: {[...lastYear].join(', ') || 'none'}.</p>
        ) : (
          <p className="muted">No layout saved for {year - 1} yet. At the end of the season, start a new year to keep this layout for rotation warnings.</p>
        )}
        <button type="button" className="btn" onClick={newYear}><Icon name="rotate" /> Finish {year} and start {year + 1}</button>
      </section>

      <PrintSummary beds={state.beds} byId={byId} year={year} />
      <div className="sticky-next no-print">
        <a className="btn primary" href="#/shopping"><span className="next-label">Next:</span> Shopping list <Icon name="arrow-right" /></a>
      </div>
    </div>
  );
}

function BedSettings({ bed, onChange, onDelete, onCopySeason, season }) {
  const set = (k) => (e) => {
    const v = e.target.type === 'checkbox' ? e.target.checked : e.target.type === 'number' ? Number(e.target.value) : e.target.value;
    onChange((b) => ({ ...b, [k]: v }));
  };
  const setUnit = (e) => {
    const unit = e.target.value;
    if (unit === bed.unit) return;
    const f = unit === 'm' ? 0.3048 : 1 / 0.3048;
    const r = (n) => Math.round(n * f * 100) / 100;
    onChange((b) => ({ ...b, unit, width: r(b.width), length: r(b.length), cell: unit === 'm' ? 0.3 : 1, depth: unit === 'm' ? Math.round(b.depth * 2.54) : Math.round(b.depth / 2.54) }));
  };
  const { cols, rows } = gridSize(bed);
  return (
    <fieldset className="card no-print">
      <legend>{bed.name} settings</legend>
      <div className="grid-3">
        <label className="field"><span>Name</span><input maxLength={40} value={bed.name} onChange={set('name')} /></label>
        <label className="field"><span>Type</span>
          <select value={bed.type} onChange={set('type')}>{Object.entries(BED_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        </label>
        <label className="field"><span>Units</span>
          <select value={bed.unit} onChange={setUnit}><option value="ft">Feet</option><option value="m">Meters</option></select>
        </label>
        <label className="field"><span>Width ({bed.unit})</span><input type="number" min="0.3" max="100" step="any" value={bed.width} onChange={set('width')} /></label>
        <label className="field"><span>Length ({bed.unit})</span><input type="number" min="0.3" max="100" step="any" value={bed.length} onChange={set('length')} /></label>
        <label className="field"><span>Grid square ({bed.unit})</span><input type="number" min={bed.unit === 'm' ? 0.1 : 0.5} max="5" step="any" value={bed.cell} onChange={set('cell')} /></label>
        <label className="field"><span>Sun on this bed</span>
          <select value={bed.sun} onChange={set('sun')}><option value="full">Full sun (6+ h)</option><option value="part">Part sun (4–6 h)</option><option value="shade">Shade (under 4 h)</option></select>
        </label>
        <label className="field"><span>South side is at the</span>
          <select value={bed.south} onChange={set('south')}><option value="bottom">Bottom</option><option value="top">Top</option><option value="left">Left</option><option value="right">Right</option></select>
        </label>
        <label className="field"><span>Soil depth ({bed.unit === 'm' ? 'cm' : 'in'})</span><input type="number" min="0" max="200" value={bed.depth} onChange={set('depth')} /></label>
      </div>
      <label className="check"><input type="checkbox" checked={bed.isNew} onChange={set('isNew')} /> New bed: add soil to the shopping list</label>
      <p className="small muted">Grid: {cols} × {rows} squares.</p>
      <div className="actions">
        {SEASONS.filter((s) => s !== season).map((s) => (
          <button key={s} type="button" className="btn small" onClick={() => onCopySeason(s)} disabled={!(bed.plantings[s] || []).length}>
            Copy {SEASON_LABELS[s]} into {SEASON_LABELS[season]}
          </button>
        ))}
        <button type="button" className="btn danger small" onClick={onDelete}>Delete bed</button>
      </div>
    </fieldset>
  );
}

/** Pointer-based drag that works for mouse, pen and touch. Calls onDrop(x, y) with the grid cell under the pointer. */
function useDrag(onDrop, onTap) {
  const st = useRef(null);
  const [ghost, setGhost] = useState(null);
  const handlers = (payload) => ({
    onPointerDown: (e) => {
      if (e.button !== undefined && e.button !== 0) return;
      st.current = { payload, x0: e.clientX, y0: e.clientY, dragging: false };
      try {
        e.currentTarget.setPointerCapture?.(e.pointerId);
      } catch {
        /* pointer already released (or synthetic event): dragging still works via bubbling */
      }
    },
    onPointerMove: (e) => {
      const s = st.current;
      if (!s) return;
      if (!s.dragging && Math.hypot(e.clientX - s.x0, e.clientY - s.y0) > 8) s.dragging = true;
      if (s.dragging) setGhost({ payload: s.payload, x: e.clientX, y: e.clientY });
    },
    onPointerUp: (e) => {
      const s = st.current;
      st.current = null;
      setGhost(null);
      if (!s) return;
      if (!s.dragging) {
        onTap?.(s.payload);
        return;
      }
      const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-cell]');
      if (el) onDrop(s.payload, Number(el.dataset.x), Number(el.dataset.y));
    },
    onPointerCancel: () => {
      st.current = null;
      setGhost(null);
    }
  });
  return { handlers, ghost };
}

function Palette({ app, bed, selected, onSelect, onDrop }) {
  const { crops, state, byId } = app;
  const [q, setQ] = useState('');
  const planned = crops.filter((c) => state.plan[c.id]);
  const shown = q ? crops.filter((c) => c.name.toLowerCase().includes(q.toLowerCase())).slice(0, 24) : planned.length ? planned : crops.slice(0, 16);
  const { handlers, ghost } = useDrag((id, x, y) => onDrop(id, x, y), (id) => onSelect(id));
  return (
    <section className="card palette no-print" aria-label="Crop palette">
      <div className="row-between wrap">
        <h2 className="h3">{q ? 'Search results' : planned.length ? 'Your seed packets' : 'Popular crops'}</h2>
        <label className="field inline">
          <span className="visually-hidden">Find any crop</span>
          <input type="search" placeholder="Find any crop" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
      </div>
      <ul className="palette-list">
        {shown.map((c) => {
          const f = footprint(c, bed);
          return (
            <li key={c.id}>
              <button
                type="button"
                className={`palette-item${selected === c.id ? ' on' : ''}`}
                aria-pressed={selected === c.id}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(c.id); } }}
                {...handlers(c.id)}
              >
                <CropIcon crop={c} size={40} seal />
                <span>
                  {c.name}
                  <span className="small muted"> {f.plants > 1 ? `${f.plants}/sq` : `${f.w}×${f.h} sq`} · fits {bedCapacity(c, bed)}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {ghost && (
        <div className="drag-ghost" style={{ left: ghost.x, top: ghost.y }} aria-hidden="true">
          <CropIcon crop={byId.get(ghost.payload)} size={52} seal />
        </div>
      )}
    </section>
  );
}

function BedGrid({ app, bed, list, analysis, selectedCrop, selectedPlanting, onCell, onSelectPlanting, onDropCrop, onMove }) {
  const { byId } = app;
  const { cols, rows } = gridSize(bed);
  const { handlers, ghost } = useDrag((id, x, y) => onMove(id, x, y), (id) => onSelectPlanting(id));
  const cellPx = `clamp(28px, calc((100vw - 64px) / ${cols}), 64px)`;
  const occupied = new Map();
  for (const p of list) for (let x = p.x; x < p.x + p.w; x++) for (let y = p.y; y < p.y + p.h; y++) occupied.set(`${x},${y}`, p);
  const sideIcon = { top: 'arrow-up', bottom: 'arrow-down', left: 'arrow-left', right: 'arrow-right' }[bed.south];

  return (
    <div className="bed-wrap">
      <p className={`south-label south-${bed.south}`} aria-hidden="true"><Icon name="sun" /> South <Icon name={sideIcon} /></p>
      <div className={`bed-frame type-${bed.type}`}>
      <span className="post-b" aria-hidden="true" />
      <div
        className={`bed-grid type-${bed.type}${selectedCrop || selectedPlanting ? ' placing' : ''}`}
        style={{ gridTemplateColumns: `repeat(${cols}, ${cellPx})`, gridTemplateRows: `repeat(${rows}, ${cellPx})` }}
        role="grid"
        aria-label={`${bed.name}: ${cols} by ${rows} squares, south side at the ${bed.south}`}
        onDragOver={(e) => e.preventDefault()}
      >
        {Array.from({ length: rows }, (_, y) =>
          Array.from({ length: cols }, (_, x) => {
            const p = occupied.get(`${x},${y}`);
            return (
              <button
                key={`${x},${y}`}
                type="button"
                className="cell"
                data-cell=""
                data-x={x}
                data-y={y}
                style={{ gridColumn: x + 1, gridRow: y + 1 }}
                aria-label={`Row ${y + 1}, column ${x + 1}: ${p ? byId.get(p.cropId)?.name : 'empty'}`}
                onClick={() => onCell(x, y)}
                tabIndex={p ? -1 : 0}
              />
            );
          })
        )}
        {list.map((p) => {
          const crop = byId.get(p.cropId);
          if (!crop) return null;
          const info = analysis.get(p.id) || { warnings: [], goods: [] };
          const bad = info.warnings.some((w) => w.type === 'avoid');
          const cls = ['planting', bad ? 'bad' : '', !bad && info.goods.length ? 'good' : '', selectedPlanting === p.id ? 'selected' : ''].join(' ');
          return (
            <button
              key={p.id}
              type="button"
              className={cls}
              data-cell=""
              data-x={p.x}
              data-y={p.y}
              style={{ gridColumn: `${p.x + 1} / span ${p.w}`, gridRow: `${p.y + 1} / span ${p.h}` }}
              aria-label={`${crop.name}, ${p.count} plants, ${p.w} by ${p.h} squares at row ${p.y + 1}, column ${p.x + 1}${info.warnings.length ? `. Warnings: ${info.warnings.map((w) => w.text).join(' ')}` : ''}${info.goods.length ? `. Good neighbours: ${info.goods.join(', ')}` : ''}`}
              aria-pressed={selectedPlanting === p.id}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelectPlanting(p.id); }
                const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
                if (d && selectedPlanting === p.id) { e.preventDefault(); onMove(p.id, p.x + d[0], p.y + d[1]); }
              }}
              {...handlers(p.id)}
            >
              <CropIcon crop={crop} size={Math.min(48, 24 + Math.min(p.w, p.h) * 9)} seal />
              <span className="pcount">×{p.count}</span>
              {info.warnings.length > 0 && <span className="pwarn" aria-hidden="true">{[...new Set(info.warnings.map((w) => w.type))].map((t) => <WarnIcon key={t} type={t} />)}</span>}
            </button>
          );
        })}
      </div>
      </div>
      {ghost && (
        <div className="drag-ghost" style={{ left: ghost.x, top: ghost.y }} aria-hidden="true">
          <CropIcon crop={byId.get(list.find((p) => p.id === ghost.payload)?.cropId)} size={52} seal />
        </div>
      )}
    </div>
  );
}

function PlantingPanel({ crop, p, bed, info, onCount, onNudge, onResize, onRemove, onClose }) {
  const cap = capacity(crop, bed, p.w, p.h);
  return (
    <section className="card planting-panel no-print" aria-label={`${crop.name} planting`}>
      <div className="row-between">
        <h2 className="h2 row"><CropIcon crop={crop} size={44} seal /> {crop.name}</h2>
        <button type="button" className="btn small" onClick={onClose}><Icon name="check" /> Done</button>
      </div>
      <div className="panel-controls">
        <div className="stepper" role="group" aria-label="Number of plants">
          <button type="button" className="btn icon-only" onClick={() => onCount(p.count - 1)} aria-label="One fewer plant" disabled={p.count <= 1}><Icon name="minus" /></button>
          <span aria-live="polite"><strong>{p.count}</strong> plants <span className="small muted">(room for {cap})</span></span>
          <button type="button" className="btn icon-only" onClick={() => onCount(p.count + 1)} aria-label="One more plant"><Icon name="plus" /></button>
        </div>
        <div className="stepper" role="group" aria-label="Size in squares">
          <span>Size {p.w}×{p.h}</span>
          <button type="button" className="btn small" onClick={() => onResize(p.w + 1, p.h)} aria-label="Wider">W+</button>
          <button type="button" className="btn small" onClick={() => onResize(p.w - 1, p.h)} aria-label="Narrower">W−</button>
          <button type="button" className="btn small" onClick={() => onResize(p.w, p.h + 1)} aria-label="Longer">H+</button>
          <button type="button" className="btn small" onClick={() => onResize(p.w, p.h - 1)} aria-label="Shorter">H−</button>
        </div>
        <div className="nudge" role="group" aria-label="Move">
          <button type="button" className="btn small icon-only up" onClick={() => onNudge(0, -1)} aria-label="Move up"><Icon name="arrow-up" /></button>
          <button type="button" className="btn small icon-only left" onClick={() => onNudge(-1, 0)} aria-label="Move left"><Icon name="arrow-left" /></button>
          <button type="button" className="btn small icon-only down" onClick={() => onNudge(0, 1)} aria-label="Move down"><Icon name="arrow-down" /></button>
          <button type="button" className="btn small icon-only right" onClick={() => onNudge(1, 0)} aria-label="Move right"><Icon name="arrow-right" /></button>
        </div>
        <button type="button" className="btn danger small" onClick={onRemove}><Icon name="trash" /> Remove</button>
      </div>
      {info?.warnings.length > 0 && (
        <ul className="warn-list">{info.warnings.map((w) => <li key={w.text}><WarnIcon type={w.type} /> <span>{w.text}</span></li>)}</ul>
      )}
      {info?.goods.length > 0 && <p className="ok ok-line"><Icon name="check" /> <span>Good neighbours: {info.goods.join(', ')}</span></p>}
      <p className="small muted">Spacing {crop.spacing.inRow}" · {crop.perSquare >= 1 ? `${Math.round(crop.perSquare)} per sq ft` : `1 per ${Math.round(1 / crop.perSquare)} sq ft`} · {crop.height} plant · <a href={`#/crop/${crop.id}`}>details</a></p>
    </section>
  );
}

function Summary({ list, analysis, byId }) {
  const items = list.flatMap((p) => (analysis.get(p.id)?.warnings || []).map((w) => ({ p, w })));
  const goods = list.filter((p) => analysis.get(p.id)?.goods.length);
  if (!list.length) return <p className="muted">Nothing planted in this season yet. Pick a seed packet above and tap a square.</p>;
  return (
    <>
      {items.length ? (
        <ul className="warn-list">{items.map(({ p, w }, i) => <li key={i}><WarnIcon type={w.type} /> <span><strong>{byId.get(p.cropId)?.name}</strong>: {w.text}</span></li>)}</ul>
      ) : (
        <p className="ok ok-line"><Icon name="check" /> <span>No problems found.</span></p>
      )}
      {goods.length > 0 && <p className="ok ok-line"><Icon name="check" /> <span>Good pairs: {goods.map((p) => `${byId.get(p.cropId)?.name} + ${analysis.get(p.id).goods.join(', ')}`).join('; ')}</span></p>}
    </>
  );
}

function PrintSummary({ beds, byId, year }) {
  return (
    <section className="print-only">
      <h2>Plotwise layout summary {year}</h2>
      {beds.map((b) => (
        <div key={b.id}>
          <h3>{b.name} ({b.width} × {b.length} {b.unit}, {BED_TYPES[b.type]})</h3>
          <table>
            <thead><tr><th>Season</th><th>Crops (plants)</th></tr></thead>
            <tbody>
              {SEASONS.map((s) => (
                <tr key={s}>
                  <td>{SEASON_LABELS[s]}</td>
                  <td>{(b.plantings[s] || []).map((p) => `${byId.get(p.cropId)?.name || p.cropId} (${p.count}) at row ${p.y + 1}, col ${p.x + 1}`).join('; ') || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </section>
  );
}

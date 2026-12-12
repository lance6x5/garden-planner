import { useState } from 'react';
import { loadZoneTable, lookupZone, normalizeZip } from '../lib/zones.js';
import { ZONES, estimateFrostDates } from '../lib/frost.js';
import { formatMonthDay, isMonthDay } from '../lib/dates.js';
import Icon from './Icon.jsx';

const toDateInput = (year, md) => (md ? `${year}-${md}` : '');
const fromDateInput = (v) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) && isMonthDay(v.slice(5)) ? v.slice(5) : null);

export default function Setup({ app }) {
  const { state, update, go, year } = app;
  const p = state.profile || {};
  const [country, setCountry] = useState(p.country || 'US');
  const [zip, setZip] = useState(p.zip || '');
  const [zone, setZone] = useState(p.zone || '');
  const [lastFrost, setLastFrost] = useState(p.lastFrost || null);
  const [firstFrost, setFirstFrost] = useState(p.firstFrost || null);
  const [units, setUnits] = useState(p.units || 'ft');
  const [household, setHousehold] = useState(state.household || 2);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const est = zone ? estimateFrostDates(zone) : null;
  const effLast = lastFrost || est?.lastFrost;
  const effFirst = firstFrost || est?.firstFrost;
  const refYear = year || new Date().getFullYear();

  async function findZone(e) {
    e?.preventDefault();
    setError('');
    setMsg('');
    if (normalizeZip(zip) === null) {
      setError('Enter a 5-digit US ZIP code.');
      return;
    }
    setBusy(true);
    try {
      const table = await loadZoneTable(import.meta.env.BASE_URL);
      const r = lookupZone(table, zip);
      if (!r) {
        setError("That ZIP code isn't in the bundled zone data. Pick your zone below or enter your frost dates.");
      } else {
        setZone(r.zone);
        setMsg(`ZIP ${zip.trim().slice(0, 5)} is in USDA zone ${r.zone}${r.approx ? ' (from a neighbouring ZIP code)' : ''}.`);
      }
    } catch {
      setError("The ZIP lookup isn't available right now. Pick your zone below or enter your frost dates.");
    } finally {
      setBusy(false);
    }
  }

  function save(e) {
    e.preventDefault();
    setError('');
    if (country === 'other' && (!lastFrost || !firstFrost)) {
      setError('Enter both your average last spring frost and first fall frost dates.');
      return;
    }
    if (country === 'US' && !zone && (!lastFrost || !firstFrost)) {
      setError('Look up your ZIP code, pick a zone, or enter both frost dates.');
      return;
    }
    update((s) => ({
      ...s,
      household: Math.max(1, Math.min(20, Math.round(Number(household) || 1))),
      profile: {
        country,
        zip: country === 'US' && normalizeZip(zip) !== null ? zip.trim().slice(0, 5) : '',
        zone: country === 'US' ? zone || null : null,
        lastFrost,
        firstFrost,
        units
      },
      year: null
    }));
    go(Object.keys(state.plan).length ? '' : 'crops');
  }

  return (
    <form className="stack narrow" onSubmit={save}>
      <div className="page-head">
        <h1>Your location</h1>
        <p className="sub">Frost dates drive every date in your plan. Your location is stored only on this device.</p>
      </div>

      <fieldset className="card">
        <legend>Where is your garden?</legend>
        <div className="seg" role="radiogroup" aria-label="Country">
          <label className={country === 'US' ? 'on' : ''}>
            <input type="radio" name="country" value="US" checked={country === 'US'} onChange={() => setCountry('US')} /> United States
          </label>
          <label className={country === 'other' ? 'on' : ''}>
            <input type="radio" name="country" value="other" checked={country === 'other'} onChange={() => setCountry('other')} /> Elsewhere
          </label>
        </div>

        {country === 'US' ? (
          <>
            <div className="field-row">
              <label className="field">
                <span>ZIP code</span>
                <input inputMode="numeric" autoComplete="postal-code" maxLength={10} value={zip} onChange={(e) => setZip(e.target.value)} placeholder="e.g. 02139" />
              </label>
              <button type="button" className="btn" onClick={findZone} disabled={busy}>
                <Icon name="location" /> {busy ? 'Looking up…' : 'Find my zone'}
              </button>
            </div>
            <p className="small muted">The ZIP-to-zone table is bundled with the app, so the lookup happens on your device with no API call.</p>
            {msg && <p className="ok" role="status">{msg}</p>}
            <label className="field">
              <span>USDA hardiness zone</span>
              <select value={zone} onChange={(e) => setZone(e.target.value)}>
                <option value="">Not sure</option>
                {ZONES.map((z) => (
                  <option key={z} value={z}>
                    Zone {z}
                  </option>
                ))}
              </select>
            </label>
          </>
        ) : (
          <p className="small">Outside the US, enter your average frost dates below. Southern hemisphere: your last spring frost is usually in September–October.</p>
        )}
      </fieldset>

      <fieldset className="card">
        <legend>Frost dates</legend>
        {est && (
          <p>
            Estimated for zone {zone}: last spring frost <strong>{formatMonthDay(est.lastFrost)}</strong>, first fall frost{' '}
            <strong>{formatMonthDay(est.firstFrost)}</strong>. <span className="badge">Estimate</span>
          </p>
        )}
        <p className="small muted">
          Zones measure winter cold, not frost timing, so local dates can differ by weeks. Tip: confirm your average frost dates with your local university extension office and enter them here.
        </p>
        <div className="grid-2">
          <label className="field">
            <span>Last spring frost {lastFrost ? '(your date)' : est ? '(estimate)' : ''}</span>
            <input type="date" value={toDateInput(refYear, effLast)} onChange={(e) => setLastFrost(fromDateInput(e.target.value))} required={country === 'other'} />
          </label>
          <label className="field">
            <span>First fall frost {firstFrost ? '(your date)' : est ? '(estimate)' : ''}</span>
            <input type="date" value={toDateInput(refYear, effFirst)} onChange={(e) => setFirstFrost(fromDateInput(e.target.value))} required={country === 'other'} />
          </label>
        </div>
        {(lastFrost || firstFrost) && est && (
          <button type="button" className="btn link" onClick={() => { setLastFrost(null); setFirstFrost(null); }}>
            Use the zone estimates instead
          </button>
        )}
      </fieldset>

      <fieldset className="card">
        <legend>Household and units</legend>
        <div className="grid-2">
          <label className="field">
            <span>People you're feeding</span>
            <input type="number" min="1" max="20" value={household} onChange={(e) => setHousehold(e.target.value)} />
          </label>
          <label className="field">
            <span>Bed measurements</span>
            <select value={units} onChange={(e) => setUnits(e.target.value)}>
              <option value="ft">Feet</option>
              <option value="m">Meters</option>
            </select>
          </label>
        </div>
      </fieldset>

      {error && <p className="banner warn" role="alert"><Icon name="warn" /> <span>{error}</span></p>}
      <div className="actions">
        <button type="submit" className="btn primary big">
          Save and continue <Icon name="arrow-right" />
        </button>
      </div>
    </form>
  );
}

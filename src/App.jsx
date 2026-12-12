import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { loadState, saveState } from './lib/db.js';
import { defaultState, sanitizeState } from './lib/state.js';
import { mergeCrops, cropMap } from './lib/crops.js';
import { frostDatesForYear, defaultPlanYear } from './lib/frost.js';
import { buildTasks } from './lib/schedule.js';
import { todayISO } from './lib/dates.js';
import Header from './components/Header.jsx';
import Footer from './components/Footer.jsx';
import Home from './components/Home.jsx';
import Setup from './components/Setup.jsx';
import Crops from './components/Crops.jsx';
import CropDetail from './components/CropDetail.jsx';
import Calendar from './components/Calendar.jsx';
import Layout from './components/Layout.jsx';
import Shopping from './components/Shopping.jsx';
import Harvest from './components/Harvest.jsx';
import Journal from './components/Journal.jsx';
import DataPage from './components/DataPage.jsx';
import Toast from './components/Toast.jsx';

function parseRoute() {
  const h = (typeof location !== 'undefined' ? location.hash : '').replace(/^#\/?/, '');
  const [name = '', ...rest] = h.split('/');
  return { name, arg: rest.map(decodeURIComponent).join('/') };
}

export function go(path) {
  location.hash = `#/${path}`;
}

export default function App() {
  const [state, setState] = useState(null);
  const [route, setRoute] = useState(parseRoute);
  const [saveError, setSaveError] = useState(false);
  const [toast, setToast] = useState(null);
  const saveTimer = useRef(null);
  const today = todayISO();

  useEffect(() => {
    let alive = true;
    loadState()
      .then((raw) => {
        let s;
        try {
          s = sanitizeState(raw);
        } catch {
          s = defaultState();
        }
        if (alive) setState(s);
      })
      .catch(() => alive && setState(defaultState()));
    const onHash = () => {
      setRoute(parseRoute());
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', onHash);
    return () => {
      alive = false;
      window.removeEventListener('hashchange', onHash);
    };
  }, []);

  // Debounced save of every change.
  useEffect(() => {
    if (!state) return undefined;
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      saveState(state).then((ok) => setSaveError(!ok));
    }, 300);
    return () => clearTimeout(saveTimer.current);
  }, [state]);

  const update = useCallback((fn) => setState((s) => (typeof fn === 'function' ? fn(s) : { ...s, ...fn })), []);

  // Short confirmation at the bottom of the screen. With `undoable`, call it just before the change:
  // it keeps the current garden so Undo can put it back.
  const stateRef = useRef(null);
  stateRef.current = state;
  const notify = useCallback((text, { undoable = false } = {}) => {
    setToast({ id: Date.now(), text, restore: undoable ? stateRef.current : null });
  }, []);
  const undo = useCallback(() => {
    if (toast?.restore) setState(toast.restore);
    setToast(toast?.restore ? { id: Date.now(), text: 'Undone.', restore: null } : null);
  }, [toast]);

  const crops = useMemo(() => (state ? mergeCrops(state.customCrops) : []), [state?.customCrops]);
  const byId = useMemo(() => cropMap(crops), [crops]);
  const year = state ? state.year || (state.profile ? defaultPlanYear(state.profile, today) : Number(today.slice(0, 4))) : null;
  const frost = useMemo(() => (state?.profile ? frostDatesForYear(state.profile, year) : null), [state?.profile, year]);
  const tasks = useMemo(() => (frost ? buildTasks(crops, state.plan, frost) : []), [crops, state?.plan, frost]);

  // "Plan your garden with this crop" links from the static crop pages: #/add/<cropId>
  useEffect(() => {
    if (!state || route.name !== 'add') return;
    const id = route.arg;
    if (byId.has(id)) {
      update((s) => ({ ...s, plan: s.plan[id] ? s.plan : { ...s.plan, [id]: { plants: 0, method: 'auto', source: 'seed', successions: false, fall: false } } }));
      go(state.profile ? `crop/${id}` : 'setup');
    } else go('');
  }, [route, state, byId, update]);

  if (!state) {
    return (
      <div className="loading" role="status">
        Loading your garden…
      </div>
    );
  }

  const app = { state, update, notify, crops, byId, frost, year, tasks, today, go };
  let view;
  switch (route.name) {
    case 'setup':
      view = <Setup app={app} />;
      break;
    case 'crops':
      view = <Crops app={app} tab={route.arg || 'browse'} />;
      break;
    case 'crop':
      view = <CropDetail app={app} id={route.arg} />;
      break;
    case 'calendar':
      view = <Calendar app={app} tab={route.arg || 'week'} />;
      break;
    case 'layout':
      view = <Layout app={app} />;
      break;
    case 'shopping':
      view = <Shopping app={app} />;
      break;
    case 'harvest':
      view = <Harvest app={app} />;
      break;
    case 'journal':
      view = <Journal app={app} />;
      break;
    case 'data':
      view = <DataPage app={app} />;
      break;
    default:
      view = <Home app={app} />;
  }

  return (
    <>
      <a className="skip-link" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus(); }}>
        Skip to content
      </a>
      <Header route={route.name} />
      <main id="main" tabIndex={-1}>
        {saveError && (
          <p className="banner warn" role="alert">
            Couldn't save to this browser's storage. Export a backup from the Data page to keep your plan.
          </p>
        )}
        {view}
      </main>
      <Footer />
      <Toast toast={toast} onUndo={undo} onClose={() => setToast(null)} />
    </>
  );
}

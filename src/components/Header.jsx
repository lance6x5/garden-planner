import { useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';

const NAV = [
  ['', 'Plan', 'sprout'],
  ['crops', 'Crops', 'packet'],
  ['calendar', 'Calendar', 'calendar'],
  ['layout', 'Layout', 'bed'],
  ['shopping', 'Shopping', 'list'],
  ['harvest', 'Harvest', 'basket'],
  ['journal', 'Journal', 'book'],
  ['data', 'Data', 'box']
];
// On phones the bar shows five sections; the rest sit behind "More".
const PRIMARY = ['', 'crops', 'calendar', 'layout', 'harvest'];

export default function Header({ route }) {
  const current = route === 'crop' ? 'crops' : route === 'setup' ? '' : route;
  const [moreOpen, setMoreOpen] = useState(false);
  const moreRef = useRef(null);
  const secondary = NAV.filter(([p]) => !PRIMARY.includes(p));
  const inMore = secondary.some(([p]) => p === current);

  useEffect(() => setMoreOpen(false), [route]);
  useEffect(() => {
    if (!moreOpen) return undefined;
    const onDoc = (e) => { if (!moreRef.current?.contains(e.target)) setMoreOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') { setMoreOpen(false); moreRef.current?.querySelector('button')?.focus(); } };
    document.addEventListener('pointerdown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [moreOpen]);

  return (
    <>
      <header className="app-header">
        <a className="brand" href="#/" aria-label="Plotwise home">
          <img src={`${import.meta.env.BASE_URL}logo.svg`} alt="Plotwise" width="150" height="32" />
        </a>
        <nav className="top-nav" aria-label="Main">
          <ul>
            {NAV.map(([path, label]) => (
              <li key={label}>
                <a href={`#/${path}`} aria-current={current === path ? 'page' : undefined}>
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </header>
      <nav className="tab-bar" aria-label="Main">
        <ul>
          {NAV.filter(([p]) => PRIMARY.includes(p)).map(([path, label, icon]) => (
            <li key={label}>
              <a href={`#/${path}`} aria-current={current === path ? 'page' : undefined}>
                <Icon name={icon} />
                {label}
              </a>
            </li>
          ))}
          <li ref={moreRef} style={{ position: 'relative' }}>
            <button type="button" className={inMore ? 'is-current' : ''} aria-expanded={moreOpen} aria-controls="more-sheet" onClick={() => setMoreOpen((o) => !o)}>
              <Icon name="more" />
              More
            </button>
            {moreOpen && (
              <ul className="more-sheet" id="more-sheet">
                {secondary.map(([path, label, icon]) => (
                  <li key={label}>
                    <a href={`#/${path}`} aria-current={current === path ? 'page' : undefined} onClick={() => setMoreOpen(false)}>
                      <Icon name={icon} />
                      {label}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </li>
        </ul>
      </nav>
    </>
  );
}

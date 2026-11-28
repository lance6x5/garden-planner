import { tasksForWeek } from '../lib/schedule.js';
import { formatShort, formatLong } from '../lib/dates.js';
import { effectiveFrost } from '../lib/frost.js';
import CropIcon from './CropIcon.jsx';
import TaskList from './TaskList.jsx';

export default function Home({ app }) {
  const { state, tasks, today, byId, frost, year } = app;
  const planned = Object.keys(state.plan).filter((id) => byId.has(id));
  const placed = state.beds.some((b) => Object.values(b.plantings).some((l) => l.length));
  const steps = [
    { n: 1, title: 'Your location', text: 'ZIP code or frost dates', href: '#/setup', done: Boolean(state.profile) },
    { n: 2, title: 'Pick crops', text: 'Browse or take the quiz', href: '#/crops', done: planned.length > 0 },
    { n: 3, title: 'Your calendar', text: 'Sow, plant and harvest dates', href: '#/calendar', done: planned.length > 0 && Boolean(state.profile) },
    { n: 4, title: 'Lay out beds', text: 'Drag crops onto a grid', href: '#/layout', done: placed }
  ];
  const next = steps.find((s) => !s.done);
  const week = tasksForWeek(tasks, today);
  const ef = effectiveFrost(state.profile);

  return (
    <div className="stack">
      <section className="hero card">
        <div>
          <h1>Plan it. Plant it. Pick it.</h1>
          <p className="lede">
            Plotwise turns your frost dates into a planting calendar, a bed layout, a seed shopping list and a harvest
            log. It works offline in the garden, and everything stays on your device.
          </p>
          {next && (
            <a className="btn primary big" href={next.href}>
              {state.profile ? `Next: ${next.title.toLowerCase()}` : 'Start planning (about 5 minutes)'}
            </a>
          )}
        </div>
      </section>

      <ol className="steps-row" aria-label="Getting started">
        {steps.map((s) => (
          <li key={s.n} className={s.done ? 'done' : next?.n === s.n ? 'current' : ''}>
            <a href={s.href}>
              <span className="step-n" aria-hidden="true">{s.done ? '✓' : s.n}</span>
              <span>
                <strong>{s.title}</strong>
                <span className="small muted">{s.done ? ' Done' : ` ${s.text}`}</span>
              </span>
              <span className="visually-hidden">{s.done ? '(done)' : '(to do)'}</span>
            </a>
          </li>
        ))}
      </ol>

      {state.profile && frost && (
        <section className="card">
          <h2>Your {year} season</h2>
          <p>
            {state.profile.zone ? <>USDA zone <strong>{state.profile.zone}</strong>. </> : null}
            Last spring frost <strong>{formatLong(frost.lastFrost)}</strong>, first fall frost{' '}
            <strong>{formatLong(frost.firstFrost)}</strong> ({frost.seasonDays} frost-free days).{' '}
            {(!state.profile.lastFrost || !state.profile.firstFrost) && <span className="muted">Dates are estimates. </span>}
            <a href="#/setup">Change</a>
          </p>
          {ef?.frostFree && <p className="small muted">Your zone rarely freezes: grow cool-season crops through fall and winter.</p>}
        </section>
      )}

      {state.profile && (
        <section className="card">
          <div className="row-between">
            <h2>This week</h2>
            <a href="#/calendar/week">Full list</a>
          </div>
          {planned.length === 0 ? (
            <p className="muted">Pick some crops to see your tasks.</p>
          ) : week.length ? (
            <TaskList app={app} tasks={week.slice(0, 8)} />
          ) : (
            <p className="muted">Nothing to do this week. {nextTaskText(tasks, today)}</p>
          )}
        </section>
      )}

      {planned.length > 0 && (
        <section className="card">
          <div className="row-between">
            <h2>Your crops</h2>
            <a href="#/crops">Add more</a>
          </div>
          <ul className="chip-list">
            {planned.map((id) => (
              <li key={id}>
                <a className="chip" href={`#/crop/${id}`}>
                  <CropIcon crop={byId.get(id)} size={24} />
                  {byId.get(id).name}
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}

      {!state.profile && (
        <section className="card">
          <h2>What you get</h2>
          <ul className="features">
            <li><strong>Frost dates</strong> from your US ZIP code (or enter your own anywhere in the world){ef ? ` – ${formatMonthDay(ef.lastFrost)}` : ''}.</li>
            <li><strong>60 crops</strong> with spacing, timing, yields and companions, and you can add your own.</li>
            <li><strong>Calendar</strong> with indoor starts, hardening off, transplanting, succession and fall sowings, exportable to Outlook or Google Calendar.</li>
            <li><strong>Bed layout</strong> on a square-foot grid with companion, crowding, shade, sun and rotation warnings.</li>
            <li><strong>Shopping list</strong>, <strong>harvest log</strong> with charts, and a <strong>garden journal</strong> with photos.</li>
          </ul>
        </section>
      )}
    </div>
  );
}

function nextTaskText(tasks, today) {
  const n = tasks.find((t) => t.date > today);
  return n ? `Next up: ${n.title} on ${formatShort(n.date)}.` : '';
}

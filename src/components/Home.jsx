import { tasksForWeek } from '../lib/schedule.js';
import { formatShort, formatLong } from '../lib/dates.js';
import { effectiveFrost } from '../lib/frost.js';
import { nextMilestone } from '../lib/season.js';
import CropIcon from './CropIcon.jsx';
import TaskList from './TaskList.jsx';
import SeasonStrip from './SeasonStrip.jsx';
import Icon from './Icon.jsx';

// The botanical plate on the welcome screen: a few crops from the bundled list.
const PLATE = ['tomato', 'carrot', 'lettuce', 'pea', 'sunflower', 'basil'];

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
  const milestone = nextMilestone(tasks, today, state.tasksDone);
  const ready = Boolean(state.profile && frost);

  return (
    <div className="stack">
      {ready ? (
        <section className="card home-hero" aria-labelledby="home-h">
          <div>
            <h1 id="home-h">Your {year} garden</h1>
            <dl className="season-facts">
              {state.profile.zone && <div><dt>Zone</dt><dd>{state.profile.zone}</dd></div>}
              <div><dt>Last frost</dt><dd>{formatShort(frost.lastFrost)}</dd></div>
              <div><dt>First frost</dt><dd>{formatShort(frost.firstFrost)}</dd></div>
              <div><dt>Frost-free</dt><dd>{frost.seasonDays} days</dd></div>
            </dl>
            <p className="small muted">
              {(!state.profile.lastFrost || !state.profile.firstFrost) && 'Frost dates are estimates for your zone. '}
              {ef?.frostFree && 'Your zone rarely freezes: grow cool-season crops through fall and winter. '}
              <a href="#/setup">Change location or dates</a>
            </p>
          </div>
          <div className="stack">
            {milestone ? (
              <div className="next-up">
                <CropIcon crop={byId.get(milestone.task.cropId)} size={48} seal />
                <div>
                  <span className="small muted">Next up</span>
                  <strong>{milestone.task.title}</strong>
                </div>
                <span className="when">
                  {formatShort(milestone.task.date)}
                  <small>{milestone.distance}</small>
                </span>
              </div>
            ) : (
              <p className="next-up muted">{planned.length ? 'Every task this season is done.' : 'Pick some crops and your first task appears here.'}</p>
            )}
            {next ? (
              <a className="btn primary big" href={next.href}>
                Next: {next.title.toLowerCase()}
                <Icon name="arrow-right" />
              </a>
            ) : (
              <div className="actions">
                <a className="btn" href="#/calendar/week"><Icon name="calendar" /> This week</a>
                <a className="btn" href="#/harvest"><Icon name="basket" /> Log a harvest</a>
              </div>
            )}
          </div>
        </section>
      ) : (
        <section className="card home-hero" aria-labelledby="home-h">
          <div>
            <h1 id="home-h">Plan it. Plant it. Pick it.</h1>
            <p className="lede">
              Plotwise turns your frost dates into a planting calendar, a bed layout, a seed shopping list and a harvest
              log. It works offline in the garden, and everything stays on your device.
            </p>
            <a className="btn primary big" href={next?.href || '#/setup'}>
              {state.profile ? `Next: ${next.title.toLowerCase()}` : 'Start planning'}
              <Icon name="arrow-right" />
            </a>
            <p className="small muted" style={{ marginTop: '10px' }}>About 5 minutes: location, crops, then your calendar fills itself in.</p>
          </div>
          <figure className="plate" aria-hidden="true" style={{ margin: 0 }}>
            {PLATE.filter((id) => byId.has(id)).map((id) => <CropIcon key={id} crop={byId.get(id)} size={76} seal />)}
            <figcaption>Sixty vegetables, herbs and flowers</figcaption>
          </figure>
        </section>
      )}

      {next && (
        <ol className="steps-row" aria-label="Getting started">
          {steps.map((s) => (
            <li key={s.n} className={s.done ? 'done' : next?.n === s.n ? 'current' : ''}>
              <a href={s.href}>
                <span className="step-n" aria-hidden="true">{s.done ? <Icon name="check" /> : s.n}</span>
                <span>
                  <strong>{s.title}</strong>
                  <span className="small muted">{s.done ? 'Done' : s.text}</span>
                </span>
                <span className="visually-hidden">{s.done ? '(done)' : '(to do)'}</span>
              </a>
            </li>
          ))}
        </ol>
      )}

      {ready && planned.length > 0 && <SeasonStrip app={app} />}

      {state.profile && (
        <div className="home-cols stack">
          <section className="card">
            <div className="row-between">
              <h2>This week</h2>
              <a href="#/calendar/week">Full list</a>
            </div>
            {planned.length === 0 ? (
              <div className="empty-state">
                <p className="muted">Pick some crops to see what to sow and plant each week.</p>
                <a className="btn primary" href="#/crops">Pick crops</a>
              </div>
            ) : week.length ? (
              <TaskList app={app} tasks={week.slice(0, 8)} />
            ) : (
              <p className="muted">
                Nothing to do this week.{milestone ? ` The season starts ${milestone.distance}, on ${formatLong(milestone.task.date)}.` : ''}
              </p>
            )}
          </section>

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
                      <CropIcon crop={byId.get(id)} size={32} seal />
                      {byId.get(id).name}
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}

      {!state.profile && (
        <section className="card">
          <h2>What you get</h2>
          <ul className="features">
            <li><strong>Frost dates</strong> from your US ZIP code, or enter your own anywhere in the world.</li>
            <li><strong>60 crops</strong> with spacing, timing, yields and companions, and you can add your own.</li>
            <li><strong>Calendar</strong> with indoor starts, hardening off, transplanting, succession and fall sowings, exportable to Outlook or Google Calendar.</li>
            <li><strong>Bed layout</strong> on a square-foot grid with companion, crowding, shade, sun and rotation warnings.</li>
            <li><strong>Shopping list</strong>, printable <strong>plant stakes</strong>, a <strong>harvest log</strong> with charts, and a <strong>garden journal</strong> with photos.</li>
          </ul>
        </section>
      )}
    </div>
  );
}

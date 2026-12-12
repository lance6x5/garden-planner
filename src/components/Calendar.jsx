import { useState } from 'react';
import { tasksForWeek, tasksForMonth, planCrop, timelineSpan } from '../lib/schedule.js';
import { addDays, diffDays, daysInMonth, monthName, formatShort, weekRange } from '../lib/dates.js';
import { buildICS } from '../lib/ics.js';
import { downloadFile } from '../lib/backup.js';
import TaskList, { TASK_LABELS } from './TaskList.jsx';
import CropIcon from './CropIcon.jsx';
import Icon from './Icon.jsx';

const TABS = [
  ['week', 'This week'],
  ['month', 'Month'],
  ['timeline', 'Timeline']
];

export default function Calendar({ app, tab }) {
  const { state, frost, tasks, crops, year } = app;
  if (!state.profile || !frost) {
    return (
      <div className="card stack narrow">
        <h1>Planting calendar</h1>
        <p>Every date in your calendar counts from your frost dates. Set your location (or type your frost dates) and it fills in.</p>
        <a className="btn primary" href="#/setup"><Icon name="location" /> Set my location</a>
      </div>
    );
  }
  const planned = crops.filter((c) => state.plan[c.id]);
  if (!planned.length) {
    return (
      <div className="card stack narrow">
        <h1>Planting calendar</h1>
        <p>Pick a few crops and your calendar fills itself in: when to start seeds, plant out and pick.</p>
        <a className="btn primary" href="#/crops"><Icon name="packet" /> Pick crops</a>
      </div>
    );
  }

  function exportIcs() {
    const ics = buildICS(tasks, { description: (t) => `${TASK_LABELS[t.type]} – planned with Plotwise. Dates are estimates from your frost dates.` });
    downloadFile(`plotwise-garden-${year}.ics`, ics, 'text/calendar;charset=utf-8');
  }

  return (
    <div className="stack">
      <div className="page-head">
        <h1>Planting calendar {year}</h1>
        <div className="actions">
          <button type="button" className="btn" onClick={exportIcs}><Icon name="download" /> Add to my calendar (.ics)</button>
        </div>
        <p className="sub small">
          {tasks.length} tasks for {planned.length} crops, counted from your frost dates ({formatShort(frost.lastFrost)} and {formatShort(frost.firstFrost)}). The .ics file works with Outlook, Google Calendar and Apple Calendar and reminds you the day before each task.
        </p>
      </div>
      <nav className="tabs" aria-label="Calendar views">
        {TABS.map(([id, label]) => (
          <a key={id} href={`#/calendar/${id}`} aria-current={tab === id ? 'page' : undefined}>{label}</a>
        ))}
      </nav>
      {tab === 'month' ? <MonthView app={app} /> : tab === 'timeline' ? <Timeline app={app} crops={planned} /> : <WeekView app={app} />}
      <div className="sticky-next">
        <a className="btn primary" href="#/layout"><span className="next-label">Next:</span> Lay out your beds <Icon name="arrow-right" /></a>
      </div>
    </div>
  );
}

function WeekView({ app }) {
  const { tasks, today, state } = app;
  const [ws, we] = weekRange(today);
  const week = tasksForWeek(tasks, today);
  const overdue = tasks.filter((t) => (t.end || t.date) < ws && t.date >= addDays(ws, -21) && !state.tasksDone[t.id]);
  const soon = tasks.filter((t) => t.date > we && t.date <= addDays(we, 14));
  const next = !week.length && !soon.length ? tasks.find((t) => t.date > we) : null;
  return (
    <div className="stack">
      <section className="card">
        <h2>This week <span className="small muted">({formatShort(ws)} – {formatShort(we)})</span></h2>
        {week.length ? <TaskList app={app} tasks={week} /> : <p className="muted">Nothing scheduled this week.{next ? ` Next task: ${next.title} on ${formatShort(next.date)}.` : ''}</p>}
      </section>
      {overdue.length > 0 && (
        <section className="card">
          <h2>Recently missed</h2>
          <TaskList app={app} tasks={overdue} />
        </section>
      )}
      <section className="card">
        <h2>Coming up (next 2 weeks)</h2>
        {soon.length ? <TaskList app={app} tasks={soon} /> : <p className="muted">{next ? `Next task: ${next.title} on ${formatShort(next.date)}.` : 'Nothing coming up.'}</p>}
      </section>
    </div>
  );
}

function MonthView({ app }) {
  const { tasks, today, byId, frost } = app;
  const first = tasks[0]?.date || frost.lastFrost;
  const startMonth = today >= first && today <= (tasks[tasks.length - 1]?.date || today) ? today : first;
  const [ym, setYm] = useState({ y: Number(startMonth.slice(0, 4)), m: Number(startMonth.slice(5, 7)) - 1 });
  const shift = (d) => setYm(({ y, m }) => ({ y: m + d < 0 ? y - 1 : m + d > 11 ? y + 1 : y, m: (m + d + 12) % 12 }));
  const monthTasks = tasksForMonth(tasks, ym.y, ym.m);
  const firstDay = `${ym.y}-${String(ym.m + 1).padStart(2, '0')}-01`;
  const lead = (new Date(`${firstDay}T00:00:00Z`).getUTCDay() + 6) % 7;
  const n = daysInMonth(ym.y, ym.m);
  const cells = [...Array(lead).fill(null), ...Array.from({ length: n }, (_, i) => addDays(firstDay, i))];
  const starts = monthTasks.filter((t) => t.date >= firstDay);

  return (
    <section className="card">
      <div className="row-between month-nav">
        <button type="button" className="btn icon-only" onClick={() => shift(-1)} aria-label="Previous month"><Icon name="chevron-left" /></button>
        <h2 aria-live="polite">{monthName(ym.m)} {ym.y}</h2>
        <button type="button" className="btn icon-only" onClick={() => shift(1)} aria-label="Next month"><Icon name="chevron-right" /></button>
      </div>
      <div className="month" aria-hidden="true">
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <div key={d} className="dow">{d}</div>)}
        {cells.map((d, i) =>
          d ? (
            <div key={d} className={`day${d === today ? ' today' : ''}${d === frost.lastFrost || d === frost.firstFrost ? ' frost' : ''}`}>
              <span className="dnum">{Number(d.slice(8))}</span>
              {(d === frost.lastFrost || d === frost.firstFrost) && <span className="frost-tag"><Icon name="frost" /> frost</span>}
              {monthTasks.filter((t) => t.date === d).map((t) => (
                <span key={t.id} className={`dot type-${t.type}`} title={t.title}>
                  <CropIcon crop={byId.get(t.cropId)} size={16} />
                  <span className="dot-text">{TASK_LABELS[t.type]}</span>
                </span>
              ))}
            </div>
          ) : (
            <div key={`e${i}`} className="day empty" />
          )
        )}
      </div>
      <h3 className="visually-hidden">Tasks starting in {monthName(ym.m)}</h3>
      {starts.length ? <TaskList app={app} tasks={starts} /> : <p className="muted">No tasks start this month.</p>}
    </section>
  );
}

function Timeline({ app, crops }) {
  const { state, frost, today } = app;
  const rows = crops.map((c) => ({ crop: c, plantings: planCrop(c, frost, state.plan[c.id]) }));
  const span = timelineSpan(rows, frost);
  const pct = (d) => `${(Math.max(0, Math.min(span.days, diffDays(span.start, d))) / span.days) * 100}%`;
  const width = (a, b) => `${(Math.max(1, diffDays(a, b) + 1) / span.days) * 100}%`;
  const months = [];
  for (let d = `${span.start.slice(0, 7)}-01`; d <= span.end; d = addDays(`${d.slice(0, 7)}-01`, 32).slice(0, 7) + '-01') {
    if (d >= span.start) months.push(d);
  }
  return (
    <section className="card">
      <ul className="legend" aria-label="Legend">
        <li><span className="sw indoor" /> Indoors</li>
        <li><span className="sw ground" /> Growing</li>
        <li><span className="sw harvest" /> Harvest</li>
        <li><span className="sw frostline" /> Frost dates</li>
        <li><span className="sw today" /> Today</li>
      </ul>
      <div className="gantt-wrap">
        <div className="gantt">
          <div className="g-head">
            <div className="g-label" />
            <div className="g-track">
              {months.map((m) => (
                <span key={m} className="g-month" style={{ left: pct(m) }}>{monthName(Number(m.slice(5, 7)) - 1, false)}</span>
              ))}
            </div>
          </div>
          {rows.map(({ crop, plantings }) => (
            <div key={crop.id} className="g-row">
              <div className="g-label"><CropIcon crop={crop} size={28} seal /> <a href={`#/crop/${crop.id}`}>{crop.name}</a></div>
              <div className="g-track" role="img" aria-label={plantings.map((p) => `${crop.name}${p.kind !== 'main' ? ` ${p.kind}` : ''}: ${p.indoor ? `indoors from ${formatShort(p.indoor[0])}, ` : ''}in ground ${formatShort(p.inGround)}, harvest ${p.tooLate ? 'too late' : `${formatShort(p.harvest[0])} to ${formatShort(p.harvest[1])}`}`).join('; ')}>
                <span className="g-frost" style={{ left: pct(frost.lastFrost) }} />
                <span className="g-frost" style={{ left: pct(frost.firstFrost) }} />
                {today >= span.start && today <= span.end && <span className="g-today" style={{ left: pct(today) }} />}
                {plantings.map((p, i) => (
                  <span key={i} className="g-set" style={{ top: `${(i % 3) * 7 + 2}px` }}>
                    {p.indoor && <span className="bar indoor" style={{ left: pct(p.indoor[0]), width: width(p.indoor[0], p.indoor[1]) }} />}
                    {!p.tooLate && p.harvest[0] > p.inGround && <span className="bar ground" style={{ left: pct(p.inGround), width: width(p.inGround, addDays(p.harvest[0], -1)) }} />}
                    {!p.tooLate && <span className="bar harvest" style={{ left: pct(p.harvest[0]), width: width(p.harvest[0], p.harvest[1]) }} />}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

import { formatShort } from '../lib/dates.js';
import CropIcon from './CropIcon.jsx';

export const TASK_LABELS = {
  indoor: 'Start indoors',
  harden: 'Harden off',
  buy: 'Buy plants',
  transplant: 'Transplant',
  sow: 'Sow',
  plant: 'Plant',
  harvest: 'Harvest'
};

/** Checkable task list; done flags are saved per task id. */
export default function TaskList({ app, tasks }) {
  const { state, update, byId } = app;
  const toggle = (id) =>
    update((s) => {
      const tasksDone = { ...s.tasksDone };
      if (tasksDone[id]) delete tasksDone[id];
      else tasksDone[id] = true;
      return { ...s, tasksDone };
    });
  return (
    <ul className="task-list">
      {tasks.map((t) => {
        const done = Boolean(state.tasksDone[t.id]);
        const crop = byId.get(t.cropId);
        return (
          <li key={t.id} className={`task type-${t.type}${done ? ' done' : ''}`}>
            <label>
              <input type="checkbox" checked={done} onChange={() => toggle(t.id)} />
              <CropIcon crop={crop} size={36} seal />
              <span className="task-text">
                <span className="task-title">{t.title}</span>
                <span className="small muted">
                  <span className="task-type">{TASK_LABELS[t.type]}</span> · {formatShort(t.date)}
                  {t.end && t.end !== t.date ? ` – ${formatShort(t.end)}` : ''}
                </span>
              </span>
            </label>
          </li>
        );
      })}
    </ul>
  );
}

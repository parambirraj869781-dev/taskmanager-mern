// Displays a single task card with done checkbox, priority badge, due date, and actions

/**
 * Checks if a task's due date is strictly before today (ignoring time of day).
 */
function isOverdue(dueDate, done) {
  if (!dueDate || done) return false;

  const due = new Date(dueDate);
  const dueDay = new Date(due.getUTCFullYear(), due.getUTCMonth(), due.getUTCDate());
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  return dueDay < today;
}

/**
 * Formats an ISO date string as a readable short date (e.g. "Dec 15, 2026").
 */
function formatDueDate(dueDate) {
  if (!dueDate) return null;
  const date = new Date(dueDate);
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export default function TaskCard({ task, onToggleDone, onEdit, onDelete, isUpdating }) {
  const overdue = isOverdue(task.dueDate, task.done);
  const formattedDate = formatDueDate(task.dueDate);

  return (
    <article className={`task-card ${task.done ? 'task-card-done' : ''}`}>
      <div className="task-card-main">
        <label className="checkbox-wrap" aria-label={`Mark "${task.title}" as done`}>
          <input
            type="checkbox"
            checked={task.done}
            disabled={isUpdating}
            onChange={() => onToggleDone(task)}
          />
          <span className="checkbox-custom" />
        </label>

        <div className="task-content">
          <div className="task-header-row">
            <h3 className={`task-title ${task.done ? 'is-done' : ''}`}>{task.title}</h3>
            <span className={`badge badge-${task.priority}`}>{task.priority}</span>
          </div>

          {task.description && <p className="task-description">{task.description}</p>}

          <div className="task-meta">
            {formattedDate && (
              <span className={`due-date ${overdue ? 'due-date-overdue' : ''}`}>
                📅 {overdue ? `Overdue · ${formattedDate}` : `Due ${formattedDate}`}
              </span>
            )}
            <span className="task-status-text">{task.done ? 'Completed' : 'Active'}</span>
          </div>
        </div>
      </div>

      <div className="task-actions">
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => onEdit(task)}
          disabled={isUpdating}
        >
          Edit
        </button>
        <button
          type="button"
          className="btn btn-danger-ghost btn-sm"
          onClick={() => onDelete(task)}
          disabled={isUpdating}
        >
          Delete
        </button>
      </div>
    </article>
  );
}

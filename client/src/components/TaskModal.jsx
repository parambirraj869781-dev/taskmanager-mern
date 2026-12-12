// Modal form used for both creating a new task and editing an existing task
import { useEffect, useState } from 'react';

/**
 * Converts an ISO date string into YYYY-MM-DD so <input type="date"> can display it.
 */
function toDateInputValue(isoDate) {
  if (!isoDate) return '';
  return new Date(isoDate).toISOString().slice(0, 10);
}

export default function TaskModal({ isOpen, taskToEdit, onClose, onSave, isSaving }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('medium');
  const [dueDate, setDueDate] = useState('');
  const [done, setDone] = useState(false);
  const [errors, setErrors] = useState({});

  const isEditMode = Boolean(taskToEdit);

  // Fill fields when editing, or reset them when adding a new task
  useEffect(() => {
    if (!isOpen) return;

    if (taskToEdit) {
      setTitle(taskToEdit.title || '');
      setDescription(taskToEdit.description || '');
      setPriority(taskToEdit.priority || 'medium');
      setDueDate(toDateInputValue(taskToEdit.dueDate));
      setDone(Boolean(taskToEdit.done));
    } else {
      setTitle('');
      setDescription('');
      setPriority('medium');
      setDueDate('');
      setDone(false);
    }
    setErrors({});
  }, [isOpen, taskToEdit]);

  // Allow closing the modal with the Escape key
  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !isSaving) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSaving, onClose]);

  if (!isOpen) return null;

  // Client-side form validation before calling the backend API
  const validateForm = () => {
    const nextErrors = {};
    if (!title.trim()) {
      nextErrors.title = 'Task title is required.';
    } else if (title.trim().length > 120) {
      nextErrors.title = 'Title cannot exceed 120 characters.';
    }
    if (description.length > 1000) {
      nextErrors.description = 'Description cannot exceed 1000 characters.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    onSave({
      title: title.trim(),
      description: description.trim(),
      priority,
      dueDate: dueDate || null,
      done,
    });
  };

  return (
    <div className="modal-backdrop" onClick={() => !isSaving && onClose()}>
      <div
        className="modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="task-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h2 id="task-modal-title">{isEditMode ? 'Edit Task' : 'New Task'}</h2>
          <button
            type="button"
            className="icon-close-btn"
            onClick={onClose}
            disabled={isSaving}
            aria-label="Close modal"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="form-stack" noValidate>
          <div className="form-group">
            <label htmlFor="task-title">Title *</label>
            <input
              id="task-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Deploy backend to Render"
              maxLength={120}
              autoFocus
            />
            {errors.title && <span className="field-error">{errors.title}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="task-description">Description</label>
            <textarea
              id="task-description"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional details or notes..."
              maxLength={1000}
            />
            {errors.description && <span className="field-error">{errors.description}</span>}
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="task-priority">Priority</label>
              <select
                id="task-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="task-due-date">Due Date</label>
              <input
                id="task-due-date"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </div>
          </div>

          {isEditMode && (
            <label className="inline-checkbox">
              <input
                type="checkbox"
                checked={done}
                onChange={(e) => setDone(e.target.checked)}
              />
              <span>Mark as completed</span>
            </label>
          )}

          <div className="modal-footer">
            <button type="button" className="btn btn-outline" onClick={onClose} disabled={isSaving}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={isSaving}>
              {isSaving ? 'Saving...' : isEditMode ? 'Save Changes' : 'Create Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

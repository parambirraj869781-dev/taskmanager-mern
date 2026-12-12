// Confirmation dialog shown before permanently deleting a task
export default function ConfirmModal({ isOpen, taskTitle, onCancel, onConfirm, isDeleting }) {
  if (!isOpen) return null;

  return (
    <div className="modal-backdrop" onClick={() => !isDeleting && onCancel()}>
      <div
        className="modal-card modal-card-sm"
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-delete-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h2 id="confirm-delete-title">Delete Task</h2>
          <button
            type="button"
            className="icon-close-btn"
            onClick={onCancel}
            disabled={isDeleting}
            aria-label="Close confirmation"
          >
            ✕
          </button>
        </div>

        <p className="confirm-message">
          Are you sure you want to delete <strong>"{taskTitle}"</strong>? This action cannot be
          undone.
        </p>

        <div className="modal-footer">
          <button
            type="button"
            className="btn btn-outline"
            onClick={onCancel}
            disabled={isDeleting}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-danger"
            onClick={onConfirm}
            disabled={isDeleting}
          >
            {isDeleting ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      </div>
    </div>
  );
}

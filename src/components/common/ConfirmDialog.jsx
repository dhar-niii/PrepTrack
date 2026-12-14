import { AlertTriangle } from 'lucide-react';
import './ConfirmDialog.css';

/**
 * Reusable in-app confirmation modal replacing browser alert()/confirm().
 */
export default function ConfirmDialog({
  open,
  title = 'Confirm Action',
  message,
  confirmLabel = 'Delete',
  cancelLabel = 'Cancel',
  busy = false,
  onConfirm,
  onCancel,
}) {
  if (!open) return null;

  return (
    <div
      className="confirm-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
    >
      <div className="confirm-modal card">
        <div className="confirm-header">
          <span className="confirm-icon">
            <AlertTriangle size={20} aria-hidden="true" />
          </span>
          <h3 id="confirm-dialog-title">{title}</h3>
        </div>

        <p className="confirm-message">{message}</p>

        <div className="confirm-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onCancel}
            disabled={busy}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            className="btn btn-danger"
            onClick={onConfirm}
            disabled={busy}
          >
            {busy ? 'Please wait...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

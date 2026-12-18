import { Trash2 } from 'lucide-react';

export function ConfirmModal({
  title,
  message,
  confirmLabel,
  onClose,
  onConfirm,
}: {
  title: string;
  message: string;
  confirmLabel: string;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="confirm-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
      >
        <div className="confirm-icon">
          <Trash2 size={22} />
        </div>
        <h2 id="confirm-title">{title}</h2>
        <p>{message}</p>
        <div className="confirm-actions">
          <button className="secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="danger-confirm" onClick={onConfirm}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
export function CelebrationModal({ onClose }: { onClose: () => void }) {
  return (
    <div
      className="modal-backdrop celebration-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="confirm-modal celebration-modal" role="dialog" aria-modal="true">
        <div className="celebration-icon">🎉</div>
        <p className="eyebrow">DAILY GOAL ACHIEVED</p>
        <h2>You did it!</h2>
        <p>You reached your calorie goal for today. Keep building those consistent habits.</p>
        <button className="primary full-btn" onClick={onClose}>
          Awesome!
        </button>
      </div>
    </div>
  );
}

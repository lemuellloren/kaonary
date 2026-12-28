import confirmation from '../../assets/kary/confirmation.webp';
import celebration from '../../assets/kary/celebration.webp';
import './Modals.css';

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
        className="confirm-modal kary-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby="confirm-message"
      >
        <div className="kary-modal-art">
          <img src={confirmation} alt="" draggable={false} />
        </div>

        <h2 id="confirm-title">{title}</h2>

        <p id="confirm-message">{message}</p>

        <div className="confirm-actions">
          <button type="button" className="secondary" onClick={onClose}>
            Cancel
          </button>

          <button type="button" className="danger-confirm" onClick={onConfirm}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function CelebrationModal({ address, onClose }: { address: string; onClose: () => void }) {
  return (
    <div
      className="modal-backdrop celebration-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="confirm-modal celebration-modal kary-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="celebration-title"
        aria-describedby="celebration-message"
      >
        <div className="kary-modal-art success">
          <img src={celebration} alt="" draggable={false} />
        </div>

        <p className="eyebrow">DAILY GOAL ACHIEVED</p>

        <h2 id="celebration-title">You crushed it{address}!</h2>

        <p id="celebration-message">
          You reached your calorie goal for today. Keep building those consistent habits.
        </p>

        <button type="button" className="primary full-btn" onClick={onClose}>
          Let's go!
        </button>
      </div>
    </div>
  );
}

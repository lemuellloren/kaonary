import { X } from 'lucide-react';
import success from '../../assets/kary/toast-success.webp';
import warning from '../../assets/kary/toast-warning.webp';
import './KaryToast.css';

type KaryToastProps = {
  message: string;
  onClose: () => void;
};

export function KaryToast({ message, onClose }: KaryToastProps) {
  const warningMessage =
    /full|invalid|unsupported|could not|already exists|choose|enter|no foods|failed|error/i.test(
      message,
    );

  return (
    <div className={`kary-toast${warningMessage ? ' warning' : ''}`}>
      <div className="kary-toast-bubble">
        <div className="kary-toast-content" role="status" aria-live="polite">
          <strong>KARY</strong>
          <p>{message}</p>
        </div>

        <button
          type="button"
          className="kary-toast-close"
          aria-label="Dismiss notification"
          onClick={onClose}
        >
          <X size={16} />
        </button>
      </div>

      <img
        className="kary-toast-image"
        src={warningMessage ? warning : success}
        alt=""
        draggable={false}
      />
    </div>
  );
}

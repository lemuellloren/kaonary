import {
  Component,
  Suspense,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import './FeatureBoundary.css';

type Options = { name: string; modal?: boolean; onDismiss: () => void };

function FeatureStatus({ name, modal, onDismiss, failed = false }: Options & { failed?: boolean }) {
  const [visible, setVisible] = useState(failed);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (failed) return;
    const timer = window.setTimeout(() => setVisible(true), 160);
    return () => window.clearTimeout(timer);
  }, [failed]);
  useLayoutEffect(() => {
    const element = dialog.current;
    if (!element) return;
    element.showModal();
    return () => element.close();
  }, [visible]);
  if (!visible) return null;
  const content = failed ? (
    <>
      <p role="alert">
        Could not open {name}. Check your connection and reload when ready. Unsaved changes may be
        lost.
      </p>
      <button className="secondary" onClick={onDismiss}>
        {modal ? 'Close' : 'Back to Today'}
      </button>
      <button className="primary" onClick={() => window.location.reload()}>
        Reload app
      </button>
    </>
  ) : (
    <p role="status">Loading {name}...</p>
  );
  return modal ? (
    <dialog className="modal feature-status" ref={dialog} aria-label={name} onCancel={onDismiss}>
      {content}
      {!failed && (
        <button className="secondary" onClick={onDismiss}>
          Cancel
        </button>
      )}
    </dialog>
  ) : (
    <div className="feature-status">{content}</div>
  );
}

export class FeatureBoundary extends Component<Options & { children: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    const { children, ...options } = this.props;
    if (this.state.failed) return <FeatureStatus {...options} failed />;
    return <Suspense fallback={<FeatureStatus {...options} />}>{children}</Suspense>;
  }
}

import { useEffect, useRef, useState } from 'react';
import './PWAUpdatePrompt.css';

export function PWAUpdatePrompt() {
  const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(null);
  const [updating, setUpdating] = useState(false);
  const updateRequested = useRef(false);

  useEffect(() => {
    if (!('serviceWorker' in navigator) || !import.meta.env.PROD) {
      return;
    }

    let registration: ServiceWorkerRegistration | undefined;
    let installingWorker: ServiceWorker | null = null;

    const handleControllerChange = () => {
      // Another tab may have activated the waiting worker. Keep this tab's state.
      setWaitingWorker(null);
      if (updateRequested.current) {
        window.location.reload();
      }
    };

    const checkForUpdate = () => {
      if (registration?.waiting && navigator.serviceWorker.controller) {
        setWaitingWorker(registration.waiting);
      }
    };

    const handleWorkerStateChange = () => {
      if (installingWorker?.state === 'installed') {
        checkForUpdate();
      }
    };

    const handleUpdateFound = () => {
      installingWorker = registration?.installing ?? null;

      installingWorker?.addEventListener('statechange', handleWorkerStateChange);
    };

    navigator.serviceWorker.addEventListener('controllerchange', handleControllerChange);

    const registerServiceWorker = async () => {
      try {
        registration = await navigator.serviceWorker.register('/sw.js');

        registration.addEventListener('updatefound', handleUpdateFound);
        if (registration.installing) handleUpdateFound();

        checkForUpdate();

        await registration.update();

        checkForUpdate();
      } catch {
        // Keep the app usable if Service Worker registration fails.
      }
    };

    void registerServiceWorker();

    return () => {
      navigator.serviceWorker.removeEventListener('controllerchange', handleControllerChange);

      registration?.removeEventListener('updatefound', handleUpdateFound);

      installingWorker?.removeEventListener('statechange', handleWorkerStateChange);
    };
  }, []);

  const handleUpdate = () => {
    if (!waitingWorker) return;

    updateRequested.current = true;
    setUpdating(true);

    waitingWorker.postMessage({ type: 'SKIP_WAITING' });
  };

  if (!waitingWorker) return null;

  return (
    <section className="pwa-update-prompt" role="status" aria-live="polite">
      <div className="pwa-update-content">
        <p className="pwa-update-title">Update available</p>
        <p className="pwa-update-description">
          A new version of Kaonary is ready. Update now to get the latest improvements.
        </p>
      </div>

      <div className="pwa-update-actions">
        <button
          type="button"
          className="pwa-update-later"
          disabled={updating}
          onClick={() => setWaitingWorker(null)}
        >
          Later
        </button>

        <button type="button" className="pwa-update-now" disabled={updating} onClick={handleUpdate}>
          {updating ? 'Updating...' : 'Update now'}
        </button>
      </div>
    </section>
  );
}

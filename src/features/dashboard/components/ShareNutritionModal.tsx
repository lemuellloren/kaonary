import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Download, Share2, X } from 'lucide-react';
import { formats, nutritionImage, type Format, type NutritionSnapshot } from './nutritionImage';
import './ShareNutritionModal.css';

type Props = { snapshot: NutritionSnapshot; onClose: () => void };

export function ShareNutritionModal({ snapshot, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [format, setFormat] = useState<Format>('story');
  useLayoutEffect(() => {
    const element = dialog.current!;
    element.showModal();
    element.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus();
    return () => element.close();
  }, []);
  return (
    <dialog
      ref={dialog}
      className="modal share-nutrition"
      aria-labelledby="share-title"
      aria-describedby="share-subtitle"
      onCancel={onClose}
    >
      <div className="modal-head">
        <div>
          <h2 id="share-title">Share nutrition</h2>
          <p id="share-subtitle" className="muted">
            Share your daily nutrition progress.
          </p>
        </div>
        <button
          type="button"
          className="icon-btn"
          aria-label="Close share nutrition"
          onClick={onClose}
        >
          <X size={19} />
        </button>
      </div>
      <div className="period-toggle" role="group" aria-label="Image format">
        {(['story', 'post'] as const).map((key) => (
          <button
            type="button"
            key={key}
            aria-pressed={format === key}
            onClick={() => setFormat(key)}
          >
            {formats[key].label}
          </button>
        ))}
      </div>
      <ImagePreview key={format} snapshot={snapshot} format={format} />
    </dialog>
  );
}

function ImagePreview({ snapshot, format }: { snapshot: NutritionSnapshot; format: Format }) {
  const saveButton = useRef<HTMLButtonElement>(null);
  const [attempt, retry] = useState(0);
  const [preview, setPreview] = useState<{ url: string; file: File; shareable: boolean }>();
  const [error, setError] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [message, setMessage] = useState('');
  const height = formats[format].height;

  useEffect(() => {
    const controller = new AbortController();
    let url = '';
    async function generate() {
      try {
        const file = await nutritionImage(snapshot, format, controller.signal);
        if (controller.signal.aborted) return;
        url = URL.createObjectURL(file);
        const image = new Image();
        image.src = url;
        await image.decode();
        if (controller.signal.aborted) return;
        let shareable = false;
        try {
          shareable =
            typeof navigator.share === 'function' && !!navigator.canShare?.({ files: [file] });
        } catch {
          // File capability checks can be blocked by browser policy.
        }
        setPreview({ url, file, shareable });
      } catch {
        if (!controller.signal.aborted) setError(true);
      }
    }
    void generate();
    return () => {
      controller.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [snapshot, format, attempt]);

  useEffect(() => {
    if (attempt && preview && document.activeElement?.tagName === 'BODY') {
      saveButton.current?.focus();
    }
  }, [attempt, preview]);

  async function share() {
    if (!preview?.shareable) return;
    setSharing(true);
    setMessage('');
    try {
      await navigator.share({ files: [preview.file] });
    } catch (reason) {
      if (!(reason instanceof Error && reason.name === 'AbortError')) {
        setMessage('Sharing failed. Save the image and share it from your device.');
      }
    } finally {
      setSharing(false);
    }
  }

  function save() {
    if (!preview) return;
    const link = document.createElement('a');
    link.href = preview.url;
    link.download = preview.file.name;
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  const { date, totals, targets, water, waterGoal } = snapshot;
  return (
    <>
      <div className="share-preview" aria-busy={!preview && !error}>
        {preview ? (
          <img
            src={preview.url}
            width={1080}
            height={height}
            alt={`Nutrition report for ${date}. ${totals.calories} of ${targets.calories} kcal. Protein ${totals.protein} of ${targets.protein} g, carbs ${totals.carbs} of ${targets.carbs} g, fat ${totals.fat} of ${targets.fat} g. Water ${water} of ${waterGoal} mL.`}
          />
        ) : error ? (
          <div>
            <p role="alert">Unable to create the image.</p>
            <button
              type="button"
              className="primary small"
              onClick={() => {
                setError(false);
                retry((n) => n + 1);
              }}
            >
              Retry
            </button>
          </div>
        ) : (
          <span>Generating preview…</span>
        )}
      </div>
      <p className="share-resolution" role="status">
        {formats[format].label} · 1080 × {height} px
        <span className="sr-only">
          {preview ? ' Preview ready.' : error ? ' Preview unavailable.' : ' Generating preview.'}
        </span>
      </p>
      {message && <p role="alert">{message}</p>}
      <div className="share-actions">
        {preview?.shareable && (
          <button type="button" className="primary" disabled={sharing} onClick={share}>
            <Share2 size={16} />
            Share image
          </button>
        )}
        <button
          type="button"
          ref={saveButton}
          className={preview?.shareable ? 'secondary' : 'primary'}
          disabled={!preview}
          onClick={save}
        >
          <Download size={16} />
          Save image
        </button>
      </div>
    </>
  );
}

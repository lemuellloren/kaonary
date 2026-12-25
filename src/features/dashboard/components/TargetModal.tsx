import { useLayoutEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { Field } from '../../../components/ui/Field';
import type { Profile } from '../../../types/profile';
import { safeNumber } from '../../../utils/number';
import './TargetModal.css';

const fields = [
  ['calories', 'Calories (kcal)', 500, 10000],
  ['protein', 'Protein (g)', 0, 1000],
  ['carbs', 'Carbs (g)', 0, 1000],
  ['fat', 'Fat (g)', 0, 1000],
] as const;

type Targets = Pick<Profile, (typeof fields)[number][0]>;

type Props = {
  targets: Targets;
  onSave: (targets: Targets) => void;
  onClose: () => void;
};

export function TargetModal({ targets, onSave, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState({
    calories: String(targets.calories),
    protein: String(targets.protein),
    carbs: String(targets.carbs),
    fat: String(targets.fat),
  });
  const [error, setError] = useState('');

  useLayoutEffect(() => {
    const element = dialog.current!;
    element.showModal();
    element.querySelector('input')?.focus();
    return () => element.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      className="modal target-modal"
      aria-labelledby="target-title"
      onCancel={onClose}
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          const next = {} as Targets;
          for (const [index, [key, label, min, max]] of fields.entries()) {
            const value = safeNumber(draft[key], min, max);
            if (!draft[key] || Number(draft[key]) !== value) {
              setError(`Enter a value from ${min} to ${max} for ${label}.`);
              event.currentTarget.querySelectorAll('input')[index]?.focus();
              return;
            }
            next[key] = key === 'calories' ? Math.round(value) : value;
          }
          onSave(next);
        }}
      >
        <div className="modal-head">
          <h2 id="target-title">Edit targets</h2>
          <button type="button" className="icon-btn" aria-label="Close edit targets" onClick={onClose}>
            <X size={19} aria-hidden="true" />
          </button>
        </div>
        <div className="field-grid">
          {fields.map(([key, label]) => (
            <Field
              key={key}
              label={label}
              value={draft[key]}
              type="number"
              allowDecimal={key !== 'calories'}
              onChange={(value) => {
                setDraft((current) => ({ ...current, [key]: value }));
                setError('');
              }}
            />
          ))}
        </div>
        {error && <p role="alert">{error}</p>}
        <div className="target-actions">
          <button className="secondary" type="button" onClick={onClose}>
            Cancel
          </button>
          <button className="primary" type="submit">
            Save targets
          </button>
        </div>
      </form>
    </dialog>
  );
}

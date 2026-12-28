import { useLayoutEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { Field } from '../../components/ui/Field';
import type { FoodLibrary, Restaurant } from '../../types/library';
import type { CommitLibrary } from './libraryFoodUtils';
import { prepareRestaurant } from './restaurantUtils';
import './RestaurantModal.css';

type Props = {
  library: FoodLibrary;
  original: Restaurant | null;
  commit: CommitLibrary;
  onClose: () => void;
  onSaved: (id: string) => void;
};
export function RestaurantModal({ library, original, commit, onClose, onSaved }: Props) {
  const [name, setName] = useState(original?.name ?? '');
  const [error, setError] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const element = dialog.current!;
    element.showModal();
    element.querySelector('input')?.focus();
    return () => element.close();
  }, []);
  return (
    <dialog
      className="modal personal-editor restaurant-editor"
      aria-labelledby="restaurant-title"
      aria-describedby={error ? 'restaurant-error' : undefined}
      ref={dialog}
      onCancel={onClose}
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          const result = prepareRestaurant(library, name, original);
          if (!result.restaurant) {
            setError(result.error);
            dialog.current?.querySelector('input')?.focus();
            return;
          }
          const problem = commit(
            result.library,
            original ? 'Restaurant updated.' : 'Restaurant added.',
          );
          if (problem) {
            setError(problem);
            return;
          }
          onSaved(result.restaurant.id);
        }}
      >
        <div className="modal-head">
          <div>
            <p className="eyebrow">FOOD LIBRARY</p>
            <h2 id="restaurant-title">{original ? 'Edit' : 'Add'} restaurant</h2>
          </div>
          <button
            className="icon-btn"
            type="button"
            aria-label="Close restaurant editor"
            onClick={onClose}
          >
            <X size={19} />
          </button>
        </div>
        <Field
          label="Restaurant name"
          value={name}
          onChange={(v) => {
            setName(v);
            setError('');
          }}
        />
        {error && (
          <p id="restaurant-error" role="alert" className="personal-error">
            {error}
          </p>
        )}
        <div className="personal-actions">
          <button type="button" className="secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="primary">Save restaurant</button>
        </div>
      </form>
    </dialog>
  );
}

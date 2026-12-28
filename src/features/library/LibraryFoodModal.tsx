import { useLayoutEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { Dropdown } from '../../components/ui/Field';
import type { FoodLibrary, NutritionSource } from '../../types/library';
import {
  macros,
  makeDraft,
  prepareFood,
  servingUnit,
  sources,
  units,
  type Draft,
  type Editor,
  type Errors,
  type CommitLibrary,
} from './libraryFoodUtils';
import './LibraryFoodModal.css';

const unitOptions = [
  ...units.map((unit) => ({ label: unit, value: unit })),
  { label: 'Custom', value: 'custom' },
];

type Props = {
  editor: Editor;
  library: FoodLibrary;
  commit: CommitLibrary;
  onClose: () => void;
  onSaved: () => void;
};

export function LibraryFoodModal({ editor, library, commit, onClose, onSaved }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState(() => makeDraft(editor, library.foods));
  const [errors, setErrors] = useState<Errors>({});
  const menuItem =
    (editor.mode === 'create' ? editor.restaurantId : editor.food.restaurantId) !== null;
  const title = menuItem
    ? { create: 'Add menu item', edit: 'Edit menu item', duplicate: 'Duplicate menu item' }[
        editor.mode
      ]
    : { create: 'Add food', edit: 'Edit food', duplicate: 'Duplicate food' }[editor.mode];
  useLayoutEffect(() => {
    const element = dialog.current!;
    element.showModal();
    element.querySelector('input')?.focus();
    return () => element.close();
  }, []);
  useLayoutEffect(() => {
    if (Object.keys(errors).length)
      dialog.current?.querySelector<HTMLElement>('[aria-invalid="true"],[role="alert"]')?.focus();
  }, [errors]);

  function change(key: keyof Draft, value: string) {
    setDraft((prev) => ({ ...prev, [key]: value }));
    setErrors({});
  }
  function field(key: Exclude<keyof Draft, 'unit' | 'source'>, label: string) {
    const numeric = key !== 'name' && key !== 'customUnit';
    const error = errors[key];
    const id = 'personal-' + key;
    return (
      <div className={'field personal-' + key} key={key}>
        <label htmlFor={id}>{label}</label>
        <input
          id={id}
          name={key}
          required
          inputMode={numeric ? 'decimal' : 'text'}
          value={draft[key]}
          aria-invalid={!!error}
          aria-describedby={error ? id + '-error' : undefined}
          onChange={(event) => change(key, event.target.value)}
        />
        {error && (
          <span className="personal-error" id={id + '-error'}>
            {error}
          </span>
        )}
      </div>
    );
  }
  return (
    <dialog
      ref={dialog}
      className="modal personal-editor"
      aria-labelledby="personal-title"
      aria-describedby="personal-description"
      onCancel={onClose}
    >
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          const result = prepareFood(editor, draft, library);
          if ('errors' in result) {
            setErrors(result.errors);
            return;
          }
          const problem = commit({ ...library, foods: result.foods }, result.message);
          if (problem) {
            setErrors({ form: problem });
            return;
          }
          onSaved();
        }}
      >
        <div className="modal-head">
          <div>
            <p className="eyebrow">FOOD LIBRARY</p>
            <h2 id="personal-title">{title}</h2>
          </div>
          <button
            className="icon-btn"
            type="button"
            aria-label="Close food editor"
            onClick={onClose}
          >
            <X size={19} />
          </button>
        </div>
        <p className="sr-only" id="personal-description">
          Save a {menuItem ? 'menu item' : 'personal food'} for one defined serving. This does not
          log it to your Diary.
        </p>
        {field('name', 'Food name')}
        <div className="field-grid">
          {field('servingQuantity', 'Serving quantity')}
          <Dropdown
            label="Serving unit"
            value={draft.unit}
            onChange={(value) => change('unit', value)}
            options={unitOptions}
          />
        </div>
        {draft.unit === 'custom' && field('customUnit', 'Custom unit')}
        <h3 className="eyebrow">
          Nutrition per {draft.servingQuantity.trim() || '…'} {servingUnit(draft) || '…'}
        </h3>
        {field('calories', 'Calories (kcal)')}
        <div className="personal-macros">
          {macros.map((key) => field(key, key[0].toUpperCase() + key.slice(1) + ' (g)'))}
        </div>
        <fieldset aria-describedby="source-help">
          <legend>Nutrition source</legend>
          <div className="period-toggle">
            {(Object.keys(sources) as NutritionSource[]).map((key) => (
              <label key={key}>
                <input
                  type="radio"
                  name="source"
                  value={key}
                  checked={draft.source === key}
                  onChange={() => change('source', key)}
                />
                <span>{sources[key].label}</span>
              </label>
            ))}
          </div>
          <p id="source-help" aria-live="polite">
            {sources[draft.source].help}
          </p>
        </fieldset>
        {errors.form && (
          <p role="alert" tabIndex={-1} className="personal-error">
            {errors.form}
          </p>
        )}
        <div className="personal-actions">
          <button type="button" className="secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="primary">
            {menuItem ? 'Save menu item' : 'Save food'}
          </button>
        </div>
      </form>
    </dialog>
  );
}

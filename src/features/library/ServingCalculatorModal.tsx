import { useLayoutEffect, useEffect, useRef, useState } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import type { LibraryFood } from '../../types/library';
import { fmtDecimal } from '../../utils/number';
import { MacroValues } from './LibraryFoodCard';
import {
  adjustQuantity,
  calculateServing,
  parseQuantity,
  portionQuantity,
  quantityText,
  servingStep,
  validQuantity,
} from './servingUtils';
import './ServingCalculatorModal.css';

type Props = { food: LibraryFood; restaurantName?: string; onClose: () => void };
export function ServingCalculatorModal({ food, restaurantName, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const original = food.servingQuantity;
  const unit = food.servingUnit;
  const [text, setText] = useState(() => quantityText(original));
  const quantity = parseQuantity(text);
  const result = calculateServing(food, quantity);
  const step = servingStep(food);
  const error = !validQuantity(original)
    ? 'Original serving quantity is invalid.'
    : !text.trim()
      ? 'Enter a quantity.'
      : !validQuantity(quantity)
        ? 'Enter a quantity above 0 and up to 100,000.'
        : !result
          ? 'Unable to calculate nutrition for this quantity.'
          : '';
  const message =
    error ||
    (result
      ? fmtDecimal(result.calories) +
        ' kcal, ' +
        fmtDecimal(result.protein) +
        ' g protein, ' +
        fmtDecimal(result.carbs) +
        ' g carbs, ' +
        fmtDecimal(result.fat) +
        ' g fat.' +
        (result.exceedsDiaryLimits ? ' Exceeds Diary limits.' : '')
      : '');
  const [announcement, setAnnouncement] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => setAnnouncement(message), 450);
    return () => clearTimeout(timer);
  }, [message]);
  useLayoutEffect(() => {
    const element = dialog.current!;
    element.showModal();
    element.querySelector('input')?.select();
    return () => element.close();
  }, []);
  function adjustment(direction: 1 | -1) {
    const next = adjustQuantity(quantity, step * direction);
    const Icon = direction === 1 ? Plus : Minus;
    return (
      <button
        type="button"
        className="serving-control"
        aria-label={
          (direction === 1 ? 'Increase' : 'Decrease') +
          ' serving by ' +
          quantityText(step) +
          ' ' +
          unit
        }
        disabled={next === quantity || !calculateServing(food, next)}
        onClick={() => setText(quantityText(next))}
      >
        <Icon size={17} aria-hidden="true" />
      </button>
    );
  }
  return (
    <dialog
      className="modal personal-editor serving-calculator"
      ref={dialog}
      aria-labelledby="serving-title"
      aria-describedby="serving-description"
      onCancel={onClose}
    >
      <div className="modal-head">
        <div>
          <p className="eyebrow">FOOD LIBRARY</p>
          <h2 id="serving-title">Adjust serving</h2>
        </div>
        <button
          className="icon-btn"
          type="button"
          aria-label="Close serving calculator"
          onClick={onClose}
        >
          <X size={19} />
        </button>
      </div>
      <div id="serving-description">
        <h3>{food.name}</h3>
        {restaurantName && <p>{restaurantName}</p>}
        <p>
          Original serving: {quantityText(original)} {unit}
        </p>
      </div>
      <div className="field">
        <label htmlFor="serving-quantity">Actual serving ({unit})</label>
        <div className="serving-stepper">
          {adjustment(-1)}
          <input
            type="text"
            id="serving-quantity"
            inputMode="decimal"
            value={text}
            aria-invalid={!!error}
            aria-describedby={error ? 'serving-error' : undefined}
            onChange={(event) => setText(event.target.value)}
          />
          {adjustment(1)}
        </div>
        {error && (
          <span className="personal-error" id="serving-error">
            {error}
          </span>
        )}
      </div>
      <div className="serving-portions" role="group" aria-label="Portions of original serving">
        {[0.5, 1, 1.5, 2].map((factor) => {
          const next = portionQuantity(original, factor);
          return (
            <button
              type="button"
              className="serving-control"
              key={factor}
              aria-pressed={quantity === next}
              disabled={!calculateServing(food, next)}
              onClick={() => setText(quantityText(next))}
            >
              {factor}×
            </button>
          );
        })}
      </div>
      <div className="personal-card serving-results">
        <h3 className="eyebrow">Calculated nutrition</h3>
        <div className="personal-energy">
          <strong>
            {result ? fmtDecimal(result.calories) : '—'} <small>kcal</small>
          </strong>
        </div>
        <MacroValues values={result} />
      </div>
      {result?.exceedsDiaryLimits && (
        <p className="serving-warning">This portion exceeds the Diary limit for a single entry.</p>
      )}
      <span className="sr-only" role="status" aria-atomic="true">
        {announcement}
      </span>
      <div className="personal-actions">
        <button type="button" className="secondary" onClick={() => setText(quantityText(original))}>
          Reset
        </button>
        <button type="button" className="primary" onClick={onClose}>
          Close
        </button>
      </div>
    </dialog>
  );
}

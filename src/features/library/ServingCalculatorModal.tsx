import { Dropdown } from '../../components/ui/Field';
import { today } from '../../utils/date';
import type { Meal } from '../../types/food';
import {
  destinationError,
  mealOptions,
  suggestedMeal,
  type DiaryDestination,
  type LogServing,
} from './diaryLoggingUtils';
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

type Props = {
  selectedDate: string;
  lastDestination: DiaryDestination | null;
  locked: boolean;
  onLog: LogServing;
  food: LibraryFood;
  restaurantName?: string;
  onClose: () => void;
};
export function ServingCalculatorModal({
  selectedDate,
  lastDestination,
  locked,
  onLog,
  food,
  restaurantName,
  onClose,
}: Props) {
  const dialog = useRef<HTMLDialogElement>(null);

  const [date, setDate] = useState(lastDestination?.date ?? selectedDate);
  const [meal, setMeal] = useState<Meal>(() => lastDestination?.meal ?? suggestedMeal());
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState('');
  const submitting = useRef(false);
  const openedFood = useRef(food);
  const validation = destinationError({ date, meal });
  const blocked = locked
    ? 'Logging is paused. Restore a valid backup to resume.'
    : openedFood.current !== food
      ? 'This food changed. Reopen the calculator to review the new values.'
      : validation;
  const original = food.servingQuantity;
  const unit = food.servingUnit;
  const [text, setText] = useState(() => quantityText(original));
  const quantity = parseQuantity(text);
  const result = calculateServing(food, quantity);

  const disabled = !!blocked || !result || result.exceedsDiaryLimits || pending;
  function submit() {
    if (disabled || submitting.current) return;
    submitting.current = true;
    setPending(true);
    const problem = onLog({ foodId: food.id, quantity, date, meal });
    if (!problem) {
      onClose();
      return;
    }
    submitting.current = false;
    setPending(false);
    setFailure(problem);
  }
  function changeQuantity(value: string) {
    setText(value);
    setFailure('');
  }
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
        onClick={() => changeQuantity(quantityText(next))}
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
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <div className="modal-head">
          <div>
            <p className="eyebrow">FOOD LIBRARY</p>
            <h2 id="serving-title">Log food</h2>
          </div>
          <button
            className="icon-btn"
            type="button"
            aria-label="Close Log food dialog"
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
              onChange={(event) => changeQuantity(event.target.value)}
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
                onClick={() => changeQuantity(quantityText(next))}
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
          <p className="serving-warning">
            This portion exceeds the Diary limit for a single entry.
          </p>
        )}
        <span className="sr-only" role="status" aria-atomic="true">
          {announcement}
        </span>
        <section className="serving-log" aria-labelledby="log-heading">
          <h3 id="log-heading" className="eyebrow">
            LOG TO DIARY
          </h3>
          <div className="field-grid">
            <label className="field">
              <span>Date</span>
              <input
                type="date"
                required
                value={date}
                max={today()}
                aria-invalid={!!validation}
                aria-describedby={validation ? 'log-error' : undefined}
                onChange={(e) => {
                  setDate(e.target.value);
                  setFailure('');
                }}
              />
            </label>
            <Dropdown
              label="Meal"
              value={meal}
              options={mealOptions}
              onChange={(value) => {
                setMeal(value as Meal);
                setFailure('');
              }}
            />
          </div>
          {(blocked || failure) && (
            <p role="alert" className="personal-error" id="log-error">
              {blocked || failure}
            </p>
          )}
        </section>
        <div className="personal-actions">
          <button
            type="button"
            className="secondary"
            onClick={() => changeQuantity(quantityText(original))}
          >
            Reset
          </button>
          <button type="submit" className="primary" disabled={disabled}>
            Add to diary
          </button>
        </div>
      </form>
    </dialog>
  );
}

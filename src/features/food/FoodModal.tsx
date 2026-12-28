import { useState } from 'react';
import { ArrowRight, Plus, Search, X } from 'lucide-react';
import type { Food } from '../../types/food';
import { Dropdown, Field } from '../../components/ui/Field';
import { safeNumber, fmtDecimal } from '../../utils/number';
import './FoodModal.css';

type MealType = 'Breakfast' | 'Lunch' | 'Dinner' | 'Snack';

const mealOptions = [
  { label: 'Breakfast', value: 'Breakfast' },
  { label: 'Lunch', value: 'Lunch' },
  { label: 'Dinner', value: 'Dinner' },
  { label: 'Snack', value: 'Snack' },
];

export function FoodModal({
  initial,
  defaultMeal,
  recentFoods,
  onQuickAdd,
  onClose,
  onSave,
}: {
  initial: Food | null;
  defaultMeal?: Food['meal'];
  recentFoods: Food[];
  onQuickAdd: (food: Food) => string | null;
  onClose: () => void;
  onSave: (food: Omit<Food, 'id' | 'date'> & { id?: string }) => string | null;
}) {
  const [name, setName] = useState(initial?.name || '');
  const [meal, setMeal] = useState<MealType>(initial?.meal ?? defaultMeal ?? 'Breakfast');
  const fractionalEdit = !!initial && !Number.isInteger(initial.calories);
  const [calories, setCalories] = useState(String(initial?.calories ?? ''));
  const [protein, setProtein] = useState(String(initial?.protein ?? ''));
  const [carbs, setCarbs] = useState(String(initial?.carbs ?? ''));
  const [fat, setFat] = useState(String(initial?.fat ?? ''));
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');

  const unique = Array.from(
    new Map(
      recentFoods.map((food) => [
        `${food.name.toLowerCase()}|${food.calories}|${food.protein}|${food.carbs}|${food.fat}`,
        food,
      ]),
    ).values(),
  )
    .filter((food) => food.name.toLowerCase().includes(query.toLowerCase()))
    .slice(0, 6);

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <form
        className="modal food-modal"
        onSubmit={(e) => {
          e.preventDefault();

          const message = onSave({
            id: initial?.id,
            name,
            meal,
            calories: fractionalEdit ? safeNumber(calories) : Math.round(safeNumber(calories)),
            protein: safeNumber(protein),
            carbs: safeNumber(carbs),
            fat: safeNumber(fat),
          });

          setError(message || '');
        }}
      >
        <div className="modal-head">
          <div>
            <p className="eyebrow">FOOD ENTRY</p>
            <h2>{initial ? 'Edit food' : 'Add food'}</h2>
          </div>

          <button type="button" className="icon-btn" onClick={onClose}>
            <X size={19} />
          </button>
        </div>

        {!initial && (
          <div className="previous-foods">
            <div className="search-box">
              <Search size={16} />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search your previous foods..."
              />
            </div>

            {unique.length > 0 && (
              <div className="quick-food-list">
                {unique.map((food) => (
                  <button
                    type="button"
                    key={food.id}
                    onClick={() => {
                      const message = onQuickAdd(defaultMeal ? { ...food, meal } : food);
                      setError(message || '');
                    }}
                  >
                    <span>
                      <b>{food.name}</b>
                      <small>
                        {fmtDecimal(food.calories)} kcal · P {fmtDecimal(food.protein)}g · C{' '}
                        {fmtDecimal(food.carbs)}g · F {fmtDecimal(food.fat)}g
                      </small>
                    </span>
                    <Plus size={17} />
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        <label className="field full">
          <span>Food name</span>
          <input
            autoFocus
            maxLength={80}
            required
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setError('');
            }}
            placeholder="e.g. Chicken breast"
          />
        </label>

        <Dropdown
          label="Meal"
          value={meal}
          onChange={(value) => setMeal(value as MealType)}
          options={mealOptions}
        />

        <div className="field-grid">
          <Field
            label="Calories (kcal)"
            value={calories}
            onChange={setCalories}
            type="number"
            allowDecimal={fractionalEdit}
          />
          <Field label="Protein (g)" value={protein} onChange={setProtein} type="number" />
          <Field label="Carbs (g)" value={carbs} onChange={setCarbs} type="number" />
          <Field label="Fat (g)" value={fat} onChange={setFat} type="number" />
        </div>

        {error && (
          <p className="food-validation-error" role="alert">
            {error}
          </p>
        )}

        <button className="primary full-btn" type="submit">
          Save food entry <ArrowRight size={16} />
        </button>
      </form>
    </div>
  );
}

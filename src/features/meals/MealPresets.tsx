import { useMemo, useState } from 'react';
import {
  BookmarkPlus,
  Check,
  ChevronDown,
  ChevronUp,
  Pencil,
  Plus,
  Trash2,
  Utensils,
  X,
} from 'lucide-react';
import type { MealPreset } from '../../types/app';
import type { Food } from '../../types/food';

type PresetFood = Omit<Food, 'id' | 'date'>;

type Props = {
  presets: MealPreset[];
  dayFoods: Food[];
  onSavePreset: (name: string, foods: PresetFood[]) => void;
  onAddPreset: (preset: MealPreset) => void;
  onUpdatePreset: (preset: MealPreset) => void;
  onDeletePreset: (id: string) => void;
};

export function MealPresets({
  presets,
  dayFoods,
  onSavePreset,
  onAddPreset,
  onUpdatePreset,
  onDeletePreset,
}: Props) {
  const [expanded, setExpanded] = useState(true);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<MealPreset | null>(null);
  const [name, setName] = useState('');
  const [selectedFoods, setSelectedFoods] = useState<string[]>([]);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  const totals = (foods: PresetFood[]) =>
    foods.reduce(
      (sum, food) => ({
        calories: sum.calories + food.calories,
        protein: sum.protein + food.protein,
        carbs: sum.carbs + food.carbs,
        fat: sum.fat + food.fat,
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0 },
    );

  const currentFoods = useMemo(
    () =>
      dayFoods.map(({ id, date: _date, ...food }) => ({
        ...food,
      })),
    [dayFoods],
  );

  const resetForm = () => {
    setCreating(false);
    setEditing(null);
    setName('');
    setSelectedFoods([]);
  };

  const startCreate = () => {
    setCreating(true);
    setEditing(null);
    setName('');
    setSelectedFoods([]);
  };

  const startEdit = (preset: MealPreset) => {
    setEditing(preset);
    setCreating(true);
    setName(preset.name);
    setSelectedFoods([]);
  };

  const toggleFood = (id: string) => {
    setSelectedFoods((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
  };

  const handleSave = () => {
    const cleanName = name.trim().slice(0, 40);

    if (!cleanName) return;

    if (editing) {
      onUpdatePreset({
        ...editing,
        name: cleanName,
      });
    } else {
      const foods = dayFoods
        .filter((food) => selectedFoods.includes(food.id))
        .map(({ id: _id, date: _date, ...food }) => food);

      if (!foods.length) return;

      onSavePreset(cleanName, foods);
    }

    resetForm();
  };

  const format = (value: number) => Math.round(value).toLocaleString();

  return (
    <section className="meal-presets card">
      <button
        type="button"
        className="meal-presets-heading"
        onClick={() => setExpanded((value) => !value)}
      >
        <span className="meal-presets-heading-icon">
          <BookmarkPlus size={18} />
        </span>

        <span className="meal-presets-heading-copy">
          <strong>Meal Presets</strong>
          <small>Save and reuse your favorite meals</small>
        </span>

        <span className="meal-presets-count">{presets.length}</span>
        {expanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
      </button>

      {expanded && (
        <div className="meal-presets-content">
          <button type="button" className="primary meal-presets-create" onClick={startCreate}>
            <Plus size={16} />
            Create meal preset
          </button>

          {creating && (
            <div className="meal-preset-form">
              <div className="meal-preset-form-heading">
                <strong>{editing ? 'Edit preset' : 'New meal preset'}</strong>
                <button
                  type="button"
                  className="icon-btn"
                  onClick={resetForm}
                  aria-label="Close form"
                >
                  <X size={18} />
                </button>
              </div>

              <label htmlFor="meal-preset-name">Preset name</label>
              <input
                id="meal-preset-name"
                type="text"
                maxLength={40}
                placeholder="e.g. High Protein Breakfast"
                value={name}
                onChange={(event) => setName(event.target.value)}
              />

              {!editing && (
                <>
                  <label>Select foods from this day</label>

                  {dayFoods.length === 0 ? (
                    <p className="meal-presets-empty">No logged foods available for this date.</p>
                  ) : (
                    <div className="meal-preset-food-options">
                      {dayFoods.map((food) => (
                        <label className="meal-preset-food-option" key={food.id}>
                          <input
                            type="checkbox"
                            checked={selectedFoods.includes(food.id)}
                            onChange={() => toggleFood(food.id)}
                          />
                          <span>{food.name}</span>
                          <small>{format(food.calories)} kcal</small>
                        </label>
                      ))}
                    </div>
                  )}
                </>
              )}

              {editing && (
                <p className="meal-presets-empty">
                  Editing the preset name only. Its saved foods will stay unchanged.
                </p>
              )}

              <div className="meal-preset-form-actions">
                <button type="button" className="secondary" onClick={resetForm}>
                  Cancel
                </button>
                <button
                  type="button"
                  className="primary"
                  disabled={!name.trim() || (!editing && selectedFoods.length === 0)}
                  onClick={handleSave}
                >
                  <Check size={16} />
                  Save preset
                </button>
              </div>
            </div>
          )}

          {presets.length === 0 ? (
            <div className="meal-presets-empty-state">
              <Utensils size={24} />
              <strong>No meal presets yet</strong>
              <span>Save foods from your diary to quickly log them again later.</span>
            </div>
          ) : (
            <div className="meal-presets-list">
              {presets.map((preset) => {
                const summary = totals(preset.foods);

                return (
                  <article className="meal-preset-item" key={preset.id}>
                    <div className="meal-preset-item-top">
                      <div className="meal-preset-item-icon">
                        <Utensils size={17} />
                      </div>

                      <div className="meal-preset-item-info">
                        <strong>{preset.name}</strong>
                        <small>
                          {preset.foods.length} {preset.foods.length === 1 ? 'food' : 'foods'} ·{' '}
                          {format(summary.calories)} kcal
                        </small>
                      </div>

                      <div className="meal-preset-item-actions">
                        <button
                          type="button"
                          className="icon-btn"
                          aria-label={`Edit ${preset.name}`}
                          onClick={() => startEdit(preset)}
                        >
                          <Pencil size={15} />
                        </button>

                        <button
                          type="button"
                          className="icon-btn danger"
                          aria-label={`Delete ${preset.name}`}
                          onClick={() =>
                            setConfirmDelete(confirmDelete === preset.id ? null : preset.id)
                          }
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>

                    <div className="meal-preset-macros">
                      <span>P {format(summary.protein)}g</span>
                      <span>C {format(summary.carbs)}g</span>
                      <span>F {format(summary.fat)}g</span>
                    </div>

                    {confirmDelete === preset.id && (
                      <div className="meal-preset-delete-confirm">
                        <span>Delete this preset?</span>
                        <button
                          type="button"
                          className="secondary"
                          onClick={() => setConfirmDelete(null)}
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          className="danger-btn"
                          onClick={() => {
                            onDeletePreset(preset.id);
                            setConfirmDelete(null);
                          }}
                        >
                          Delete
                        </button>
                      </div>
                    )}

                    <button
                      type="button"
                      className="primary meal-preset-add"
                      onClick={() => onAddPreset(preset)}
                    >
                      <Plus size={15} />
                      Add to diary
                    </button>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
}

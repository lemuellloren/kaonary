import { libraryLimits } from '../../services/storage/libraryStorage';
import type { FoodLibrary, LibraryFood, NutritionSource } from '../../types/library';

export const units = ['g', 'mL', 'piece', 'serving', 'cup', 'bowl', 'plate', 'scoop'];
export const macros = ['protein', 'carbs', 'fat'] as const;
export const sources = {
  official: {
    label: 'Official',
    help: 'Values from a product label or published nutrition information.',
  },
  estimated: { label: 'Estimated', help: 'Approximate values based on your best estimate.' },
  custom: { label: 'Custom', help: 'Nutrition values you enter from your own recipe or notes.' },
};
export type Editor =
  | { mode: 'create'; restaurantId: string | null }
  | { mode: 'edit' | 'duplicate'; food: LibraryFood };
export type FoodAction = 'edit' | 'duplicate' | 'delete';
export type CommitLibrary = (library: FoodLibrary, message: string) => string | null;

export const clean = (s: string) => s.trim().replace(/\s+/g, ' ');
export const normalized = (s: string) => clean(s).toLowerCase();

function copyName({ name, restaurantId }: LibraryFood, foods: LibraryFood[]) {
  const names = new Set(
    foods.filter((f) => f.restaurantId === restaurantId).map((f) => normalized(f.name)),
  );
  for (let n = 1; ; n++) {
    const suffix = n === 1 ? ' (Copy)' : ` (Copy ${n})`;
    const candidate =
      clean(name)
        .slice(0, libraryLimits.name - suffix.length)
        .trimEnd() + suffix;
    if (!names.has(normalized(candidate))) return candidate;
  }
}

export function makeDraft(editor: Editor, foods: LibraryFood[]) {
  const food = editor.mode === 'create' ? undefined : editor.food;
  const unit = food?.servingUnit ?? 'serving';
  return {
    name: editor.mode === 'duplicate' ? copyName(editor.food, foods) : (food?.name ?? ''),
    servingQuantity: String(food?.servingQuantity ?? 1),
    unit: units.includes(unit) ? unit : 'custom',
    customUnit: units.includes(unit) ? '' : unit,
    calories: String(food?.calories ?? ''),
    protein: String(food?.protein ?? ''),
    carbs: String(food?.carbs ?? ''),
    fat: String(food?.fat ?? ''),
    source: food?.source ?? ('custom' as NutritionSource),
  };
}
export type Draft = ReturnType<typeof makeDraft>;
export type Errors = Partial<Record<keyof Draft | 'form', string>>;
export const servingUnit = (draft: Draft) =>
  draft.unit === 'custom' ? clean(draft.customUnit) : draft.unit;
type Result = { errors: Errors } | { foods: LibraryFood[]; message: string };

export function prepareFood(
  editor: Editor,
  draft: Draft,
  { foods, restaurants }: FoodLibrary,
): Result {
  const restaurantId = editor.mode === 'create' ? editor.restaurantId : editor.food.restaurantId;
  if (restaurantId !== null && !restaurants.some((r) => r.id === restaurantId))
    return { errors: { form: 'This restaurant is no longer available.' } };
  const errors: Errors = {};
  const name = clean(draft.name);
  const unit = servingUnit(draft);
  if (!name || name.length > libraryLimits.name) errors.name = 'Enter 1–80 characters.';
  if (!unit || unit.length > libraryLimits.unit)
    errors.customUnit = 'Enter a unit of 1–32 characters.';
  function numeric(key: 'servingQuantity' | 'calories' | (typeof macros)[number]) {
    const raw = draft[key].trim();
    const max = libraryLimits[key];
    if (!/^(?:\d+|\d*\.\d+)$/.test(raw)) {
      errors[key] = 'Enter a valid number.';
      return 0;
    }
    const value = Number(raw);
    if (!Number.isFinite(value) || value > max) errors[key] = `Maximum ${max}.`;
    else if (key === 'servingQuantity' && value <= 0) errors[key] = 'Enter more than zero.';
    return value;
  }
  const fields = {
    name,
    servingUnit: unit,
    servingQuantity: numeric('servingQuantity'),
    calories: numeric('calories'),
    protein: numeric('protein'),
    carbs: numeric('carbs'),
    fat: numeric('fat'),
    source: draft.source,
  };
  if (Object.keys(errors).length) return { errors };
  const original =
    editor.mode === 'create'
      ? undefined
      : foods.find((f) => f.id === editor.food.id && f.restaurantId === restaurantId);
  if (editor.mode !== 'create' && !original)
    return { errors: { form: 'This food is no longer available.' } };
  const editing = editor.mode === 'edit' ? original : undefined;
  if (!editing && foods.length >= libraryLimits.foods)
    return {
      errors: { form: 'The Library is full (3,000 foods). Remove a food before adding another.' },
    };
  const duplicate = foods.some(
    (f) =>
      f.restaurantId === restaurantId &&
      f.id !== editing?.id &&
      normalized(f.name) === normalized(name) &&
      normalized(f.servingUnit) === normalized(unit) &&
      f.servingQuantity === fields.servingQuantity &&
      f.calories === fields.calories &&
      macros.every((key) => f[key] === fields[key]),
  );
  if (duplicate)
    return {
      errors: { name: 'This name, serving and nutrition already exist in this collection.' },
    };
  const now = new Date().toISOString();
  if (editing) {
    const updated = { ...editing, ...fields, updatedAt: now };
    return {
      foods: foods.map((f) => (f.id === editing.id ? updated : f)),
      message: 'Food updated successfully.',
    };
  }
  const item: LibraryFood = {
    ...fields,
    id: crypto.randomUUID(),
    restaurantId,
    favorite: false,
    createdAt: now,
    updatedAt: now,
  };
  return {
    foods: [item, ...foods],
    message:
      editor.mode === 'duplicate' ? 'Food duplicated successfully.' : 'Food added to your library.',
  };
}

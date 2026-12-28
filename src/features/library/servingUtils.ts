import type { LibraryFood } from '../../types/library';
import { libraryLimits } from '../../services/storage/libraryStorage';

type Nutrition = Pick<LibraryFood, 'calories' | 'protein' | 'carbs' | 'fat'>;
export type ServingResult = Nutrition & {
  quantity: number;
  ratio: number;
  exceedsDiaryLimits: boolean;
};

export function validQuantity(value: number) {
  return Number.isFinite(value) && value > 0 && value <= libraryLimits.servingQuantity;
}

export function parseQuantity(text: string) {
  return /^(?:\d+\.?\d*|\.\d+)$/.test(text.trim()) ? Number(text) : NaN;
}

export function calculateServing(
  food: Readonly<LibraryFood>,
  quantity: number,
): ServingResult | null {
  if (!validQuantity(food.servingQuantity) || !validQuantity(quantity)) return null;
  const ratio = quantity / food.servingQuantity;
  if (!Number.isFinite(ratio) || ratio <= 0) return null;
  const nutrition = {
    calories: food.calories * ratio,
    protein: food.protein * ratio,
    carbs: food.carbs * ratio,
    fat: food.fat * ratio,
  };
  if (Object.values(nutrition).some((value) => !Number.isFinite(value) || value < 0)) return null;
  return {
    quantity,
    ratio,
    ...nutrition,
    exceedsDiaryLimits:
      nutrition.calories > libraryLimits.calories ||
      nutrition.protein > libraryLimits.protein ||
      nutrition.carbs > libraryLimits.carbs ||
      nutrition.fat > libraryLimits.fat,
  };
}

// Expand tiny quantities so the editable field always contains a plain decimal.
export function quantityText(value: number) {
  const [digits, exponent] = String(value).split('e-');
  return exponent ? '0.' + '0'.repeat(Number(exponent) - 1) + digits.replace('.', '') : digits;
}

// Perform button adjustments in decimal units. Nutrition always uses the original values.
export function adjustQuantity(quantity: number, delta: number) {
  if (!validQuantity(quantity) || !Number.isFinite(delta)) return NaN;
  const parts = [quantity, Math.abs(delta)].map((value) => quantityText(value).split('.'));
  const places = Math.max(...parts.map(([, fraction]) => fraction?.length ?? 0));
  const [base, step] = parts.map(([whole, fraction = '']) =>
    BigInt(whole + fraction.padEnd(places, '0')),
  );
  return Number(String(delta < 0 ? base - step : base + step) + 'e-' + places);
}

export function servingStep(food: Readonly<LibraryFood>) {
  const { servingUnit: unit, servingQuantity: base } = food;
  const step = unit === 'g' || unit === 'mL' ? 10 : unit === 'piece' ? 0.5 : 0.25;
  return base <= step ? base / 2 : step;
}

export function portionQuantity(base: number, multiplier: number) {
  if (!validQuantity(base)) return NaN;
  return multiplier === 1.5 ? adjustQuantity(base, base / 2) : base * multiplier;
}

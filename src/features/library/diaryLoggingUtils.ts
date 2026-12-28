import type { Food, Meal } from '../../types/food';
import type { FoodLibrary } from '../../types/library';
import { today, isValidDateKey } from '../../utils/date';
import { calculateServing } from './servingUtils';

export type DiaryDestination = { date: string; meal: Meal };
export type LibraryLogRequest = DiaryDestination & { foodId: string; quantity: number };
export type LogServing = (request: LibraryLogRequest) => string | null;

const meals: Meal[] = ['Breakfast', 'Lunch', 'Dinner', 'Snack'];
export const mealOptions = meals.map((value) => ({ label: value, value }));
export function suggestedMeal(hour = new Date().getHours()): Meal {
  if (hour >= 5 && hour < 11) return 'Breakfast';
  if (hour >= 11 && hour < 15) return 'Lunch';
  if (hour >= 18 && hour < 22) return 'Dinner';
  return 'Snack';
}

export function destinationError({ date, meal }: DiaryDestination) {
  if (!isValidDateKey(date) || date > today()) return 'Choose today or an earlier date.';
  if (!meals.includes(meal)) return 'Choose a valid meal.';
  return '';
}

export function prepareDiaryEntry(library: FoodLibrary, request: LibraryLogRequest): Food | string {
  const { date, meal, foodId, quantity } = request;
  const error = destinationError(request);
  if (error) return error;
  const food = library.foods.find((f) => f.id === foodId);
  if (
    !food ||
    (food.restaurantId !== null && !library.restaurants.some((r) => r.id === food.restaurantId))
  )
    return 'This food is no longer available.';
  const result = calculateServing(food, quantity);
  if (!result || result.exceedsDiaryLimits) return 'Choose a portion within the Diary limits.';
  const { calories, protein, carbs, fat } = result;
  return { id: crypto.randomUUID(), date, meal, name: food.name, calories, protein, carbs, fat };
}

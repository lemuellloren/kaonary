import type { FoodLibrary, LibraryFood, Restaurant } from '../../types/library';
import { isValidDateKey } from '../../utils/date';

// Bound synchronous validation and leave space for diary and water history.
// Actual capacity also depends on record lengths and the browser's quota.
const maxFoods = 3000;
const maxRestaurants = 500;

export function emptyLibrary(): FoodLibrary {
  return { version: 1, foods: [], restaurants: [] };
}

function check(condition: unknown): asserts condition {
  if (!condition) throw new Error('Invalid or unsupported food library');
}

function record(value: unknown) {
  check(value && typeof value === 'object' && !Array.isArray(value));
  return value as Record<string, unknown>;
}

function text(value: unknown, max = 80) {
  check(typeof value === 'string' && value.length <= max && value.trim().length > 0);
  return value.trim();
}

function timestamp(value: unknown) {
  const stamp = text(value, 40);
  check(
    /^\d{4}-\d\d-\d\dT(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/.test(
      stamp,
    ) &&
      isValidDateKey(stamp.slice(0, 10)) &&
      Number.isFinite(Date.parse(stamp)),
  );
  return stamp;
}

function numberInRange(value: unknown, max: number) {
  check(typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= max);
  return value;
}

export function normalizeLibrary(value: unknown): FoodLibrary {
  if (value === undefined) return emptyLibrary();
  const input = record(value);
  check(input.version === 1);
  check(Array.isArray(input.restaurants) && input.restaurants.length <= maxRestaurants);
  check(Array.isArray(input.foods) && input.foods.length <= maxFoods);
  const ids = new Set<string>();
  function common(item: Record<string, unknown>) {
    const id = text(item.id);
    check(id === item.id && !ids.has(id));
    ids.add(id);
    check(typeof item.favorite === 'boolean');
    const createdAt = timestamp(item.createdAt);
    const updatedAt = timestamp(item.updatedAt);
    check(Date.parse(updatedAt) >= Date.parse(createdAt));
    return { id, name: text(item.name), favorite: item.favorite, createdAt, updatedAt };
  }
  const restaurants: Restaurant[] = input.restaurants.map((item) => common(record(item)));
  const restaurantIds = new Set(restaurants.map((r) => r.id));
  const foods = input.foods.map((value): LibraryFood => {
    const item = record(value);
    const restaurantId = item.restaurantId === undefined ? null : item.restaurantId;
    check(
      restaurantId === null ||
        (typeof restaurantId === 'string' && restaurantIds.has(restaurantId)),
    );
    const source = item.source;
    check(source === 'official' || source === 'estimated' || source === 'custom');
    const servingQuantity = numberInRange(item.servingQuantity, 100000);
    check(servingQuantity > 0);
    return {
      ...common(item),
      restaurantId,
      source,
      servingQuantity,
      servingUnit: text(item.servingUnit, 32),
      calories: numberInRange(item.calories, 10000),
      protein: numberInRange(item.protein, 1000),
      carbs: numberInRange(item.carbs, 1000),
      fat: numberInRange(item.fat, 1000),
    };
  });
  return { version: 1, foods, restaurants };
}

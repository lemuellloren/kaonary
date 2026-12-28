import type { FoodLibrary, NutritionSource, LibraryFood } from '../../types/library';
import { normalized } from './libraryFoodUtils';

export type Filters = { type: 'all' | 'personal' | 'restaurant'; source: 'all' | NutritionSource };
export const defaults: Filters = { type: 'all', source: 'all' };
export const emptyView = { query: '', filters: defaults, limit: 50 };
export function indexLibrary(library: FoodLibrary) {
  const names = new Map<string, string>(),
    search = new Map<string, string>(),
    counts = new Map<string, number>();
  for (const place of library.restaurants) {
    names.set(place.id, place.name);
    search.set(place.id, normalized(place.name));
  }
  for (const food of library.foods) {
    search.set(food.id, normalized(food.name));
    if (food.restaurantId) counts.set(food.restaurantId, (counts.get(food.restaurantId) ?? 0) + 1);
  }
  return { names, search, counts };
}
export function matchesFilters(food: LibraryFood, filters: Filters) {
  return (
    (filters.type === 'all' || (filters.type === 'personal') === (food.restaurantId === null)) &&
    (filters.source === 'all' || filters.source === food.source)
  );
}
export function visibleRecords(
  library: FoodLibrary,
  search: Map<string, string>,
  tab: number,
  detail: string | undefined,
  query: string,
  filters: Filters,
) {
  const matches = (id: string) => !query || search.get(id)?.includes(query);
  const foods =
    tab === 1 && !detail
      ? []
      : library.foods.filter((food) => {
          if (detail ? food.restaurantId !== detail : tab === 2 && !food.favorite) return false;
          return (
            matchesFilters(food, filters) &&
            (matches(food.id) ||
              (!detail && food.restaurantId !== null && matches(food.restaurantId)))
          );
        });
  const restaurants =
    detail || tab === 0
      ? []
      : library.restaurants.filter((r) => (tab !== 2 || r.favorite) && matches(r.id));
  return { foods, restaurants };
}
export function resultCount(n: number, label: string) {
  return n + ' ' + label + (n === 1 ? '' : 's');
}

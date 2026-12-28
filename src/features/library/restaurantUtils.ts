import type { FoodLibrary, Restaurant } from '../../types/library';
import { libraryLimits, maxRestaurants } from '../../services/storage/libraryStorage';
import { clean, normalized } from './libraryFoodUtils';

export function prepareRestaurant(library: FoodLibrary, raw: string, original: Restaurant | null) {
  const name = clean(raw);
  const { restaurants } = library;
  if (!name || name.length > libraryLimits.name)
    return { error: 'Enter a name of 1–80 characters.' };
  if (original && !restaurants.includes(original))
    return { error: 'This restaurant changed. Reopen the editor.' };
  if (!original && restaurants.length >= maxRestaurants)
    return { error: 'Your Library already contains 500 restaurants. Remove one to add another.' };
  if (restaurants.some((r) => r.id !== original?.id && normalized(r.name) === normalized(name)))
    return { error: 'A restaurant with this name already exists.' };
  const now = new Date().toISOString();
  const restaurant: Restaurant = {
    ...(original ?? { id: crypto.randomUUID(), createdAt: now, favorite: false }),
    name,
    updatedAt: now,
  };
  return {
    restaurant,
    library: {
      ...library,
      restaurants: original
        ? restaurants.map((r) => (r.id === original.id ? restaurant : r))
        : [restaurant, ...restaurants],
    },
  };
}

export function removeRestaurant(library: FoodLibrary, id: string): FoodLibrary {
  return {
    ...library,
    restaurants: library.restaurants.filter((r) => r.id !== id),
    foods: library.foods.filter((f) => f.restaurantId !== id),
  };
}
export function menuCount(count: number) {
  return count + ' menu ' + (count === 1 ? 'item' : 'items');
}

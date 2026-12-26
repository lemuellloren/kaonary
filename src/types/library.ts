export type NutritionSource = 'official' | 'estimated' | 'custom';

export type Restaurant = {
  id: string;
  name: string;
  favorite: boolean;
  createdAt: string;
  updatedAt: string;
};

export type LibraryFood = {
  id: string;
  name: string;
  restaurantId: string | null;
  servingQuantity: number;
  servingUnit: string;
  // Nutrition is for the entire defined serving.
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  source: NutritionSource;
  favorite: boolean;
  createdAt: string;
  updatedAt: string;
};

export type FoodLibrary = {
  version: 1;
  foods: LibraryFood[];
  restaurants: Restaurant[];
};

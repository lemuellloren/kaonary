export type Meal = 'Breakfast' | 'Lunch' | 'Dinner' | 'Snack';

export type Food = {
  id: string;
  name: string;
  meal: Meal;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  date: string;
};

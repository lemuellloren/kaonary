import type { FoodLibrary } from './library';
import type { Profile } from './profile';
import type { Food } from './food';

export type MealPreset = {
  id: string;
  name: string;
  foods: Omit<Food, 'id' | 'date'>[];
  createdAt: string;
};

export type WaterEntry = {
  id: string;
  date: string;
  amount: number;
  createdAt: string;
};

export type AppState = {
  onboarded: boolean;
  library: FoodLibrary;
  profile: Profile;
  foods: Food[];
  weights: WeightEntry[];
  mealPresets: MealPreset[];
  waterGoal: number;
  waterIntakes: WaterEntry[];
  theme: 'dark' | 'light';
};

export type WeightEntry = {
  date: string;
  weight: number;
};

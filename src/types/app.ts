import type { Profile } from './profile';
import type { Food } from './food';

export type AppState = {
  onboarded: boolean;
  profile: Profile;
  foods: Food[];
  weights: WeightEntry[];
  theme: 'dark' | 'light';
};

export type WeightEntry = { date: string; weight: number };

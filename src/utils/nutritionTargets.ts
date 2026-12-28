import type { Profile } from '../types/profile';
import { profileError } from './profile';

export type NutritionTargets = Pick<Profile, 'calories' | 'protein' | 'carbs' | 'fat'>;

const activityMultipliers: Record<Profile['activityLevel'], number> = {
  Sedentary: 1.2,
  'Lightly active': 1.375,
  'Moderately active': 1.55,
  'Very active': 1.725,
  'Extra active': 1.9,
};

const getSuggestedCalories = (profile: Profile): number | null => {
  const age = Number(profile.age);
  const height = Number(profile.height);
  const weight = profile.weight;

  if (
    !Number.isInteger(age) ||
    age < 18 ||
    age > 100 ||
    !Number.isFinite(height) ||
    height < 100 ||
    height > 250 ||
    !Number.isFinite(weight) ||
    weight < 1 ||
    weight > 500 ||
    (profile.gender !== 'Male' && profile.gender !== 'Female') ||
    !Object.prototype.hasOwnProperty.call(activityMultipliers, profile.activityLevel) ||
    !['Build muscle', 'Lose weight', 'Maintain weight'].includes(profile.goal)
  ) {
    return null;
  }

  const bmr = 10 * weight + 6.25 * height - 5 * age + (profile.gender === 'Female' ? -161 : 5);
  const tdee = bmr * activityMultipliers[profile.activityLevel];
  const adjustment =
    profile.goal === 'Build muscle' ? 200 : profile.goal === 'Lose weight' ? -300 : 0;

  return Math.max(500, Math.round((tdee + adjustment) / 50) * 50);
};

export function getSuggestedTargets(profile: Profile): NutritionTargets | null {
  const calories = getSuggestedCalories(profile);
  if (calories === null || !Number.isFinite(calories) || calories < 1000 || calories > 10000)
    return null;

  const gramsPerKg = profile.goal === 'Maintain weight' ? 1.6 : 2;
  // Round the ceiling down so whole grams never exceed 30% of energy.
  const protein = Math.min(
    Math.round(profile.weight * gramsPerKg),
    Math.floor((calories * 0.3) / 4),
  );
  const fat = Math.round((calories * 0.25) / 9);
  const remaining = calories - 4 * protein - 9 * fat;
  if (remaining < 0) return null;
  // Only the final carbohydrate rounding can change total energy (by at most 2 kcal).
  const carbs = Math.round(remaining / 4);
  const result = { calories, protein, carbs, fat };
  for (const key of ['protein', 'carbs', 'fat'] as const) {
    if (!Number.isFinite(result[key]) || profileError(key, String(result[key]))) return null;
  }
  return result;
}

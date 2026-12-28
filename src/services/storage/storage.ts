import { ageAt } from '../../utils/profile';
import { emptyLibrary, normalizeLibrary } from './libraryStorage';
import type { AppState, MealPreset, WaterEntry } from '../../types/app';
import type { Food, Meal } from '../../types/food';
import type { Profile } from '../../types/profile';
import { isValidDateKey, today } from '../../utils/date';
import { safeNumber } from '../../utils/number';

export const DIARY_FOOD_LIMIT = 20000;
export const STORAGE_KEY = 'kaonary.v1';

export const defaults: AppState = {
  onboarded: false,
  library: emptyLibrary(),
  theme: 'dark',
  profile: {
    name: '',
    gender: 'Male',
    age: '',
    height: '',
    weight: 60,
    goalWeight: 65,
    goal: 'Build muscle',
    activityLevel: 'Moderately active',
    calories: 2200,
    protein: 120,
    carbs: 250,
    fat: 70,
  },
  foods: [],
  weights: [],
  mealPresets: [],
  waterGoal: 2000,
  waterIntakes: [],
};

const meals: Meal[] = ['Breakfast', 'Lunch', 'Dinner', 'Snack'];

const goals: Profile['goal'][] = ['Build muscle', 'Lose weight', 'Maintain weight'];

const activityLevels: Profile['activityLevel'][] = [
  'Sedentary',
  'Lightly active',
  'Moderately active',
  'Very active',
  'Extra active',
];

const numericInput = (value: unknown, fallback: number): string | number =>
  typeof value === 'number' || typeof value === 'string' ? value : fallback;

const normalizeProfile = (value: unknown): Profile => {
  const input = value && typeof value === 'object' ? (value as Record<string, unknown>) : {};

  return {
    name: typeof input.name === 'string' ? input.name.trim().slice(0, 40) : defaults.profile.name,

    gender: input.gender === 'Female' || input.gender === 'Male' ? input.gender : undefined,

    ...(typeof input.dateOfBirth === 'string' && ageAt(input.dateOfBirth) !== null
      ? { dateOfBirth: input.dateOfBirth }
      : {}),
    age:
      typeof input.age === 'string' || typeof input.age === 'number'
        ? String(input.age).slice(0, 3)
        : '',

    height:
      typeof input.height === 'string' || typeof input.height === 'number'
        ? Number.isFinite(Number(input.height))
          ? String(input.height).trim()
          : ''
        : '',

    weight: safeNumber(numericInput(input.weight, defaults.profile.weight), 1, 500),

    goalWeight: safeNumber(numericInput(input.goalWeight, defaults.profile.goalWeight), 1, 500),

    goal: goals.includes(input.goal as Profile['goal'])
      ? (input.goal as Profile['goal'])
      : defaults.profile.goal,

    activityLevel: activityLevels.includes(input.activityLevel as Profile['activityLevel'])
      ? (input.activityLevel as Profile['activityLevel'])
      : defaults.profile.activityLevel,

    calories: safeNumber(numericInput(input.calories, defaults.profile.calories), 500, 10000),

    protein: safeNumber(numericInput(input.protein, defaults.profile.protein), 0, 1000),

    carbs: safeNumber(numericInput(input.carbs, defaults.profile.carbs), 0, 1000),

    fat: safeNumber(numericInput(input.fat, defaults.profile.fat), 0, 1000),
  };
};

const normalizeFood = (value: unknown): Food | null => {
  if (!value || typeof value !== 'object') return null;

  const input = value as Record<string, unknown>;
  const name = typeof input.name === 'string' ? input.name.trim().slice(0, 80) : '';

  if (!name) return null;

  return {
    id:
      typeof input.id === 'string' && input.id.length > 0 && input.id.length <= 80
        ? input.id
        : crypto.randomUUID(),

    name,

    meal: meals.includes(input.meal as Meal) ? (input.meal as Meal) : 'Snack',

    calories: safeNumber(input.calories as number, 0, 10000),
    protein: safeNumber(input.protein as number, 0, 1000),
    carbs: safeNumber(input.carbs as number, 0, 1000),
    fat: safeNumber(input.fat as number, 0, 1000),

    date: isValidDateKey(input.date) ? input.date : today(),
  };
};

const normalizeWeight = (value: unknown): { date: string; weight: number } | null => {
  if (!value || typeof value !== 'object') return null;

  const input = value as Record<string, unknown>;
  const weight = safeNumber(input.weight as number, 1, 500);

  if (!weight || !isValidDateKey(input.date)) return null;

  return { date: input.date, weight };
};

const normalizeMealPreset = (value: unknown): MealPreset | null => {
  if (!value || typeof value !== 'object') return null;

  const input = value as Record<string, unknown>;
  const name = typeof input.name === 'string' ? input.name.trim().slice(0, 40) : '';

  if (!name || !Array.isArray(input.foods) || input.foods.length === 0) {
    return null;
  }

  if (input.foods.length > 100) return null;

  const foods = input.foods
    .map(normalizeFood)
    .filter((food): food is Food => food !== null)
    .map(({ id, date, ...food }) => food);

  if (foods.length === 0) return null;

  return {
    id:
      typeof input.id === 'string' && input.id.length > 0 && input.id.length <= 80
        ? input.id
        : crypto.randomUUID(),

    name,
    foods,

    createdAt:
      typeof input.createdAt === 'string' && input.createdAt.length <= 40
        ? input.createdAt
        : new Date().toISOString(),
  };
};

const normalizeWaterEntry = (value: unknown): WaterEntry | null => {
  if (!value || typeof value !== 'object') return null;

  const input = value as Record<string, unknown>;

  if (
    typeof input.id !== 'string' ||
    input.id.length === 0 ||
    input.id.length > 80 ||
    !isValidDateKey(input.date)
  ) {
    return null;
  }

  if (typeof input.amount !== 'number' || !Number.isFinite(input.amount)) {
    return null;
  }

  const amount = safeNumber(input.amount, 1, 5000);

  if (amount <= 0) return null;

  return {
    id: input.id,
    date: input.date,
    amount,

    createdAt:
      typeof input.createdAt === 'string' && input.createdAt.length <= 40
        ? input.createdAt
        : new Date().toISOString(),
  };
};

export const normalizeAppState = (value: unknown): AppState => {
  if (!value || typeof value !== 'object') {
    throw new Error('Invalid backup data');
  }

  const input = value as Record<string, unknown>;

  if (!Array.isArray(input.foods) || !Array.isArray(input.weights)) {
    throw new Error('Invalid backup data');
  }

  if (
    input.foods.length > DIARY_FOOD_LIMIT ||
    input.weights.length > 5000 ||
    (Array.isArray(input.mealPresets) && input.mealPresets.length > 500) ||
    (Array.isArray(input.waterIntakes) && input.waterIntakes.length > 20000)
  ) {
    throw new Error('Backup contains too many records');
  }

  const profile = normalizeProfile(input.profile);

  const foods = input.foods.map(normalizeFood).filter((food): food is Food => food !== null);

  const weights = input.weights
    .map(normalizeWeight)
    .filter((entry): entry is { date: string; weight: number } => entry !== null);

  const mealPresets = Array.isArray(input.mealPresets)
    ? input.mealPresets
        .map(normalizeMealPreset)
        .filter((preset): preset is MealPreset => preset !== null)
    : [];

  const waterGoal = safeNumber(numericInput(input.waterGoal, defaults.waterGoal), 250, 10000);

  const waterIntakes = Array.isArray(input.waterIntakes)
    ? input.waterIntakes
        .map(normalizeWaterEntry)
        .filter((entry): entry is WaterEntry => entry !== null)
    : [];

  return {
    onboarded: input.onboarded === true,
    library: normalizeLibrary(input.library),
    theme: input.theme === 'light' ? 'light' : 'dark',
    profile,
    foods,
    weights,
    mealPresets,
    waterGoal,
    waterIntakes,
  };
};

export const BACKUP_LIMIT = 5 * 1024 * 1024;

export function backupBlob(data: AppState) {
  const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
  if (blob.size > BACKUP_LIMIT) throw new Error('Backup exceeds 5 MB');
  return blob;
}

export function parseBackup(raw: string): AppState {
  const input = JSON.parse(raw);
  const state = normalizeAppState(input);
  // Imports replace the whole store. Never silently drop invalid collection records.
  if (
    state.foods.length !== input.foods.length ||
    state.weights.length !== input.weights.length ||
    ['mealPresets', 'waterIntakes'].some(
      (key) => input[key] !== undefined && !Array.isArray(input[key]),
    ) ||
    state.mealPresets.length !== (input.mealPresets?.length ?? 0) ||
    state.waterIntakes.length !== (input.waterIntakes?.length ?? 0) ||
    state.mealPresets.some(
      (preset, i) => preset.foods.length !== input.mealPresets[i].foods.length,
    ) ||
    (input.profile !== undefined &&
      (!input.profile || typeof input.profile !== 'object' || Array.isArray(input.profile)))
  ) {
    throw new Error('Invalid backup records');
  }
  return { ...state, onboarded: true };
}

type StoredState = { data: AppState; recovery: string | null };

export function readState(): StoredState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) return { data: defaults, recovery: null };
    const parsed = JSON.parse(raw);
    try {
      return { data: normalizeAppState(parsed), recovery: null };
    } catch (error) {
      if (!parsed || !Object.prototype.hasOwnProperty.call(parsed, 'library')) throw error;
      // A newer or damaged library must not cause the rest of the profile to reset.
      return {
        data: normalizeAppState({ ...parsed, library: undefined }),
        recovery:
          'The saved Food Library is damaged or uses an unsupported version. The original data is protected.',
      };
    }
  } catch {
    return {
      data: defaults,
      recovery:
        'Saved data could not be read. Automatic saving is paused to protect the original data.',
    };
  }
}

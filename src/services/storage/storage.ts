import type { AppState, MealPreset, WaterEntry } from '../../types/app';
import type { Food, Meal } from '../../types/food';
import type { Profile } from '../../types/profile';
import { isValidDateKey, today } from '../../utils/date';
import { safeNumber } from '../../utils/number';

export const STORAGE_KEY = 'kaonary.v1';

export const defaults: AppState = {
  onboarded: false,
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

    gender: input.gender === 'Female' ? 'Female' : 'Male',

    age:
      typeof input.age === 'string' || typeof input.age === 'number'
        ? String(input.age).slice(0, 3)
        : '',

    height:
      typeof input.height === 'string' || typeof input.height === 'number'
        ? String(input.height).slice(0, 5)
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
    input.foods.length > 20000 ||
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
    theme: input.theme === 'light' ? 'light' : 'dark',
    profile,
    foods,
    weights,
    mealPresets,
    waterGoal,
    waterIntakes,
  };
};

export const readState = (): AppState => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);

    if (!raw) return defaults;

    const parsed: unknown = JSON.parse(raw);
    const normalized = normalizeAppState(parsed);

    return {
      ...normalized,
      onboarded: (parsed as Record<string, unknown>)?.onboarded === true,
    };
  } catch {
    return defaults;
  }
};

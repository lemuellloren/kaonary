import type { Food } from '../types/food';
import type { FoodLibrary } from '../types/library';
import { fmtDecimal } from './number';

export function greeting(hour: number) {
  if (hour < 5 || hour >= 18) return 'Good evening';
  return hour < 12 ? 'Good morning' : 'Good afternoon';
}

function count(n: number, noun: string) {
  return n + ' ' + noun + (n === 1 ? '' : 's');
}

// Keep a positive amount distinct from zero at two-decimal display precision.
function amount(value: number, unit: string) {
  return (value > 0 && value < 0.01 ? 'less than 0.01' : fmtDecimal(value)) + ' ' + unit;
}

type DailyContext = {
  historical: boolean;
  entries: number;
  calories: number;
  target: number;
  water: number;
  waterGoal: number;
};

export function dashboardMessage({
  historical,
  entries,
  calories,
  target,
  water,
  waterGoal,
}: DailyContext) {
  if (historical) {
    if (!entries && !water) return 'No food or water was logged that day.';
    if (!entries) return 'You logged water that day, but no food.';
    if (!water)
      return (
        'You logged ' +
        (entries === 1 ? '1 food entry' : entries + ' food entries') +
        ' that day. No water was logged.'
      );
    return (
      'You logged ' +
      amount(calories, 'kcal') +
      ' and ' +
      amount(water, 'mL') +
      ' of water that day.'
    );
  }
  const hydrated = waterGoal > 0 && water >= waterGoal;
  const reached = entries > 0 && target > 0 && calories === target;
  if (reached && hydrated) return 'You reached both goals today. Nice work!';
  if (entries && target > 0 && calories > target)
    return 'You’re above your calorie target. Thanks for checking in.';
  if (reached)
    return waterGoal > 0
      ? 'Calorie goal reached! You’re ' + amount(waterGoal - water, 'mL') + ' from your water goal.'
      : 'You reached your calorie goal today!';
  if (!entries && hydrated) return 'Water goal reached! Ready to log food?';
  if (!entries) return 'Ready to log your first meal?';
  if (target <= 0)
    return hydrated
      ? 'Water goal reached! Your food is logged, too.'
      : 'Your food is logged. Set a calorie target in Settings.';
  const remaining = target - calories;
  const calorieLine =
    remaining < 0.01 ? 'You’re close to your calorie goal.' : amount(remaining, 'kcal') + ' left.';
  if (hydrated) return 'Water goal reached! ' + calorieLine;
  if (waterGoal <= 0) return calorieLine;
  if (!water) return calorieLine + ' No water logged yet.';
  return calorieLine + ' You’re ' + amount(waterGoal - water, 'mL') + ' from your water goal.';
}

export function diaryMessage(foods: Food[], historical: boolean) {
  if (!foods.length)
    return historical ? 'No food was logged that day.' : 'Log your first meal when you’re ready.';
  const meals = new Set(foods.map((f) => f.meal)).size;
  const entries = foods.length === 1 ? '1 entry' : foods.length + ' entries';
  return (
    (historical ? 'You logged ' : 'You’ve logged ') +
    entries +
    (meals === 1
      ? ' for ' + foods[0].meal.toLowerCase()
      : ' across ' + count(meals, 'meal group')) +
    (historical ? ' that day.' : ' today.')
  );
}

export function waterMessage(water: number, goal: number, historical: boolean) {
  if (!water)
    return historical ? 'No water was logged that day.' : 'Ready to log your first glass?';
  if (historical) return 'You logged ' + amount(water, 'mL') + ' of water that day.';
  if (goal <= 0) return 'Your water intake is logged.';
  if (water >= goal) return 'You reached your water goal. Nice work!';
  return 'You’re ' + amount(goal - water, 'mL') + ' from your water goal.';
}

export function libraryMessage(
  library: FoodLibrary,
  view: 'foods' | 'restaurants' | 'favorites',
  menuSize?: number,
) {
  if (menuSize !== undefined)
    return menuSize
      ? count(menuSize, 'menu item') + ' saved. Pick a portion to log.'
      : 'Add the first item to this menu.';
  if (view === 'favorites') {
    const favorites =
      library.foods.filter((f) => f.favorite).length +
      library.restaurants.filter((r) => r.favorite).length;
    return favorites
      ? count(favorites, 'favorite') + ' saved for quick access.'
      : 'Tap a star to save a favorite.';
  }
  if (view === 'restaurants')
    return library.restaurants.length
      ? count(library.restaurants.length, 'restaurant') + ' saved. Choose a menu to explore.'
      : 'Add a restaurant to start saving its menu.';
  return library.foods.length
    ? count(library.foods.length, 'food') + ' saved. Ready to log one?'
    : 'Save your first food to make logging easier.';
}

export function progressMessage(
  { period, count: logged, elapsed }: { period: 'week' | 'month'; count: number; elapsed: number },
  completed: boolean,
) {
  const when = (completed ? 'that ' : 'this ') + period;
  if (!logged)
    return completed
      ? 'No food was logged ' + when + '.'
      : 'Your first food entry will start ' + when + '’s chart.';
  if (logged === elapsed) {
    if (elapsed === 1 && !completed) return 'You’ve logged the first day of ' + when + '!';
    return completed
      ? 'You logged every day ' + when + '. Great consistency!'
      : 'You’ve logged every day so far ' + when + '!';
  }
  return (
    (completed ? 'You logged food on ' : 'You’ve logged food on ') +
    logged +
    ' of ' +
    elapsed +
    ' days ' +
    when +
    '.'
  );
}

export function karyAddress(gender?: string) {
  return gender === 'Male' ? ', bro' : gender === 'Female' ? ', sis' : '';
}

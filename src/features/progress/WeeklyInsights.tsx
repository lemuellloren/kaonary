import { CalendarCheck, Flame, TrendingUp } from 'lucide-react';
import type { Food } from '../../types/food';
import { today } from '../../utils/date';
import { fmt, fmtDecimal } from '../../utils/number';
import './WeeklyInsights.css';

type DaySummary = { date: string; calories: number; protein: number; carbs: number; fat: number };

const getRecentDays = (foods: Food[]): DaySummary[] => {
  const end = new Date(`${today()}T12:00:00`);
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(end);
    date.setDate(end.getDate() - (6 - index));
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    const entries = foods.filter((food) => food.date === key);

    return entries.reduce<DaySummary>(
      (summary, food) => ({
        ...summary,
        calories: summary.calories + food.calories,
        protein: summary.protein + food.protein,
        carbs: summary.carbs + food.carbs,
        fat: summary.fat + food.fat,
      }),
      { date: key, calories: 0, protein: 0, carbs: 0, fat: 0 },
    );
  });
};

export function WeeklyInsights({ foods, target }: { foods: Food[]; target: number }) {
  const days = getRecentDays(foods);
  const loggedDays = days.filter((day) => day.calories > 0);
  const count = loggedDays.length;

  const averageCalories = count
    ? Math.round(loggedDays.reduce((sum, day) => sum + day.calories, 0) / count)
    : 0;

  const averageProtein = count ? loggedDays.reduce((sum, day) => sum + day.protein, 0) / count : 0;

  const averageCarbs = count ? loggedDays.reduce((sum, day) => sum + day.carbs, 0) / count : 0;

  const averageFat = count ? loggedDays.reduce((sum, day) => sum + day.fat, 0) / count : 0;

  const consistency = Math.round((count / 7) * 100);

  const message =
    count === 0
      ? 'Start logging meals to unlock your weekly nutrition insights.'
      : count >= 6
        ? 'Great consistency this week. Keep building the habit.'
        : count >= 3
          ? 'You are building a useful tracking habit. Keep going.'
          : 'A few more logged days will make your weekly trends clearer.';

  return (
    <section className="weekly-insights card">
      <div className="settings-title">
        <div>
          <p className="eyebrow">YOUR LAST 7 DAYS</p>
          <h2>Weekly insights</h2>
          <p className="muted">A simple snapshot of your logged nutrition.</p>
        </div>
        <TrendingUp size={20} />
      </div>

      <div className="insights-metrics">
        <div>
          <span>
            <CalendarCheck size={14} /> DAYS LOGGED
          </span>
          <strong>
            {count}
            <small> / 7</small>
          </strong>
          <i>{consistency}% consistency</i>
        </div>

        <div>
          <span>
            <Flame size={14} /> AVG. CALORIES
          </span>
          <strong>
            {fmt(averageCalories)}
            <small> kcal</small>
          </strong>
          <i>
            {count
              ? `${fmt(Math.abs(target - averageCalories))} kcal ${averageCalories > target ? 'above' : 'below'} target`
              : 'No entries yet'}
          </i>
        </div>
      </div>

      <div className="insights-macros">
        <div>
          <span>AVG. PROTEIN</span>
          <b>{fmtDecimal(averageProtein)} g</b>
        </div>
        <div>
          <span>AVG. CARBS</span>
          <b>{fmtDecimal(averageCarbs)} g</b>
        </div>
        <div>
          <span>AVG. FAT</span>
          <b>{fmtDecimal(averageFat)} g</b>
        </div>
      </div>

      <p className="insight-message" role="status">
        {message}
      </p>
    </section>
  );
}

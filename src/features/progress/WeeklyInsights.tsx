import './WeeklyInsights.css';
import { CalendarCheck, Flame, TrendingUp } from 'lucide-react';
import type { Food } from '../../types/food';
import { today, getWeekDays, toDateKey, formatWeekRange } from '../../utils/date';
import { fmt, fmtDecimal } from '../../utils/number';

type DaySummary = {
  date: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  entries: number;
};

const getSelectedDays = (foods: Food[], date: string): DaySummary[] => {
  const todayKey = today();
  return getWeekDays(date)
    .map(toDateKey)
    .filter((key) => key <= todayKey)
    .map((key) =>
      foods
        .filter((food) => food.date === key)
        .reduce<DaySummary>(
          (summary, food) => ({
            ...summary,
            calories: summary.calories + food.calories,
            protein: summary.protein + food.protein,
            carbs: summary.carbs + food.carbs,
            fat: summary.fat + food.fat,
            entries: summary.entries + 1,
          }),
          { date: key, calories: 0, protein: 0, carbs: 0, fat: 0, entries: 0 },
        ),
    );
};

export function WeeklyInsights({
  foods,
  target,
  date,
}: {
  foods: Food[];
  target: number;
  date: string;
}) {
  const days = getSelectedDays(foods, date);
  const loggedDays = days.filter((day) => day.entries > 0);
  const count = loggedDays.length;

  const averageCalories = count
    ? Math.round(loggedDays.reduce((sum, day) => sum + day.calories, 0) / count)
    : 0;

  const averageProtein = count ? loggedDays.reduce((sum, day) => sum + day.protein, 0) / count : 0;

  const averageCarbs = count ? loggedDays.reduce((sum, day) => sum + day.carbs, 0) / count : 0;

  const averageFat = count ? loggedDays.reduce((sum, day) => sum + day.fat, 0) / count : 0;

  const consistency = days.length ? Math.round((count / days.length) * 100) : 0;

  const message =
    count === 0
      ? 'Start logging meals to unlock your weekly nutrition insights.'
      : count >= Math.min(6, days.length)
        ? 'Great consistency. Keep building the habit.'
        : count >= 3
          ? 'You are building a useful tracking habit. Keep going.'
          : 'A few more logged days will make your weekly trends clearer.';

  return (
    <section className="weekly-insights card">
      <div className="settings-title">
        <div>
          <p className="eyebrow">{formatWeekRange(date)}</p>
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
            <small> / {days.length}</small>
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
              ? averageCalories === target
                ? 'Matches daily target'
                : `${fmt(Math.abs(target - averageCalories))} kcal ${averageCalories > target ? 'above' : 'below'} target`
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

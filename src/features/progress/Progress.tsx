import './Progress.css';
import { useState } from 'react';
import { BarChart3, Target, Weight } from 'lucide-react';
import type { Dispatch, SetStateAction } from 'react';
import type { AppState } from '../../types/app';
import type { Food } from '../../types/food';
import { safeNumber, fmt } from '../../utils/number';
import { today, getWeekDays, toDateKey } from '../../utils/date';
import { WeeklyInsights } from './WeeklyInsights';
import { PageHeader } from '../../components/ui/PageHeader';
import { DateNav } from '../../components/ui/DateNav';

export function Progress({
  data,
  setData,
}: {
  data: AppState;
  setData: Dispatch<SetStateAction<AppState>>;
}) {
  const [weekDate, setWeekDate] = useState(today);
  const [weight, setWeight] = useState(String(data.profile.weight));
  const week = summarizeWeek(data.foods, weekDate);
  const latest = [...data.weights].sort((a, b) => b.date.localeCompare(a.date))[0];

  return (
    <>
      <PageHeader
        page="progress"
        eyebrow="EVERY REP COUNTS"
        title={
          <>
            Your <em>progress.</em>
          </>
        }
        message="Consistency builds strength."
      />

      <StatsPanel
        week={week}
        foods={data.foods}
        target={data.profile.calories}
        date={weekDate}
        setDate={setWeekDate}
      />
      <WeeklyInsights week={week} date={weekDate} />

      <div className="progress-cards">
        <div className="card">
          <Weight size={19} />
          <span>CURRENT WEIGHT</span>
          <h2>
            {latest?.weight ?? data.profile.weight} <small>kg</small>
          </h2>
          <p className="muted">Goal: {data.profile.goalWeight} kg</p>
        </div>

        <div className="card">
          <Target size={19} />
          <span>YOUR GOAL</span>
          <h2>{data.profile.goal}</h2>
          <p className="muted">Keep showing up.</p>
        </div>
      </div>

      <div className="card weight-entry">
        <div>
          <p className="eyebrow">WEIGHT CHECK-IN</p>
          <h2>Log your weight</h2>
          <p className="muted">Record a check-in whenever you like.</p>
        </div>

        <div className="weight-input">
          <input
            type="number"
            min="1"
            max="500"
            step="0.1"
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
          />
          <span>kg</span>

          <button
            className="primary"
            onClick={() => {
              const w = safeNumber(weight, 1, 500);

              if (w) {
                setData((d) => ({
                  ...d,
                  profile: { ...d.profile, weight: w },
                  weights: [
                    ...d.weights.filter((x) => x.date !== today()),
                    { date: today(), weight: w },
                  ],
                }));
              }
            }}
          >
            Save weight
          </button>
        </div>
      </div>

      <div className="section-head">
        <div>
          <p className="eyebrow">YOUR HISTORY</p>
          <h2>Weight history</h2>
        </div>
      </div>

      {data.weights.length ? (
        <div className="card history">
          {[...data.weights]
            .sort((a, b) => b.date.localeCompare(a.date))
            .map((w) => (
              <div key={w.date}>
                <span>
                  {new Date(w.date + 'T12:00:00').toLocaleDateString('en', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </span>
                <b>{w.weight} kg</b>
              </div>
            ))}
        </div>
      ) : (
        <div className="empty card">
          <Weight size={22} />
          <h3>No check-ins yet</h3>
          <p className="muted">Your weight history will appear here.</p>
        </div>
      )}
    </>
  );
}

function summarizeWeek(foods: Food[], date: string) {
  const todayKey = today();
  const days = getWeekDays(date).map((day) => {
    const key = toDateKey(day);
    return {
      key,
      label: day.toLocaleDateString('en', { weekday: 'short' }),
      fullDate: day.toLocaleDateString('en', { dateStyle: 'full' }),
      future: key > todayKey,
      entries: 0,
      calories: 0,
      protein: 0,
      carbs: 0,
      fat: 0,
    };
  });

  const byDate = new Map(days.map((day) => [day.key, day]));
  for (const food of foods) {
    const day = byDate.get(food.date);
    if (!day || day.future) continue;
    day.entries++;
    day.calories += food.calories;
    day.protein += food.protein;
    day.carbs += food.carbs;
    day.fat += food.fat;
  }

  const elapsed = days.filter((day) => !day.future);
  const logged = elapsed.filter((day) => day.entries > 0);
  const average = (key: 'calories' | 'protein' | 'carbs' | 'fat') =>
    logged.length ? logged.reduce((sum, day) => sum + day[key], 0) / logged.length : 0;

  return {
    days,
    defaultDay:
      days.find((day) => day.key === todayKey) ??
      logged[logged.length - 1] ??
      elapsed[elapsed.length - 1],
    entries: logged.reduce((sum, day) => sum + day.entries, 0),
    count: logged.length,
    elapsed: elapsed.length,
    averageCalories: average('calories'),
    averageProtein: average('protein'),
    averageCarbs: average('carbs'),
    averageFat: average('fat'),
  };
}

export type WeekSummary = ReturnType<typeof summarizeWeek>;

function StatsPanel({
  foods,
  target,
  date,
  setDate,
  week,
}: {
  foods: Food[];
  target: number;
  date: string;
  setDate: (date: string) => void;
  week: WeekSummary;
}) {
  return (
    <div className="card stats-panel">
      <div className="settings-title">
        <div>
          <h2>Nutrition Balance</h2>
          <p className="muted">
            {week.entries} food {week.entries === 1 ? 'entry' : 'entries'} logged
          </p>
        </div>
        <BarChart3 size={19} />
      </div>

      <DateNav date={date} setDate={setDate} foods={foods} calorieGoal={target} mode="week" />

      <div className="stats-metrics">
        <div>
          <span>DAILY AVG. ON LOGGED DAYS</span>
          <b>
            {week.count ? fmt(week.averageCalories) : '—'} <small>kcal</small>
          </b>
        </div>
        <div>
          <span>DAYS LOGGED</span>
          <b>
            {week.count} <small>/ {week.elapsed}</small>
          </b>
        </div>
      </div>

      <BalanceChart key={week.days[0].key} week={week} target={target} />
    </div>
  );
}

function BalanceChart({ week, target }: { week: WeekSummary; target: number }) {
  const [selection, setSelection] = useState('');
  const selected = week.days.find((day) => day.key === selection && !day.future) ?? week.defaultDay;
  const scale = Math.max(1, target, ...week.days.map((day) => day.calories)) * 1.15;
  const describe = (day: WeekSummary['days'][number]) => {
    if (day.future) return 'Future date';
    if (!day.entries) return 'No food logged';
    const difference = day.calories - target;
    const status =
      target <= 0
        ? 'No target set'
        : difference === 0
          ? 'At target'
          : `${fmt(Math.abs(difference))} kcal ${difference > 0 ? 'above' : 'below'} target`;
    return `${fmt(day.calories)} kcal · ${status}`;
  };

  return (
    <div className="balance-chart">
      <div className="balance-key">
        {target > 0 ? `Daily target · ${fmt(target)} kcal` : 'No target set'}
      </div>
      <div
        className="weekly-bars"
        role="group"
        aria-label="Daily calories. Select a day for details."
      >
        {week.days.map((day) => {
          const status = !day.entries
            ? 'empty'
            : target <= 0 || day.calories < target
              ? 'below'
              : day.calories === target
                ? 'at'
                : 'above';
          return (
            <button
              key={day.key}
              type="button"
              disabled={day.future}
              aria-pressed={day === selected}
              aria-label={`${day.fullDate}, ${describe(day)}`}
              onClick={() => setSelection(day.key)}
            >
              <span className={`weekly-bar-track ${status}`}>
                {!day.future && <i style={{ height: `${(day.calories / scale) * 100}%` }} />}
              </span>
              <span>{day.label}</span>
            </button>
          );
        })}
        {target > 0 && (
          <div className="balance-guide" aria-hidden="true">
            <i style={{ bottom: `${(target / scale) * 100}%` }} />
          </div>
        )}
      </div>
      <ul className="balance-legend" aria-label="Calorie status">
        <li className="below">Below</li>
        <li className="at">Reached</li>
        <li className="above">Above</li>
        <li className="empty-day">No logs</li>
      </ul>
      <div className="balance-details" role="status" aria-atomic="true">
        {selected && (
          <>
            <strong>{selected.fullDate}</strong>
            {describe(selected)}
          </>
        )}
      </div>
    </div>
  );
}

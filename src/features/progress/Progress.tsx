import { progressMessage } from '../../utils/karyMessages';
import './Progress.css';
import { useLayoutEffect, useRef, useState } from 'react';
import { BarChart3, ChevronLeft, ChevronRight, Target, Weight } from 'lucide-react';
import type { Dispatch, SetStateAction } from 'react';
import type { AppState } from '../../types/app';
import type { Food } from '../../types/food';
import { safeNumber, fmt } from '../../utils/number';
import { today, getWeekDays, toDateKey, formatWeekRange } from '../../utils/date';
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
  const [period, setPeriod] = useState<Period>('week');
  const [date, setDate] = useState(today);
  const [selection, setSelection] = useState('');
  const [weight, setWeight] = useState(String(data.profile.weight));
  const summary = summarizePeriod(data.foods, date, period);
  const selected =
    summary.days.find((day) => day.key === selection && !day.future) ?? summary.defaultDay;

  const navigate = (next: string) => {
    setDate(next > today() ? today() : next);
    setSelection('');
  };

  const switchPeriod = (next: Period) => {
    if (period === next) return;
    setDate(selected.key);
    setSelection(selected.key);
    setPeriod(next);
  };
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
        message={progressMessage(summary, summary.days[summary.days.length - 1].key < today())}
      />

      <StatsPanel
        summary={summary}
        selected={selected}
        onSelect={setSelection}
        onPeriod={switchPeriod}
        foods={data.foods}
        target={data.profile.calories}
        date={date}
        setDate={navigate}
      />
      <WeeklyInsights summary={summary} />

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

type Period = 'week' | 'month';

function monthStart(date: string, offset = 0) {
  const start = new Date(date + 'T12:00:00');
  start.setMonth(start.getMonth() + offset, 1);
  return start;
}

function monthDays(date: string) {
  const start = monthStart(date);
  const year = start.getFullYear();
  const month = start.getMonth();
  const length = new Date(year, month + 1, 0).getDate();
  return Array.from({ length }, (_, index) => new Date(year, month, index + 1, 12));
}

function summarizePeriod(foods: Food[], date: string, period: Period) {
  const todayKey = today();
  const dates = period === 'week' ? getWeekDays(date) : monthDays(date);
  const days = dates.map((day) => {
    const key = toDateKey(day);
    return {
      key,
      label:
        period === 'month'
          ? String(day.getDate())
          : day.toLocaleDateString('en', { weekday: 'short' }),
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
    period,
    label:
      period === 'week'
        ? formatWeekRange(date)
        : dates[0].toLocaleDateString('en', { month: 'long', year: 'numeric' }),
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

export type PeriodSummary = ReturnType<typeof summarizePeriod>;

type ChartProps = {
  summary: PeriodSummary;
  selected: PeriodSummary['days'][number];
  target: number;
  onSelect: (day: string) => void;
};

function StatsPanel({
  foods,
  target,
  date,
  setDate,
  summary,
  selected,
  onSelect,
  onPeriod,
}: ChartProps & {
  foods: Food[];
  onPeriod: (period: Period) => void;
  date: string;
  setDate: (date: string) => void;
}) {
  return (
    <div className="card stats-panel">
      <div className="settings-title">
        <div>
          <h2>Nutrition Balance</h2>
          <p className="muted">
            {summary.entries} food {summary.entries === 1 ? 'entry' : 'entries'} logged
          </p>
        </div>
        <BarChart3 size={19} />
      </div>

      <div className="period-toggle" role="group" aria-label="Nutrition period">
        {(['week', 'month'] as const).map((value) => (
          <button
            type="button"
            key={value}
            aria-pressed={summary.period === value}
            onClick={() => onPeriod(value)}
          >
            {value === 'week' ? 'Weekly' : 'Monthly'}
          </button>
        ))}
      </div>

      {summary.period === 'week' ? (
        <DateNav date={date} setDate={setDate} foods={foods} calorieGoal={target} mode="week" />
      ) : (
        <div className="week-calendar-head" role="group" aria-label="Monthly nutrition calendar">
          <strong aria-live="polite">{summary.label}</strong>
          <div className="week-calendar-controls">
            <button
              type="button"
              aria-label="Previous month"
              onClick={() => setDate(toDateKey(monthStart(date, -1)))}
            >
              <ChevronLeft size={18} />
            </button>
            <button type="button" onClick={() => setDate(today())}>
              This month
            </button>
            <button
              type="button"
              aria-label="Next month"
              disabled={toDateKey(monthStart(date, 1)) > today()}
              onClick={() => setDate(toDateKey(monthStart(date, 1)))}
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      )}

      <div className="stats-metrics">
        <div>
          <span>DAILY AVG. ON LOGGED DAYS</span>
          <b>
            {summary.count ? fmt(summary.averageCalories) : '—'} <small>kcal</small>
          </b>
        </div>
        <div>
          <span>DAYS LOGGED</span>
          <b>
            {summary.count} <small>/ {summary.elapsed}</small>
          </b>
        </div>
      </div>

      <BalanceChart summary={summary} selected={selected} onSelect={onSelect} target={target} />
    </div>
  );
}

function BalanceChart({ summary, target, selected, onSelect }: ChartProps) {
  const monthly = summary.period === 'month';
  const viewport = useRef<HTMLDivElement>(null);
  const active = useRef<HTMLButtonElement>(null);
  const [overflow, setOverflow] = useState(false);

  useLayoutEffect(() => {
    const container = viewport.current;
    const bar = active.current;
    if (!monthly || !container || !bar) return;
    const reveal = () => {
      setOverflow(container.scrollWidth > container.clientWidth);
      const left = bar.offsetLeft;
      const right = left + bar.offsetWidth;
      if (left < container.scrollLeft || right > container.scrollLeft + container.clientWidth) {
        container.scrollLeft = left - (container.clientWidth - bar.offsetWidth) / 2;
      }
    };
    reveal();
    const observer = new ResizeObserver(reveal);
    observer.observe(container);
    return () => observer.disconnect();
  }, [monthly, selected.key]);

  const scale = Math.max(1, target, ...summary.days.map((day) => day.calories)) * 1.15;
  const describe = (day: PeriodSummary['days'][number]) => {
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
      <div ref={viewport} className={monthly ? 'monthly-viewport' : undefined}>
        <div
          className="weekly-bars"
          style={
            monthly
              ? {
                  minWidth: summary.days.length * 36,
                  gridTemplateColumns: `repeat(${summary.days.length}, minmax(0, 1fr))`,
                }
              : undefined
          }
          role="group"
          aria-label="Daily calories. Select a day for details."
        >
          {summary.days.map((day) => {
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
                ref={day === selected ? active : undefined}
                onClick={() => onSelect(day.key)}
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
      </div>
      {monthly && overflow && (
        <p className="period-scroll-hint">Scroll horizontally to see more days</p>
      )}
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

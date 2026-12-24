import { useState } from 'react';
import { BarChart3, Target, Weight } from 'lucide-react';
import type { Dispatch, SetStateAction } from 'react';
import type { AppState } from '../../types/app';
import type { Food } from '../../types/food';
import { safeNumber, fmt } from '../../utils/number';
import { today } from '../../utils/date';
import { WeeklyInsights } from './WeeklyInsights';
import { PageHeader } from '../../components/ui/PageHeader';
import './Progress.css';

export function Progress({
  data,
  setData,
}: {
  data: AppState;
  setData: Dispatch<SetStateAction<AppState>>;
}) {
  const [weight, setWeight] = useState(String(data.profile.weight));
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

      <StatsPanel foods={data.foods} target={data.profile.calories} />
      <WeeklyInsights foods={data.foods} target={data.profile.calories} />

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

function StatsPanel({ foods, target }: { foods: Food[]; target: number }) {
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));

    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

    const kcal = foods.filter((f) => f.date === key).reduce((a, f) => a + f.calories, 0);

    return {
      key,
      label: d.toLocaleDateString('en', { weekday: 'short' }),
      kcal,
      over: kcal > target,
    };
  });

  const max = Math.max(1, ...days.map((d) => d.kcal));
  const weekKeys = new Set(days.map((day) => day.key));
  const weeklyFoods = foods.filter((food) => weekKeys.has(food.date));
  const logged = weeklyFoods.length;
  const loggedDays = days.filter((day) => day.kcal > 0).length;

  const average = loggedDays
    ? Math.round(days.reduce((sum, day) => sum + day.kcal, 0) / loggedDays)
    : 0;

  return (
    <div className="card stats-panel">
      <div className="settings-title">
        <div>
          <h2>Nutrition statistics</h2>
          <p className="muted">Your last 7 days of logged calories.</p>
        </div>
        <BarChart3 size={19} />
      </div>

      <div className="stats-metrics">
        <div>
          <span>LOGGED ENTRIES</span>
          <b>{logged}</b>
        </div>

        <div>
          <span>DAILY AVG. ON LOGGED DAYS</span>
          <b>
            {fmt(average)} <small>kcal</small>
          </b>
        </div>
      </div>

      <div className="weekly-bars">
        {days.map((d) => (
          <div key={d.key}>
            <div className={`weekly-bar-track ${d.over ? 'over-goal' : ''}`}>
              <i style={{ height: `${Math.max(3, (d.kcal / max) * 100)}%` }} />
            </div>
            <b>{d.kcal ? fmt(d.kcal) : '—'}</b>
            <span>{d.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

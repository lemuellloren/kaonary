import { Flame, Plus, Settings, Trash2, Utensils } from 'lucide-react';
import type { CSSProperties } from 'react';
import type { Food } from '../../../types/food';
import { fmt, fmtDecimal } from '../../../utils/number';
import './DashboardParts.css';

type Nutrition = Pick<Food, 'calories' | 'protein' | 'carbs' | 'fat'>;

const progressFor = (value: number, goal: number) =>
  goal > 0 ? Math.min(100, Math.max(0, (value / goal) * 100)) : 0;

export function TrackingOverview({
  value,
  goal,
  unit,
}: {
  value: number;
  goal: number;
  unit: string;
}) {
  const overGoal = value > goal;
  const hasGoal = goal > 0;

  return (
    <div className="tracking-overview">
      <div
        className="tracking-ring"
        style={{ '--tracking-progress': `${progressFor(value, goal)}%` } as CSSProperties}
      >
        <div className="tracking-ring-content">
          <strong>{fmt(hasGoal ? Math.abs(goal - value) : value)}</strong>
          <small>
            {unit} {hasGoal ? (overGoal ? 'over goal' : 'left') : 'logged'}
          </small>
        </div>
      </div>

      <dl className="tracking-metrics">
        <div>
          <dt>Logged</dt>
          <dd>
            {fmt(value)} <small>{unit}</small>
          </dd>
        </div>
        <div>
          <dt>Daily goal</dt>
          <dd>
            {hasGoal ? fmt(goal) : '—'} {hasGoal && <small>{unit}</small>}
          </dd>
        </div>
      </dl>
    </div>
  );
}

export function NutritionSummary({ totals, targets }: { totals: Nutrition; targets: Nutrition }) {
  const status =
    targets.calories > 0
      ? totals.calories > targets.calories
        ? ' is-over-goal'
        : totals.calories === targets.calories
          ? ' is-goal-reached'
          : ''
      : '';

  const macros = [
    { label: 'Protein', key: 'protein', color: 'var(--nutrition-protein)' },
    { label: 'Carbs', key: 'carbs', color: 'var(--nutrition-carbs)' },
    { label: 'Fat', key: 'fat', color: 'var(--nutrition-fat)' },
  ] as const;

  return (
    <section
      className={`card tracking-summary nutrition-summary${status}`}
      aria-label="Daily nutrition"
    >
      <div className="tracking-heading">
        <h2>
          <Flame size={19} aria-hidden="true" /> Calories
        </h2>
      </div>

      <TrackingOverview value={totals.calories} goal={targets.calories} unit="kcal" />

      <div className="nutrition-macros">
        {macros.map(({ label, key, color }) => (
          <div
            key={key}
            className="nutrition-macro"
            style={{ '--macro-color': color } as CSSProperties}
          >
            <span className="nutrition-macro-label">{label}</span>
            <div className="nutrition-macro-values">
              <strong>{fmtDecimal(totals[key])}</strong>
              <small>{targets[key] > 0 ? `/ ${fmtDecimal(targets[key])}g` : 'g'}</small>
            </div>
            <div className="nutrition-macro-track" aria-hidden="true">
              <i style={{ width: `${progressFor(totals[key], targets[key])}%` }} />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export function FoodList({
  foods,
  onEdit,
  onDelete,
}: {
  foods: Food[];
  onEdit: (f: Food) => void;
  onDelete: (id: string) => void;
}) {
  if (!foods.length)
    return (
      <div className="empty card">
        <div className="empty-icon">
          <Utensils size={22} />
        </div>
        <h3>No meals logged yet</h3>
        <p className="muted">Add your first food entry to start tracking your day.</p>
      </div>
    );

  return (
    <div className="food-list">
      {foods.map((f) => (
        <div className="food-row card" key={f.id}>
          <div className="food-icon">
            <Utensils size={17} />
          </div>
          <div className="food-info">
            <b>{f.name}</b>
            <span>
              {f.meal} · P {fmtDecimal(f.protein)}g · C {fmtDecimal(f.carbs)}g · F{' '}
              {fmtDecimal(f.fat)}g
            </span>
          </div>
          <strong className="food-kcal">
            {fmt(f.calories)} <small>kcal</small>
          </strong>
          <button className="icon-btn" onClick={() => onEdit(f)} aria-label="Edit food">
            <Settings size={16} />
          </button>
          <button
            className="icon-btn danger"
            onClick={() => onDelete(f.id)}
            aria-label="Delete food"
          >
            <Trash2 size={16} />
          </button>
        </div>
      ))}
    </div>
  );
}

export function RecentFoods({ foods, onAdd }: { foods: Food[]; onAdd: (f: Food) => void }) {
  const recent = Array.from(
    new Map(
      [...foods]
        .sort((a, b) => b.date.localeCompare(a.date))
        .map((f) => [`${f.name.toLowerCase()}|${f.calories}|${f.protein}|${f.carbs}|${f.fat}`, f]),
    ).values(),
  ).slice(0, 5);

  if (!recent.length)
    return <p className="muted">Foods you log will appear here for quick repeat.</p>;

  return (
    <div className="food-list">
      {recent.map((f) => (
        <div className="food-row card" key={f.id}>
          <div className="food-icon">
            <Utensils size={17} />
          </div>
          <div className="food-info">
            <b>{f.name}</b>
            <span>
              {fmt(f.calories)} kcal · P {fmtDecimal(f.protein)}g · C {fmtDecimal(f.carbs)}g · F{' '}
              {fmtDecimal(f.fat)}g
            </span>
          </div>
          <button className="quick-add-btn" onClick={() => onAdd(f)}>
            <Plus size={15} /> Add
          </button>
        </div>
      ))}
    </div>
  );
}

import {
  Apple,
  ChevronDown,
  Coffee,
  Flame,
  Moon,
  Plus,
  Settings,
  Share2,
  Sun,
  Trash2,
  Utensils,
} from 'lucide-react';
import { useState, type CSSProperties } from 'react';
import type { Food, Meal } from '../../../types/food';
import { fmt, fmtDecimal } from '../../../utils/number';
import './DashboardParts.css';

type Nutrition = Pick<Food, 'calories' | 'protein' | 'carbs' | 'fat'>;

const progressFor = (value: number, goal: number) =>
  goal > 0 ? Math.min(100, Math.max(0, (value / goal) * 100)) : 0;

// Same local geometry as the Canvas nutrition export.
const radius = 114;
const arc = (x: number, y: number) =>
  `M ${-radius} 0 A ${radius} ${radius} 0 0 1 ${x} ${y}`;

function CalorieGauge({ value, goal }: { value: number; goal: number }) {
  const hasGoal = goal > 0;
  const amount = fmt(hasGoal ? Math.abs(goal - value) : value);
  const label = !hasGoal
    ? 'kcal logged'
    : value === goal
      ? 'Goal reached'
      : value > goal
        ? 'kcal over goal'
        : 'kcal remaining';
  const percentage = hasGoal ? `${fmtDecimal((value / goal) * 100)}% of daily goal` : 'No goal set';
  const angle = Math.PI * (progressFor(value, goal) / 100);
  const x = -radius * Math.cos(angle);
  const y = -radius * Math.sin(angle);

  return (
    <>
      <div className="calorie-gauge" role="img" aria-label={`${amount} ${label}, ${percentage}`}>
        <div className="calorie-dial">
          <svg viewBox="0 0 260 146" aria-hidden="true">
            <g transform="translate(130 130)" strokeWidth="12" strokeLinecap="round">
              <path d={arc(radius, 0)} fill="none" stroke="var(--tracking-track)" />
              {angle > 0 && (
                <>
                  <path d={arc(x, y)} fill="none" stroke="currentColor" />
                  <circle cx={x} cy={y} r="14" opacity="0.2" />
                  <circle cx={x} cy={y} r="8" />
                  <circle cx={x} cy={y} r="3" fill="var(--surface-card)" />
                </>
              )}
            </g>
          </svg>
          <div className="calorie-readout">
            <Flame size={20} aria-hidden="true" />
            <strong style={{ fontSize: `min(15cqi, ${96 / amount.length}cqi)` }}>{amount}</strong>
            <span>{label}</span>
          </div>
        </div>
        <div className="calorie-percent">{percentage}</div>
      </div>

      <dl className="tracking-metrics">
        <div>
          <dt>Calories logged</dt>
          <dd>
            {fmt(value)} <small>kcal</small>
          </dd>
        </div>
        <div>
          <dt>Daily goal</dt>
          <dd>
            {hasGoal ? fmt(goal) : '—'} {hasGoal && <small>kcal</small>}
          </dd>
        </div>
      </dl>
    </>
  );
}

export function NutritionSummary({
  totals,
  targets,
  onEditTargets,
  onShare,
}: {
  totals: Nutrition;
  targets: Nutrition;
  onEditTargets: () => void;
  onShare: () => void;
}) {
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
        <div className="nutrition-actions">
          <button
            type="button"
            className="icon-btn"
            aria-label="Share nutrition"
            title="Share nutrition"
            aria-haspopup="dialog"
            onClick={onShare}
          >
            <Share2 size={17} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="icon-btn edit-targets"
            aria-label="Edit nutrition targets"
            aria-haspopup="dialog"
            title="Edit nutrition targets"
            onClick={onEditTargets}
          >
            <Settings size={17} aria-hidden="true" />
          </button>
        </div>
      </div>

      <CalorieGauge value={totals.calories} goal={targets.calories} />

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
              {targets[key] > 0 && totals[key] > 0 && (
                <i style={{ width: `${progressFor(totals[key], targets[key])}%` }} />
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

type FoodListProps = {
  foods: Food[];
  onEdit: (f: Food) => void;
  onDelete: (id: string) => void;
};

const meals = [
  { meal: 'Breakfast', icon: Coffee },
  { meal: 'Lunch', icon: Sun },
  { meal: 'Dinner', icon: Moon },
  { meal: 'Snack', icon: Apple },
] as const;

export function GroupedFoodList({
  foods,
  onAdd,
  onEdit,
  onDelete,
  search,
}: FoodListProps & {
  onAdd: (meal: Meal) => void;
  search?: { query: string; onClear: () => void };
}) {
  const [expanded, setExpanded] = useState<Partial<Record<Meal, boolean>>>({});

  const query = search?.query.trim().toLowerCase();
  const matches = query ? foods.filter((food) => food.name.toLowerCase().includes(query)) : foods;

  if (search && query && !matches.length) {
    return (
      <div className="fuel-no-results card">
        <p role="status">No matching foods found.</p>
        <button type="button" className="primary small" onClick={search.onClear}>
          Clear search
        </button>
      </div>
    );
  }

  return (
    <div className="fuel-groups">
      {meals.map(({ meal, icon: Icon }) => {
        const entries = foods.filter((food) => food.meal === meal);
        const visible = query ? matches.filter((food) => food.meal === meal) : entries;
        if (query && !visible.length) return null;

        const calories = entries.reduce((sum, food) => sum + food.calories, 0);
        const label = meal === 'Snack' ? 'Snacks' : meal;
        const open = !!query || (entries.length > 0 && !!expanded[meal]);

        return (
          <div className="fuel-group card" key={meal}>
            <button
              type="button"
              className="fuel-toggle"
              disabled={!entries.length || !!query}
              aria-expanded={open}
              onClick={() => setExpanded((prev) => ({ ...prev, [meal]: !prev[meal] }))}
            >
              <span className="food-icon">
                <Icon size={18} aria-hidden="true" />
              </span>
              <span className="fuel-label">
                <strong>{label}</strong>
                <small>
                  {query && `${visible.length} of `}
                  {entries.length
                    ? `${entries.length} ${entries.length === 1 ? 'entry' : 'entries'}`
                    : 'Nothing logged yet'}
                </small>
              </span>
              <strong className={calories ? 'fuel-total has-calories' : 'fuel-total'}>
                {fmt(calories)} <small>kcal</small>
              </strong>
              <ChevronDown className="fuel-chevron" size={18} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="fuel-add"
              aria-label={`Add food to ${label}`}
              onClick={() => onAdd(meal)}
            >
              <Plus size={18} aria-hidden="true" />
            </button>
            {open && <FoodList foods={visible} onEdit={onEdit} onDelete={onDelete} />}
          </div>
        );
      })}
    </div>
  );
}

export function FoodList({ foods, onEdit, onDelete }: FoodListProps) {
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
            {fmtDecimal(f.calories)} <small>kcal</small>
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
              {fmtDecimal(f.calories)} kcal · P {fmtDecimal(f.protein)}g · C {fmtDecimal(f.carbs)}g
              · F {fmtDecimal(f.fat)}g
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

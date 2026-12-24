import { Plus, Settings, Trash2, Utensils } from 'lucide-react';
import type { Food } from '../../../types/food';
import { fmt, fmtDecimal } from '../../../utils/number';
import './DashboardParts.css';

const macroColors: Record<string, string> = {
  protein: 'var(--nutrition-protein)',
  carbs: 'var(--nutrition-carbs)',
  fat: 'var(--nutrition-fat)',
};

export function MacroCard({
  label,
  value,
  target,
  unit,
}: {
  label: string;
  value: number;
  target: number;
  unit: string;
}) {
  const pct = Math.min(100, Math.round((value / Math.max(1, target)) * 100));
  const color = macroColors[label.toLowerCase()] ?? 'var(--brand-lime)';

  return (
    <div className="card macro-card">
      <span>{label.toUpperCase()}</span>
      <strong>
        {fmtDecimal(value)}
        <small>
          {' '}
          / {fmt(target)}
          {unit}
        </small>
      </strong>
      <div className="bar">
        <i style={{ width: `${pct}%`, backgroundColor: color }} />
      </div>
      <small className="macro-foot">{pct}% of daily goal</small>
    </div>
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

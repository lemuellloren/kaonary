import { ArrowRight, Droplets, Plus } from 'lucide-react';
import type { CSSProperties } from 'react';
import type { WaterEntry } from '../../../types/app';
import { fmt } from '../../../utils/number';
import './WaterSummary.css';

type Props = {
  goal: number;
  entries: WaterEntry[];
  onAdd: (amount: number) => void;
  onOpen: () => void;
};

export function WaterSummary({ goal, entries, onAdd, onOpen }: Props) {
  const total = entries.reduce((sum, entry) => sum + entry.amount, 0);
  const safeGoal = Math.max(1, goal);
  const actualProgress = Math.round((total / safeGoal) * 100);
  const progress = Math.min(100, actualProgress);
  const remaining = Math.max(0, goal - total);
  const exceeded = total > goal;
  const completed = total === goal;

  const statusText = exceeded
    ? `${fmt(total - goal)} mL over your goal`
    : completed
      ? 'Daily hydration goal reached.'
      : `${fmt(remaining)} mL left to reach your goal`;

  return (
    <section className="water-summary card">
      <div className="water-summary-top">
        <div className="water-summary-heading">
          <div className="water-summary-icon">
            <Droplets size={20} />
          </div>
          <div>
            <span className="eyebrow">DAILY HYDRATION</span>
            <h2>Water intake</h2>
          </div>
        </div>

        <button className="text-action" onClick={onOpen}>
          Full tracker <ArrowRight size={14} />
        </button>
      </div>

      <div className="water-summary-main">
        <div className="water-summary-info">
          <div className="water-summary-total">
            {fmt(total)}
            <span>mL</span>
          </div>

          <p className="muted">{statusText}</p>

          <div className="water-summary-progress">
            <div className="water-summary-progress-track">
              <div className="water-summary-progress-fill" style={{ width: `${progress}%` }} />
            </div>
            <div className="water-summary-progress-label">
              <span>{actualProgress}% completed</span>
              <span>{fmt(goal)} mL goal</span>
            </div>
          </div>
        </div>

        <div
          className="water-summary-ring"
          style={{ '--water-progress': `${progress}%` } as CSSProperties}
        >
          <div className="water-summary-ring-inner">
            <strong>{actualProgress}%</strong>
            <small>completed</small>
          </div>
        </div>
      </div>
      <div className="water-summary-actions">
        <button className="secondary" onClick={() => onAdd(250)}>
          <Plus size={15} />
          250 mL
        </button>

        <button className="secondary" onClick={() => onAdd(500)}>
          <Plus size={15} />
          500 mL
        </button>
      </div>
    </section>
  );
}

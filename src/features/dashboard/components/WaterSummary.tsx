import { ArrowRight, Droplets, Plus, Undo2 } from 'lucide-react';
import type { WaterEntry } from '../../../types/app';
import { fmt, fmtDecimal } from '../../../utils/number';
import './WaterSummary.css';

const dropletCount = 8;
const dropletPath = 'M12 0C10 5 0 13 0 20a12 12 0 0 0 24 0C24 13 14 5 12 0Z';

type Props = {
  goal: number;
  entries: WaterEntry[];
  onAdd: (amount: number) => void;
  onUndo: () => void;
  onOpen: () => void;
};

export function WaterSummary({ goal, entries, onAdd, onUndo, onOpen }: Props) {
  const total = entries.reduce((sum, entry) => sum + entry.amount, 0);
  const ratio = goal > 0 ? total / goal : 0;
  const percentage = fmtDecimal(ratio * 100);
  const filled = Math.min(1, ratio) * dropletCount;
  const remaining = Math.max(0, goal - total);

  return (
    <section className="card tracking-summary water-summary" aria-label="Daily hydration">
      <div className="tracking-heading">
        <h2>
          <Droplets size={19} aria-hidden="true" /> Water intake
        </h2>
        <strong className="hydration-percent">{percentage}%</strong>
      </div>

      <div
        className="hydration-progress"
        role="img"
        aria-label={`Water intake: ${fmt(total)} mL of ${fmt(goal)} mL daily goal (${percentage}%)`}
      >
        <div className="hydration-amount">
          <strong>{fmt(total)} mL</strong>
          <span>/ {fmt(goal)} mL</span>
        </div>
        <div className="hydration-drops" aria-hidden="true">
          {Array.from({ length: dropletCount }, (_, index) => {
            const fill = Math.min(1, Math.max(0, filled - index));
            return (
              <svg key={index} viewBox="0 0 24 32" aria-hidden="true">
                <path d={dropletPath} fill="var(--tracking-track)" />
                <path
                  d={dropletPath}
                  fill="var(--tracking-accent)"
                  style={{ clipPath: `inset(${(1 - fill) * 100}% 0 0)` }}
                />
              </svg>
            );
          })}
        </div>
      </div>

      <div className="hydration-status">
        <span role="status">
          {ratio >= 1 ? 'Daily goal reached!' : `${fmt(remaining)} mL remaining`}
        </span>
        <button className="text-action" onClick={onOpen}>
          Full tracker <ArrowRight size={14} />
        </button>
      </div>

      <div className="water-summary-actions">
        <button onClick={() => onAdd(250)}>
          <Plus size={15} /> 250 mL
        </button>
        <button onClick={() => onAdd(500)}>
          <Plus size={15} /> 500 mL
        </button>
        <button
          type="button"
          className="water-summary-undo"
          onClick={onUndo}
          disabled={!entries.length}
          aria-label="Undo last water intake"
          title="Undo last water intake"
        >
          <Undo2 size={16} aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}

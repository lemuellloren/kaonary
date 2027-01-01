import { ArrowRight, Droplets, Plus, Undo2 } from 'lucide-react';
import type { WaterEntry } from '../../../types/app';
import { fmt, fmtDecimal } from '../../../utils/number';
import { WaterCapsules } from '../../water/WaterCapsules';
import './WaterSummary.css';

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
        <WaterCapsules ratio={ratio} />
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

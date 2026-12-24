import { ArrowRight, Droplets, Plus } from 'lucide-react';
import type { WaterEntry } from '../../../types/app';
import { TrackingOverview } from './DashboardParts';
import './WaterSummary.css';

type Props = {
  goal: number;
  entries: WaterEntry[];
  onAdd: (amount: number) => void;
  onOpen: () => void;
};

export function WaterSummary({ goal, entries, onAdd, onOpen }: Props) {
  const total = entries.reduce((sum, entry) => sum + entry.amount, 0);

  return (
    <section className="card tracking-summary water-summary" aria-label="Daily hydration">
      <div className="tracking-heading">
        <h2>
          <Droplets size={19} aria-hidden="true" /> Water intake
        </h2>
        <button className="text-action" onClick={onOpen}>
          Full tracker <ArrowRight size={14} />
        </button>
      </div>

      <TrackingOverview value={total} goal={goal} unit="mL" />

      <div className="water-summary-actions">
        <button onClick={() => onAdd(250)}>
          <Plus size={15} /> 250 mL
        </button>
        <button onClick={() => onAdd(500)}>
          <Plus size={15} /> 500 mL
        </button>
      </div>
    </section>
  );
}

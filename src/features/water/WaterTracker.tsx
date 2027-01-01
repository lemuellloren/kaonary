import { useEffect, useState } from 'react';
import { Droplets, Plus, Settings2, Trash2 } from 'lucide-react';
import type { WaterEntry } from '../../types/app';
import { fmt, fmtDecimal } from '../../utils/number';
import { WaterCapsules } from './WaterCapsules';
import './water.css';

type Props = {
  date: string;
  goal: number;
  entries: WaterEntry[];
  onAdd: (amount: number) => void;
  onDelete: (id: string) => void;
  onGoalChange: (goal: number) => void;
};

const QUICK_AMOUNTS = [250, 350, 500];

export function WaterTracker({ date, goal, entries, onAdd, onDelete, onGoalChange }: Props) {
  const [amount, setAmount] = useState('');
  const [goalInput, setGoalInput] = useState(String(goal));
  const [editingGoal, setEditingGoal] = useState(false);

  useEffect(() => {
    setGoalInput(String(goal));
  }, [goal]);

  const total = entries.reduce((sum, entry) => sum + entry.amount, 0);
  const ratio = goal > 0 ? total / goal : 0;
  const percentage = fmtDecimal(ratio * 100);
  const remaining = Math.max(0, goal - total);

  const handleAdd = (value: number) => {
    if (!Number.isInteger(value) || value < 1 || value > 5000) return;

    onAdd(value);
    setAmount('');
  };

  const handleCustomAdd = () => {
    const value = Number(amount);

    if (!Number.isInteger(value) || value < 1 || value > 5000) return;

    handleAdd(value);
  };

  const handleGoalSave = () => {
    const value = Number(goalInput);

    if (!Number.isInteger(value) || value < 250 || value > 10000) return;

    onGoalChange(value);
    setEditingGoal(false);
  };

  const sortedEntries = [...entries].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return (
    <div className="water-page">
      <section className="card water-progress-card">
        <div className="card-top">
          <span>WATER INTAKE</span>
          <Droplets size={18} />
        </div>

        <div className="water-progress-summary">
          <div>
            <h2>
              {fmt(total)} <small>mL</small>
            </h2>
            <p className="muted">of {fmt(goal)} mL daily goal</p>
          </div>

          <strong className="water-percentage">{percentage}%</strong>
        </div>

        <div
          role="progressbar"
          aria-valuenow={Math.min(100, ratio * 100)}
          aria-valuetext={`${fmt(total)} mL of ${fmt(goal)} mL (${percentage}%)`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Daily water intake progress"
        >
          <WaterCapsules ratio={ratio} />
        </div>

        <div className="water-progress-footer">
          <span className="muted">
            {remaining > 0 ? `${fmt(remaining)} mL remaining` : 'Daily goal reached!'}
          </span>

          <button
            className="water-goal-toggle"
            onClick={() => setEditingGoal((current) => !current)}
          >
            <Settings2 size={14} />
            Goal
          </button>
        </div>

        {editingGoal && (
          <div className="water-goal-editor">
            <input
              type="number"
              min="250"
              max="10000"
              step="50"
              value={goalInput}
              onChange={(event) => setGoalInput(event.target.value)}
              aria-label="Daily water goal in milliliters"
            />

            <span className="muted">mL / day</span>

            <button
              className="primary"
              onClick={handleGoalSave}
              disabled={
                !Number.isInteger(Number(goalInput)) ||
                Number(goalInput) < 250 ||
                Number(goalInput) > 10000 ||
                Number(goalInput) === goal
              }
            >
              Save
            </button>
          </div>
        )}
      </section>

      <section className="card water-add-card">
        <div className="card-top">
          <span>QUICK ADD</span>
          <Plus size={17} />
        </div>

        <div className="water-quick-actions">
          {QUICK_AMOUNTS.map((value) => (
            <button
              key={value}
              className="secondary water-quick-btn"
              onClick={() => handleAdd(value)}
            >
              +{value} mL
            </button>
          ))}
        </div>

        <div className="water-custom-input">
          <input
            type="number"
            min="1"
            max="5000"
            step="1"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') handleCustomAdd();
            }}
            placeholder="Custom amount (mL)"
            aria-label="Custom water amount in milliliters"
          />

          <button
            className="primary"
            onClick={handleCustomAdd}
            disabled={
              !Number.isInteger(Number(amount)) || Number(amount) < 1 || Number(amount) > 5000
            }
          >
            <Plus size={16} />
            Add
          </button>
        </div>
      </section>

      <section className="water-history-section">
        <div className="section-head">
          <div>
            <p className="eyebrow">YOUR HYDRATION</p>
            <h2>Intake history</h2>
          </div>

          <span className="muted">{entries.length} entries</span>
        </div>

        {sortedEntries.length === 0 ? (
          <div className="card water-empty">
            <Droplets size={24} />
            <strong>No water logged yet</strong>
            <p className="muted">Your water intake will appear here.</p>
          </div>
        ) : (
          <div className="water-history-list">
            {sortedEntries.map((entry) => (
              <div className="water-history-item" key={entry.id}>
                <div className="water-history-icon">
                  <Droplets size={18} />
                </div>

                <div className="water-history-details">
                  <strong>{fmt(entry.amount)} mL</strong>
                  <small className="muted">
                    {new Date(entry.createdAt).toLocaleTimeString([], {
                      hour: 'numeric',
                      minute: '2-digit',
                    })}
                  </small>
                </div>

                <button
                  className="icon-btn water-delete-btn"
                  onClick={() => onDelete(entry.id)}
                  aria-label={`Delete ${entry.amount} mL water entry`}
                  title="Delete entry"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

import './WeeklyInsights.css';
import { CalendarCheck, TrendingUp } from 'lucide-react';
import { fmtDecimal } from '../../utils/number';
import type { PeriodSummary } from './Progress';

export function WeeklyInsights({ summary }: { summary: PeriodSummary }) {
  const { count, elapsed, averageProtein, averageCarbs, averageFat } = summary;
  const monthly = summary.period === 'month';
  const periodName = monthly ? 'Monthly' : 'Weekly';
  const consistency = elapsed ? Math.round((count / elapsed) * 100) : 0;

  const message =
    count === 0
      ? `Start logging meals to unlock your ${periodName.toLowerCase()} nutrition insights.`
      : (monthly ? count / elapsed >= 0.85 : count >= Math.min(6, elapsed))
        ? 'Great consistency. Keep building the habit.'
        : (monthly ? count / elapsed >= 0.45 : count >= 3)
          ? 'You are building a useful tracking habit. Keep going.'
          : `A few more logged days will make your ${periodName.toLowerCase()} trends clearer.`;

  return (
    <section className="weekly-insights card">
      <div className="settings-title">
        <div>
          <p className="eyebrow">{summary.label}</p>
          <h2>{periodName} insights</h2>
          <p className="muted">A simple snapshot of your logged nutrition.</p>
        </div>
        <TrendingUp size={20} />
      </div>

      <div className="insights-consistency">
        <CalendarCheck size={16} aria-hidden="true" />
        Logging consistency
        <strong>{consistency}%</strong>
      </div>

      <div className="insights-macros">
        <div>
          <span>AVG. PROTEIN</span>
          <b>{count ? fmtDecimal(averageProtein) + ' g' : '—'}</b>
        </div>
        <div>
          <span>AVG. CARBS</span>
          <b>{count ? fmtDecimal(averageCarbs) + ' g' : '—'}</b>
        </div>
        <div>
          <span>AVG. FAT</span>
          <b>{count ? fmtDecimal(averageFat) + ' g' : '—'}</b>
        </div>
      </div>

      <p className="insight-message" role="status">
        {message}
      </p>
    </section>
  );
}

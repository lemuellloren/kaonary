import './WeeklyInsights.css';
import { CalendarCheck, TrendingUp } from 'lucide-react';
import { formatWeekRange } from '../../utils/date';
import { fmtDecimal } from '../../utils/number';
import type { WeekSummary } from './Progress';

export function WeeklyInsights({ week, date }: { week: WeekSummary; date: string }) {
  const { count, elapsed, averageProtein, averageCarbs, averageFat } = week;
  const consistency = elapsed ? Math.round((count / elapsed) * 100) : 0;

  const message =
    count === 0
      ? 'Start logging meals to unlock your weekly nutrition insights.'
      : count >= Math.min(6, elapsed)
        ? 'Great consistency. Keep building the habit.'
        : count >= 3
          ? 'You are building a useful tracking habit. Keep going.'
          : 'A few more logged days will make your weekly trends clearer.';

  return (
    <section className="weekly-insights card">
      <div className="settings-title">
        <div>
          <p className="eyebrow">{formatWeekRange(date)}</p>
          <h2>Weekly insights</h2>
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
          <b>{fmtDecimal(averageProtein)} g</b>
        </div>
        <div>
          <span>AVG. CARBS</span>
          <b>{fmtDecimal(averageCarbs)} g</b>
        </div>
        <div>
          <span>AVG. FAT</span>
          <b>{fmtDecimal(averageFat)} g</b>
        </div>
      </div>

      <p className="insight-message" role="status">
        {message}
      </p>
    </section>
  );
}

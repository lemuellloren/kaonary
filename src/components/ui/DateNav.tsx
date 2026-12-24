import { useState } from 'react';
import type { CSSProperties } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { today } from '../../utils/date';
import type { Food } from '../../types/food';
import './DateNav.css';

type DateNavProps = {
  date: string;
  setDate: (value: string) => void;
  foods: Food[];
  calorieGoal: number;
};

const toDateKey = (value: Date): string => {
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, '0');
  const day = String(value.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
};

export function DateNav({ date, setDate, foods, calorieGoal }: DateNavProps) {
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(() => new Date(`${date}T12:00:00`));

  const todayKey = today();
  const selectedDate = new Date(`${date}T12:00:00`);
  const goal = Math.max(1, calorieGoal);

  const caloriesByDate = foods.reduce<Record<string, number>>((totals, food) => {
    totals[food.date] = (totals[food.date] ?? 0) + food.calories;
    return totals;
  }, {});

  const weekStart = new Date(selectedDate);
  weekStart.setDate(selectedDate.getDate() - selectedDate.getDay());

  const weekDays = Array.from({ length: 7 }, (_, index) => {
    const day = new Date(weekStart);
    day.setDate(weekStart.getDate() + index);
    return day;
  });

  const nextWeekStart = new Date(weekStart);
  nextWeekStart.setDate(weekStart.getDate() + 7);
  const canGoNext = toDateKey(nextWeekStart) <= todayKey;

  const shiftWeek = (amount: number) => {
    const nextDate = new Date(selectedDate);
    nextDate.setDate(selectedDate.getDate() + amount * 7);

    const nextKey = toDateKey(nextDate);
    setDate(nextKey > todayKey ? todayKey : nextKey);
  };

  const firstDay = new Date(month.getFullYear(), month.getMonth(), 1);
  const startDay = firstDay.getDay();
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();

  const calendarCells = Array.from(
    { length: Math.ceil((startDay + daysInMonth) / 7) * 7 },
    (_, index) => {
      const day = index - startDay + 1;
      return day > 0 && day <= daysInMonth ? day : null;
    },
  );

  const monthKey = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}`;

  const currentMonthKey = todayKey.slice(0, 7);
  const isFutureMonth = monthKey > currentMonthKey;

  const calendarDateKey = (day: number) => `${monthKey}-${String(day).padStart(2, '0')}`;

  const openCalendar = () => {
    setMonth(new Date(`${date}T12:00:00`));
    setOpen((value) => !value);
  };

  return (
    <section className="date-nav-wrap" aria-label="Daily calendar">
      <div className="week-calendar-head">
        <strong>
          {selectedDate.toLocaleDateString('en', {
            month: 'long',
            year: 'numeric',
          })}
        </strong>

        <div className="week-calendar-controls">
          <button type="button" onClick={() => shiftWeek(-1)} aria-label="Previous week">
            <ChevronLeft size={18} />
          </button>

          <button
            type="button"
            onClick={openCalendar}
            className="week-today-button"
            aria-expanded={open}
            aria-label="Open calendar date selection"
          >
            <CalendarDays size={13} />
            Today
          </button>

          <button
            type="button"
            onClick={() => shiftWeek(1)}
            disabled={!canGoNext}
            aria-label="Next week"
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </div>

      {open && (
        <div className="calendar-popover">
          <div className="calendar-head">
            <button
              type="button"
              onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}
              aria-label="Previous month"
            >
              <ChevronLeft size={17} />
            </button>

            <strong>
              {month.toLocaleDateString('en', {
                month: 'long',
                year: 'numeric',
              })}
            </strong>

            <button
              type="button"
              disabled={isFutureMonth || monthKey === currentMonthKey}
              onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}
              aria-label="Next month"
            >
              <ChevronRight size={17} />
            </button>
          </div>

          <div className="calendar-grid calendar-weekdays">
            {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((day) => (
              <span key={day}>{day}</span>
            ))}
          </div>

          <div className="calendar-grid">
            {calendarCells.map((day, index) =>
              day ? (
                <button
                  type="button"
                  key={index}
                  disabled={calendarDateKey(day) > todayKey}
                  className={[
                    calendarDateKey(day) === date ? 'is-selected' : '',
                    calendarDateKey(day) === todayKey ? 'is-today' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  onClick={() => {
                    setDate(calendarDateKey(day));
                    setOpen(false);
                  }}
                >
                  {day}
                </button>
              ) : (
                <i key={index} />
              ),
            )}
          </div>

          <div className="calendar-foot">
            <button
              type="button"
              onClick={() => {
                setDate(todayKey);
                setMonth(new Date());
                setOpen(false);
              }}
            >
              Today
            </button>

            <button type="button" onClick={() => setOpen(false)}>
              Close
            </button>
          </div>
        </div>
      )}

      <div className="week-calendar">
        {weekDays.map((day) => {
          const dayKey = toDateKey(day);
          const isSelected = dayKey === date;
          const isToday = dayKey === todayKey;
          const isFuture = dayKey > todayKey;

          const calories = caloriesByDate[dayKey] ?? 0;
          const hasProgress = calories > 0;
          const progress = Math.min((calories / goal) * 100, 100);

          const progressColor =
            calories > goal
              ? 'var(--status-danger)'
              : calories >= goal
                ? 'var(--status-success)'
                : 'var(--nutrition-calories)';

          const progressStyle = {
            '--day-progress': `${progress}%`,
            '--day-progress-color': progressColor,
          } as CSSProperties;

          return (
            <button
              key={dayKey}
              type="button"
              className={['week-day', isSelected ? 'is-selected' : '', isToday ? 'is-today' : '']
                .filter(Boolean)
                .join(' ')}
              disabled={isFuture}
              onClick={() => setDate(dayKey)}
              aria-label={`${day.toLocaleDateString('en', {
                weekday: 'long',
                month: 'long',
                day: 'numeric',
                year: 'numeric',
              })}${hasProgress ? `, ${Math.round(progress)}% of calorie goal` : ', no calories logged'}`}
              aria-pressed={isSelected}
            >
              <span className="week-day-name">
                {day.toLocaleDateString('en', { weekday: 'short' })}
              </span>

              <span
                className={['week-day-number', hasProgress ? 'has-calorie-progress' : '']
                  .filter(Boolean)
                  .join(' ')}
                style={hasProgress ? progressStyle : undefined}
              >
                <strong>{day.getDate()}</strong>
              </span>

              <span className="week-day-today">{isToday ? 'Today' : '\u00A0'}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

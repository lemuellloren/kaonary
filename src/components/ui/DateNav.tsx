import './DateNav.css';
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { today, toDateKey, getWeekDays, formatWeekRange } from '../../utils/date';
import type { Food } from '../../types/food';

type DateNavProps = {
  date: string;
  setDate: (value: string) => void;
  foods: Food[];
  calorieGoal: number;
  mode?: 'day' | 'week';
};

export function DateNav({ date, setDate, foods, calorieGoal, mode = 'day' }: DateNavProps) {
  const trigger = useRef<HTMLButtonElement>(null);
  const picker = useRef<HTMLDivElement>(null);
  const pickerId = useId();
  const daily = mode === 'day';
  const [weekAnchor, setWeekAnchor] = useState(date);

  useLayoutEffect(() => {
    if (daily) setWeekAnchor(date);
  }, [daily, date]);

  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(() => new Date(`${date}T12:00:00`));

  useLayoutEffect(() => {
    if (daily && open) picker.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [daily, open, month]);

  function closeCalendar() {
    setOpen(false);
    if (daily) trigger.current?.focus({ preventScroll: true });
  }
  useEffect(() => {
    if (!daily || !open) return;
    function dismiss(event: Event) {
      const target = event.target as Node;
      if (!picker.current?.contains(target) && !trigger.current?.contains(target)) setOpen(false);
    }
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('focusin', dismiss);
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('focusin', dismiss);
    };
  }, [daily, open]);
  const todayKey = today();
  const selectedDate = new Date(`${date}T12:00:00`);
  const goal = Math.max(1, calorieGoal);

  const caloriesByDate = foods.reduce<Record<string, number>>((totals, food) => {
    totals[food.date] = (totals[food.date] ?? 0) + food.calories;
    return totals;
  }, {});

  const weekDays = getWeekDays(daily ? weekAnchor : date);
  const weekStart = weekDays[0];

  const nextWeekStart = new Date(weekStart);
  nextWeekStart.setDate(weekStart.getDate() + 7);
  const canGoNext = toDateKey(nextWeekStart) <= todayKey;

  const shiftWeek = (amount: number) => {
    const nextDate = new Date(daily ? weekStart : selectedDate);
    nextDate.setDate(nextDate.getDate() + amount * 7);

    const nextKey = toDateKey(nextDate);
    if (daily) setWeekAnchor(nextKey);
    else setDate(nextKey > todayKey ? todayKey : nextKey);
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

  function selectCalendarDate(key: string) {
    // Recenter even when the picker reselects the current value.
    if (daily) setWeekAnchor(key);
    setDate(key);
    closeCalendar();
  }

  const openCalendar = () => {
    setMonth(new Date(`${date}T12:00:00`));
    setOpen((value) => !value);
  };

  return (
    <section
      className={daily ? 'date-nav-wrap daily-date-nav' : 'date-nav-wrap'}
      aria-label={mode === 'week' ? 'Weekly nutrition calendar' : 'Daily calendar'}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open) closeCalendar();
      }}
    >
      <div className="week-calendar-head">
        <strong>
          {mode === 'week'
            ? formatWeekRange(date)
            : (date === todayKey
                ? 'Today'
                : selectedDate.toLocaleDateString('en', { weekday: 'long' })) +
              ', ' +
              selectedDate.toLocaleDateString('en', {
                month: 'long',
                day: 'numeric',
                year: 'numeric',
              })}
        </strong>

        <div className="week-calendar-controls">
          <button type="button" onClick={() => shiftWeek(-1)} aria-label="Previous week">
            <ChevronLeft size={18} />
          </button>

          <button
            type="button"
            ref={trigger}
            onClick={openCalendar}
            onKeyDown={(event) => {
              if (daily && open && event.key === 'Tab' && !event.shiftKey) {
                event.preventDefault();
                picker.current?.querySelector<HTMLButtonElement>('button')?.focus();
              }
            }}
            aria-controls={open ? pickerId : undefined}
            className="week-today-button"
            aria-expanded={open}
            aria-label={
              daily ? (open ? 'Close calendar' : 'Open calendar') : 'Open calendar date selection'
            }
          >
            <CalendarDays size={daily ? 18 : 13} aria-hidden="true" />
            {!daily && 'Week'}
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
        <div id={pickerId} ref={picker} className="calendar-popover">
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
                    selectCalendarDate(calendarDateKey(day));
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
                setMonth(new Date());
                selectCalendarDate(todayKey);
              }}
            >
              Today
            </button>

            <button type="button" onClick={closeCalendar}>
              Close
            </button>
          </div>
        </div>
      )}

      {mode === 'day' && (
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
                aria-current={isToday ? 'date' : undefined}
              >
                <span className="week-day-name">
                  {day.toLocaleDateString('en', { weekday: 'short' })}
                </span>

                <span
                  className="week-day-ring"
                  aria-hidden="true"
                  style={hasProgress ? progressStyle : undefined}
                />
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}

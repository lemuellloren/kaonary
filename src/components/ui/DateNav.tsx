import './DateNav.css';
import { useId, useLayoutEffect, useRef, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { today, toDateKey, getWeekDays, formatWeekRange } from '../../utils/date';
import type { Food } from '../../types/food';

type DateNavProps = {
  date: string;
  setDate: (value: string) => void;
  foods: Food[];
  calorieGoal: number;
  mode?: 'day' | 'week';
};

const fullDate = (day: Date) =>
  day.toLocaleDateString('en', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });

export function DateNav({ date, setDate, mode = 'day' }: DateNavProps) {
  const trigger = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState(date);
  const pickerId = useId();
  const daily = mode === 'day';
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(() => new Date(`${date}T12:00:00`));

  useLayoutEffect(() => {
    const element = dialog.current;
    if (!open || !element) return;
    const button = trigger.current;
    element.showModal();
    element.querySelector<HTMLButtonElement>('.calendar-grid .is-selected')?.focus();
    return () => {
      element.close();
      button?.focus({ preventScroll: true });
    };
  }, [open]);

  function closeCalendar() {
    setOpen(false);
  }

  const todayKey = today();
  const selectedDate = new Date(`${date}T12:00:00`);
  const weekDays = getWeekDays(date);
  const weekStart = weekDays[0];

  const nextWeekStart = new Date(weekStart);
  nextWeekStart.setDate(weekStart.getDate() + 7);
  const canGoNext = toDateKey(nextWeekStart) <= todayKey;

  const shiftWeek = (amount: number) => {
    const nextDate = new Date(selectedDate);
    nextDate.setDate(nextDate.getDate() + amount * 7);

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
  const lastMonth = monthKey >= currentMonthKey;

  const calendarDateKey = (day: number) => `${monthKey}-${String(day).padStart(2, '0')}`;

  function selectCalendarDate(key: string) {
    setDate(key);
    closeCalendar();
  }

  const openCalendar = () => {
    setDraft(date);
    setMonth(new Date(`${date}T12:00:00`));
    setOpen((value) => !value);
  };

  const calendar = open && (
    <>
      <div className="calendar-head">
        <button
          type="button"
          onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1, 12))}
          aria-label="Previous month"
        >
          <ChevronLeft size={17} />
        </button>

        <strong aria-live={daily ? 'polite' : undefined}>
          {month.toLocaleDateString('en', {
            month: 'long',
            year: 'numeric',
          })}
        </strong>

        <button
          type="button"
          disabled={lastMonth}
          onClick={(event) => {
            const next = new Date(month.getFullYear(), month.getMonth() + 1, 1, 12);
            // Keep keyboard focus inside the picker when Next becomes disabled.
            if (daily && toDateKey(next).slice(0, 7) === currentMonthKey) {
              event.currentTarget.parentElement?.querySelector('button')?.focus();
            }
            setMonth(next);
          }}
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
        {calendarCells.map((day, index) => {
          if (!day) return <i key={index} />;
          const key = calendarDateKey(day);
          const selected = key === (daily ? draft : date);
          const current = key === todayKey;
          return (
            <button
              type="button"
              key={index}
              aria-label={fullDate(new Date(month.getFullYear(), month.getMonth(), day, 12))}
              aria-pressed={selected}
              aria-current={current ? 'date' : undefined}
              disabled={key > todayKey}
              className={[selected ? 'is-selected' : '', current ? 'is-today' : '']
                .filter(Boolean)
                .join(' ')}
              onClick={() => (daily ? setDraft(key) : selectCalendarDate(key))}
            >
              {day}
            </button>
          );
        })}
      </div>
    </>
  );

  return (
    <section
      className={daily ? 'date-nav-wrap daily-date-nav' : 'date-nav-wrap'}
      aria-label={mode === 'week' ? 'Weekly nutrition calendar' : 'Daily calendar'}
      onKeyDown={(event) => {
        if (!daily && event.key === 'Escape' && open) closeCalendar();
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
          {!daily && (
            <button type="button" onClick={() => shiftWeek(-1)} aria-label="Previous week">
              <ChevronLeft size={18} />
            </button>
          )}

          <button
            type="button"
            ref={trigger}
            onClick={openCalendar}
            aria-haspopup={daily ? 'dialog' : undefined}
            aria-controls={open ? pickerId : undefined}
            className="week-today-button"
            aria-expanded={open}
            aria-label={daily ? 'Open calendar' : 'Open calendar date selection'}
          >
            <CalendarDays size={daily ? 18 : 13} aria-hidden="true" />
            {!daily && 'Week'}
          </button>

          {!daily && (
            <button
              type="button"
              onClick={() => shiftWeek(1)}
              disabled={!canGoNext}
              aria-label="Next week"
            >
              <ChevronRight size={18} />
            </button>
          )}
        </div>
      </div>

      {open &&
        (daily ? (
          <dialog
            ref={dialog}
            className="modal date-picker"
            id={pickerId}
            aria-labelledby={pickerId + '-title'}
            onCancel={closeCalendar}
            onClick={(event) => {
              if (event.target === event.currentTarget) closeCalendar();
            }}
            onKeyDown={(event) => {
              if (
                event.target instanceof HTMLButtonElement &&
                event.target.closest('.calendar-grid')
              ) {
                const steps: Record<string, number> = {
                  ArrowLeft: -1,
                  ArrowRight: 1,
                  ArrowUp: -7,
                  ArrowDown: 7,
                };
                const step = steps[event.key];
                if (step) {
                  event.preventDefault();
                  const days = Array.from(
                    event.currentTarget.querySelectorAll<HTMLButtonElement>(
                      '.calendar-grid button:enabled',
                    ),
                  );
                  days[days.indexOf(event.target) + step]?.focus();
                  return;
                }
              }
              if (event.key !== 'Tab') return;
              const buttons =
                event.currentTarget.querySelectorAll<HTMLButtonElement>('button:enabled');
              const first = buttons[0];
              const last = buttons[buttons.length - 1];
              if (event.shiftKey && event.target === first) {
                event.preventDefault();
                last.focus();
              } else if (!event.shiftKey && event.target === last) {
                event.preventDefault();
                first.focus();
              }
            }}
          >
            <div className="date-picker-body">
              <div className="modal-head">
                <div>
                  <p className="eyebrow">YOUR DIARY</p>
                  <h2 id={pickerId + '-title'}>Select date</h2>
                </div>
                <button
                  type="button"
                  className="icon-btn"
                  aria-label="Close calendar"
                  onClick={closeCalendar}
                >
                  <X size={19} aria-hidden="true" />
                </button>
              </div>
              {calendar}
              <div className="date-picker-actions">
                <button
                  type="button"
                  className="secondary"
                  onClick={() => {
                    setDraft(todayKey);
                    setMonth(new Date(todayKey + 'T12:00:00'));
                  }}
                >
                  Today
                </button>
                <button
                  type="button"
                  className="primary"
                  aria-label={'Apply date, ' + fullDate(new Date(draft + 'T12:00:00'))}
                  onClick={() => selectCalendarDate(draft)}
                >
                  Apply date
                </button>
              </div>
            </div>
          </dialog>
        ) : (
          <div id={pickerId} className="calendar-popover">
            {calendar}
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
        ))}

      {mode === 'day' && (
        <div className="week-calendar">
          {weekDays.map((day) => {
            const dayKey = toDateKey(day);
            const isSelected = dayKey === date;
            const isToday = dayKey === todayKey;
            const isFuture = dayKey > todayKey;

            return (
              <button
                key={dayKey}
                type="button"
                className={['week-day', isSelected ? 'is-selected' : '', isToday ? 'is-today' : '']
                  .filter(Boolean)
                  .join(' ')}
                disabled={isFuture}
                onClick={() => setDate(dayKey)}
                aria-label={fullDate(day)}
                aria-pressed={isSelected}
                aria-current={isToday ? 'date' : undefined}
              >
                <span className="week-day-name">
                  {day.toLocaleDateString('en', { weekday: 'short' })}
                </span>
                <span className="week-day-number">{day.getDate()}</span>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}

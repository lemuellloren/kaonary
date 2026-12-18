import { useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { today } from '../../utils/date';

export function DateNav({ date, setDate }: { date: string; setDate: (v: string) => void }) {
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(() => new Date(date + 'T12:00:00'));
  const shift = (n: number) => {
    const d = new Date(date + 'T12:00:00');
    d.setDate(d.getDate() + n);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    setDate(key);
    setMonth(new Date(d.getFullYear(), d.getMonth(), 1));
  };
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const startDay = first.getDay();
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const currentMonth = new Date();
  const isFutureMonth =
    month.getFullYear() > currentMonth.getFullYear() ||
    (month.getFullYear() === currentMonth.getFullYear() &&
      month.getMonth() > currentMonth.getMonth());
  const cells = Array.from({ length: Math.ceil((startDay + days) / 7) * 7 }, (_, i) => {
    const day = i - startDay + 1;
    return day > 0 && day <= days ? day : null;
  });
  const key = (d: number) =>
    `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  return (
    <div className="date-nav-wrap">
      <div className="date-nav">
        <button onClick={() => shift(-1)} aria-label="Previous day">
          <ChevronLeft size={17} />
        </button>
        <button
          className="date-picker-trigger"
          onClick={() => {
            setMonth(new Date(date + 'T12:00:00'));
            setOpen((v) => !v);
          }}
          aria-expanded={open}
        >
          <CalendarDays size={15} />
          <span>
            {date === today()
              ? 'Today'
              : new Date(date + 'T12:00:00').toLocaleDateString('en', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                })}
          </span>
          <ChevronRight className="calendar-caret" size={13} />
        </button>
        <button disabled={date >= today()} onClick={() => shift(1)} aria-label="Next day">
          <ChevronRight size={17} />
        </button>
      </div>
      {open && (
        <div className="calendar-popover">
          <div className="calendar-head">
            <button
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
              disabled={
                isFutureMonth ||
                (month.getFullYear() === currentMonth.getFullYear() &&
                  month.getMonth() === currentMonth.getMonth())
              }
              onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}
              aria-label="Next month"
            >
              <ChevronRight size={17} />
            </button>
          </div>
          <div className="calendar-grid calendar-weekdays">
            {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
              <span key={d}>{d}</span>
            ))}
          </div>
          <div className="calendar-grid">
            {cells.map((d, i) =>
              d ? (
                <button
                  key={i}
                  disabled={key(d) > today()}
                  className={`${key(d) === date ? 'is-selected' : ''} ${key(d) === today() ? 'is-today' : ''}`}
                  onClick={() => {
                    setDate(key(d));
                    setOpen(false);
                  }}
                >
                  {d}
                </button>
              ) : (
                <i key={i} />
              ),
            )}
          </div>
          <div className="calendar-foot">
            <button
              onClick={() => {
                setDate(today());
                setMonth(new Date());
                setOpen(false);
              }}
            >
              Today
            </button>
            <button onClick={() => setOpen(false)}>Close</button>
          </div>
        </div>
      )}
    </div>
  );
}

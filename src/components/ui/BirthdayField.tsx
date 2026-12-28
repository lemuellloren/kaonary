import { useId } from 'react';
import { Dropdown, FieldError } from './Field';
import { ageAt, birthNotice, eligibleAge } from '../../utils/profile';
import './BirthdayField.css';

const months = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
].map((label, i) => ({ label, value: pad(i + 1) }));
function pad(n: number) {
  return String(n).padStart(2, '0');
}
function daysIn(month: string, year: string) {
  // Keep February 29 available until the year is known.
  return month ? new Date(Number(year || 2000), Number(month), 0).getDate() : 31;
}

type Props = {
  value: string;
  onChange: (draft: string) => void;
  optional?: boolean;
  showIncomplete?: boolean;
};

export function BirthdayField({ value, onChange, optional, showIncomplete }: Props) {
  const [year = '', month = '', day = ''] = value.split('-');
  const current = new Date().getFullYear();
  // Someone born 101 calendar years ago can still be 100 before their birthday.
  const oldestYear = current - 100 - 1;
  const years = Array.from({ length: current - oldestYear + 1 }, (_, i) => String(current - i));
  // Display an older saved birthday without asking the user to requalify.
  if (year && !years.includes(year)) years.push(year);
  const age = ageAt(value);
  const complete = Boolean(year && month && day);
  const id = useId();
  const error =
    (complete || showIncomplete) && eligibleAge(value) === null
      ? !complete
        ? 'Select your birth month, day and year.'
        : age === null
          ? 'Your birthday cannot be in the future.'
          : age < 18
            ? 'You must be at least 18 years old to use KAONARY.'
            : 'Enter a birthday for age 100 or younger.'
      : '';
  const days = Array.from({ length: daysIn(month, year) }, (_, i) => ({
    value: pad(i + 1),
    label: String(i + 1),
  }));
  function change(y: string, m: string, d: string) {
    const validDay = Number(d) <= daysIn(m, y) ? d : '';
    onChange([y, m, validDay].join('-'));
  }
  return (
    <fieldset className="birthday-field">
      <legend>
        Date of birth{optional ? ' (optional)' : ''}
        {age !== null ? ' · Age ' + age : ''}
      </legend>
      <div className="birthday-parts">
        <Dropdown
          label="Month"
          errorId={error && (complete || !month) ? id : undefined}
          value={month}
          options={months}
          placeholder="MMM"
          onChange={(v) => change(year, v, day)}
        />
        <Dropdown
          label="Day"
          errorId={error && (complete || !day) ? id : undefined}
          value={day}
          options={days}
          placeholder="DD"
          onChange={(v) => change(year, month, v)}
        />
        <Dropdown
          label="Year"
          errorId={error && (complete || !year) ? id : undefined}
          value={year}
          options={years.map((y) => ({ value: y, label: y }))}
          placeholder="YYYY"
          onChange={(v) => change(v, month, day)}
        />
      </div>
      {error && <FieldError id={id} message={error} />}
      <small>{birthNotice}</small>
      {optional && value && (
        <button className="birthday-clear" type="button" onClick={() => onChange('')}>
          Clear birthday
        </button>
      )}
    </fieldset>
  );
}

import { isValidDateKey, today } from './date';

// Compare calendar components locally. Feb 29 birthdays advance on March 1 in non-leap years.
export function ageAt(birth: string, asOf = today()) {
  if (!isValidDateKey(birth) || birth > asOf) return null;
  return (
    Number(asOf.slice(0, 4)) - Number(birth.slice(0, 4)) - Number(asOf.slice(5) < birth.slice(5))
  );
}
export function eligibleAge(birth: string) {
  const age = ageAt(birth);
  return age !== null && age >= 18 && age <= 100 ? age : null;
}
export const birthNotice =
  'We use your birth date to estimate calories. It stays on this device and is included in exported backups.';
export const kgPerPound = 0.45359237;

export function feetAndInches(cm: string) {
  if (!cm.trim() || !(Number(cm) > 0)) return ['', ''];
  const inches = Math.round((Number(cm) / 2.54) * 100);
  return [String(Math.floor(inches / 1200)), String((inches % 1200) / 100)];
}
export function centimeters(feet: string, inches: string) {
  if (
    !feet ||
    !inches ||
    !Number.isInteger(Number(feet)) ||
    !(Number(inches) >= 0 && Number(inches) < 12)
  )
    return '';
  return String(Number(((Number(feet) * 12 + Number(inches)) * 2.54).toFixed(10)));
}

type ProfileInput =
  'name' | 'height' | 'age' | 'weight' | 'goalWeight' | 'calories' | 'protein' | 'carbs' | 'fat';

export function profileError(key: ProfileInput, value: string, settings = false) {
  const empty = !value.trim();
  if (key === 'name') return empty ? 'Enter your name.' : '';
  if (settings && empty && (key === 'height' || key === 'age')) return '';
  const n = Number(value);
  if (key === 'age')
    return Number.isInteger(n) && n >= 18 && n <= 100 ? '' : 'Enter an age from 18 to 100.';
  if (key === 'height') return n >= 100 && n <= 250 ? '' : 'Enter 100–250 cm.';
  if (key === 'weight' || key === 'goalWeight') return n >= 1 && n <= 500 ? '' : 'Enter 1–500 kg.';
  // Settings has historically allowed 0–10,000 for all four targets.
  if (key === 'calories') {
    const min = settings ? 0 : 500;
    return !empty && Number.isInteger(n) && n >= min && n <= 10000
      ? ''
      : 'Enter ' + min + '–10,000 whole kcal.';
  }
  const max = settings ? 10000 : 1000;
  return !empty && n >= 0 && n <= max ? '' : settings ? 'Enter 0–10,000 g.' : 'Enter 0–1,000 g.';
}

export const safeNumber = (value: string | number, min = 0, max = 100000): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.min(max, Math.max(min, parsed)) : 0;
};

export const fmt = (value: number): string =>
  Math.round(Number.isFinite(value) ? value : 0).toLocaleString();

export const fmtDecimal = (value: number): string =>
  (Number.isFinite(value) ? value : 0).toLocaleString(undefined, {
    maximumFractionDigits: 2,
  });

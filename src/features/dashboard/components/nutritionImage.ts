import dashboard from '../../../assets/kary/dashboard.webp';
import reached from '../../../assets/kary/share-reached.webp';
import type { Food } from '../../../types/food';
import { fmt, fmtDecimal } from '../../../utils/number';

type Nutrition = Pick<Food, 'calories' | 'protein' | 'carbs' | 'fat'>;
export type NutritionSnapshot = {
  address: string;
  date: string;
  totals: Nutrition;
  targets: Nutrition;
  water: number;
  waterGoal: number;
};

export const formats = {
  story: { label: 'Story', height: 1920 },
  post: { label: 'Post', height: 1350 },
} as const;
export type Format = keyof typeof formats;

const ratio = (value: number, goal: number) => (goal > 0 ? Math.max(0, value / goal) : 0);
const clamp = (value: number) => Math.min(1, Math.max(0, value));

export async function nutritionImage(
  snapshot: NutritionSnapshot,
  format: Format,
  signal: AbortSignal,
) {
  const { totals, targets, date, water, waterGoal } = snapshot;
  const calories = totals.calories;
  const goal = targets.calories;
  const exact = goal > 0 && calories === goal;
  const over = goal > 0 && calories > goal;
  const kary = new Image();
  kary.src = exact ? reached : dashboard;
  // Reuse the header's already loaded local logo, including when offline.
  const logo = document.querySelector<HTMLImageElement>('img.brand-logo');
  await Promise.all([kary.decode(), logo?.decode().catch(() => undefined), document.fonts.ready]);
  if (signal.aborted) throw new DOMException('Cancelled', 'AbortError');

  const story = format === 'story';
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = formats[format].height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');
  const styles = getComputedStyle(document.documentElement);
  const token = (name: string) => styles.getPropertyValue('--export-' + name).trim();
  const white = token('text-primary');
  const muted = token('text-secondary');
  const track = token('progress-track');
  const lime = token('nutrition-calories');
  const hydrationColor = token('hydration-accent');
  const accent = token(exact ? 'status-success' : over ? 'status-danger' : 'nutrition-calories');
  function text(
    value: string,
    x: number,
    y: number,
    size: number,
    color: string,
    max: number,
    weight = 600,
    align: CanvasTextAlign = 'left',
  ) {
    const c = ctx!;
    const font = (px: number) => `${weight} ${px}px ${styles.fontFamily}`;
    c.font = font(size);
    const width = c.measureText(value).width;
    if (width > max) c.font = font((size * max) / width);
    c.textAlign = align;
    c.textBaseline = 'middle';
    c.fillStyle = color;
    c.fillText(value, x, y, max);
  }
  function box(
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
    color: string,
    border = false,
  ) {
    const c = ctx!;
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fillStyle = color;
    c.fill();
    if (border) {
      c.strokeStyle = token('border-subtle');
      c.lineWidth = 2;
      c.stroke();
    }
  }
  const card = (x: number, y: number, w: number, h: number) =>
    box(x, y, w, h, 32, token('surface-card'), true);
  ctx.fillStyle = token('canvas');
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const top = story ? 206 : 62;
  if (logo?.naturalWidth) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(72, top, 58, 58, 13);
    ctx.clip();
    ctx.drawImage(logo, 72, top, 58, 58);
    ctx.restore();
  }
  text('KAONARY', logo?.naturalWidth ? 148 : 72, top + 30, 39, white, 420, 800);
  text('DAILY NUTRITION REPORT', 72, top + (story ? 116 : 103), 26, lime, 560, 700);
  text(
    (exact ? 'You crushed it' : over ? 'Stay consistent' : 'Keep fueling') + snapshot.address + '!',
    72,
    top + (story ? 190 : 168),
    58,
    white,
    story ? 568 : 605,
    800,
  );
  text(
    new Date(date + 'T12:00:00').toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    }),
    72,
    top + (story ? 261 : 230),
    29,
    muted,
    555,
    500,
  );

  const panelY = story ? 568 : 367;
  const artScale = Math.min(
    (story ? 410 : 340) / kary.naturalWidth,
    (panelY - top - 2) / kary.naturalHeight,
  );
  const artWidth = kary.naturalWidth * artScale;
  const artHeight = kary.naturalHeight * artScale;
  ctx.drawImage(kary, 1008 - artWidth, panelY - artHeight - 2, artWidth, artHeight);

  // Story stacks the metrics under a centered dial. Post puts them alongside it.
  card(72, panelY, 936, story ? 548 : 388);
  const cx = story ? 540 : 357;
  const cy = panelY + (story ? 321 : 270);
  const scale = story ? 2.18 : 1.78;
  const progress = ratio(calories, goal);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  // Match the dashboard SVG in unscaled dial coordinates.
  const radius = 114;
  const angle = Math.PI * clamp(progress);
  ctx.lineWidth = 12;
  ctx.lineCap = 'round';
  const arc = (sweep: number, color: string) => {
    ctx.beginPath();
    ctx.arc(0, 0, radius, Math.PI, Math.PI + sweep);
    ctx.strokeStyle = color;
    ctx.stroke();
  };
  arc(Math.PI, track);
  if (angle > 0) {
    arc(angle, accent);
    ctx.translate(-radius * Math.cos(angle), -radius * Math.sin(angle));
    for (const r of [14, 8, 3]) {
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, 2 * Math.PI);
      ctx.globalAlpha = r === 14 ? 0.2 : 1;
      ctx.fillStyle = r === 3 ? token('surface-card') : accent;
      ctx.fill();
    }
  }
  ctx.restore();
  ctx.save();
  ctx.translate(cx, cy - 82 * scale);
  ctx.scale(scale, scale);
  ctx.fillStyle = accent;
  ctx.fill(new Path2D('M0 -11 C1 -4 -9 -3 -8 4 A8 8 0 0 0 8 3 Q9 -2 5 -5 Q5 -1 3 0 Q4 -7 0 -11Z'));
  ctx.restore();
  const amount = goal > 0 ? Math.abs(goal - calories) : calories;
  text(fmt(amount), cx, cy - 44 * scale, 40 * scale, white, 151 * scale, 800, 'center');
  text(
    goal <= 0 ? 'kcal logged' : exact ? 'Goal reached' : over ? 'kcal over goal' : 'kcal remaining',
    cx,
    cy - 12 * scale,
    14 * scale,
    accent,
    157 * scale,
    700,
    'center',
  );
  text(
    goal > 0 ? fmtDecimal(progress * 100) + '% of daily goal' : 'No daily goal set',
    cx,
    cy + 37,
    27,
    muted,
    440,
    600,
    'center',
  );

  function metric(label: string, value: string, x: number, y: number, w: number) {
    box(x, y, w, 116, 20, token('surface-elevated'));
    text(label, x + 24, y + 32, 23, muted, w - 48, 500);
    text(value, x + 24, y + 80, 37, white, w - 48, 700);
  }
  if (story) {
    metric('Calories logged', fmt(calories) + ' kcal', 102, 970, 428);
    metric('Daily goal', goal > 0 ? fmt(goal) + ' kcal' : '—', 550, 970, 428);
  } else {
    metric('Calories logged', fmt(calories) + ' kcal', 631, 420, 345);
    metric('Daily goal', goal > 0 ? fmt(goal) + ' kcal' : '—', 631, 562, 345);
  }

  const macroY = story ? 1140 : 779;
  for (const [index, key] of (['protein', 'carbs', 'fat'] as const).entries()) {
    const x = 72 + index * 318;
    const color = token('nutrition-' + key);
    card(x, macroY, 300, 190);
    text(['Protein', 'Carbs', 'Fat'][index], x + 25, macroY + 42, 28, color, 250);
    text(
      fmtDecimal(totals[key]) + ' / ' + fmtDecimal(targets[key]) + ' g',
      x + 25,
      macroY + 97,
      32,
      white,
      250,
      700,
    );
    const y = macroY + 150;
    const start = x + 25;
    const width = 250 * clamp(ratio(totals[key], targets[key]));
    box(start, y - 5, 250, 10, 5, track);
    if (width > 0) {
      box(start, y - 5, width, 10, 5, color);
      ctx.save();
      for (const r of [17.5, 10, 5]) {
        ctx.beginPath();
        ctx.arc(start + width, y, r, 0, 2 * Math.PI);
        ctx.globalAlpha = r === 17.5 ? 0.2 : 1;
        ctx.fillStyle = r === 5 ? token('surface-card') : color;
        ctx.fill();
      }
      ctx.restore();
    }
  }

  const hydrationY = story ? 1354 : 993;
  const hydration = ratio(water, waterGoal);
  card(72, hydrationY, 936, 204);
  text('Water intake', 106, hydrationY + 49, 29, white, 400);
  text(
    waterGoal > 0 ? fmtDecimal(hydration * 100) + '%' : 'No goal set',
    974,
    hydrationY + 49,
    34,
    hydrationColor,
    390,
    700,
    'right',
  );
  text(fmt(water) + ' / ' + fmt(waterGoal) + ' mL', 106, hydrationY + 132, 35, white, 404, 700);
  const capsuleHeight = 70;
  for (let i = 0; i < 8; i++) {
    const x = 538 + i * 56;
    const y = hydrationY + 95;
    const fill = capsuleHeight * clamp(hydration * 8 - i);
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, 44, capsuleHeight, 22);
    ctx.fillStyle = track;
    ctx.fill();
    ctx.clip();
    ctx.fillStyle = hydrationColor;
    ctx.fillRect(x, y + capsuleHeight - fill, 44, fill);
    ctx.restore();
  }
  const footer = story ? 1625 : 1262;
  text('Consistency builds strength.', 72, footer, 29, white, 530, 600);
  text('TRACKED WITH KAONARY', 1008, footer, 21, muted, 375, 700, 'right');

  try {
    const blob = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (result) => (result ? resolve(result) : reject(new Error('PNG export failed'))),
        'image/png',
      ),
    );
    return new File([blob], `kaonary-nutrition-${date}-${format}.png`, { type: blob.type });
  } finally {
    canvas.width = canvas.height = 0;
  }
}

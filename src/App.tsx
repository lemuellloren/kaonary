import { useEffect, useMemo, useState } from 'react';
import { FiHome, FiBookOpen, FiTrendingUp, FiUser } from 'react-icons/fi';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Flame,
  Home,
  LockKeyhole,
  Plus,
  Settings,
  ShieldCheck,
  Target,
  Trash2,
  TrendingUp,
  Utensils,
  Weight,
  X,
  Search,
  Sun,
  Moon,
  BarChart3,
} from 'lucide-react';

type Profile = {
  name: string;
  gender: 'Male' | 'Female';
  age: string;
  height: string;
  weight: number;
  goalWeight: number;
  goal: 'Build muscle' | 'Lose weight' | 'Maintain weight';
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
};
type Food = {
  id: string;
  name: string;
  meal: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  date: string;
};
type State = {
  onboarded: boolean;
  profile: Profile;
  foods: Food[];
  weights: { date: string; weight: number }[];
  theme: 'dark' | 'light';
};
const defaults: State = {
  onboarded: false,
  theme: 'dark',
  profile: {
    name: '',
    gender: 'Male',
    age: '',
    height: '',
    weight: 60,
    goalWeight: 65,
    goal: 'Build muscle',
    calories: 2200,
    protein: 120,
    carbs: 250,
    fat: 70,
  },
  foods: [],
  weights: [],
};
const today = () => new Date().toISOString().slice(0, 10);
const readState = (): State => {
  try {
    const raw = localStorage.getItem('kaonary.v1');
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      !parsed.profile ||
      !Array.isArray(parsed.foods) ||
      !Array.isArray(parsed.weights)
    )
      return defaults;
    const { email: _legacyEmail, ...savedProfile } = parsed.profile;
    return {
      ...defaults,
      ...parsed,
      theme: parsed.theme === 'light' ? 'light' : 'dark',
      profile: { ...defaults.profile, ...savedProfile },
    };
  } catch {
    return defaults;
  }
};
const safeNumber = (v: string, min = 0, max = 100000) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : 0;
};
const fmt = (n: number) => Math.round(n).toLocaleString();
function App() {
  const [data, setData] = useState<State>(readState);
  const [tab, setTab] = useState<'home' | 'diary' | 'progress' | 'settings'>('home');
  const [date, setDate] = useState(today());
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<Food | null>(null);
  const [notice, setNotice] = useState('');
  const [search, setSearch] = useState('');
  const [confirmAction, setConfirmAction] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    onConfirm: () => void;
  } | null>(null);
  const [celebration, setCelebration] = useState(false);
  useEffect(() => {
    document.documentElement.dataset.theme = data.theme;
    try {
      localStorage.setItem('kaonary.v1', JSON.stringify(data));
    } catch {
      setNotice('Storage is full. Export a backup and remove older records.');
    }
  }, [data]);
  const updateProfile = (patch: Partial<Profile>) =>
    setData((d) => ({ ...d, profile: { ...d.profile, ...patch } }));
  const dayFoods = data.foods.filter((f) => f.date === date);
  const totals = dayFoods.reduce(
    (a, f) => ({
      calories: a.calories + f.calories,
      protein: a.protein + f.protein,
      carbs: a.carbs + f.carbs,
      fat: a.fat + f.fat,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 },
  );
  const progress = Math.min(
    100,
    Math.round((totals.calories / Math.max(1, data.profile.calories)) * 100),
  );
  const overGoal = totals.calories > data.profile.calories;
  useEffect(() => {
    if (date === today() && totals.calories >= data.profile.calories && totals.calories > 0) {
      const key = `kaonary.goal-celebrated.${date}`;
      if (!localStorage.getItem(key)) {
        localStorage.setItem(key, '1');
        setCelebration(true);
      }
    }
  }, [totals.calories, data.profile.calories, date]);
  const saveFood = (food: Omit<Food, 'id' | 'date'> & { id?: string }) => {
    const item: Food = {
      id: food.id || crypto.randomUUID(),
      date,
      name: food.name.trim().slice(0, 80),
      meal: food.meal,
      calories: safeNumber(String(food.calories), 0, 10000),
      protein: safeNumber(String(food.protein), 0, 1000),
      carbs: safeNumber(String(food.carbs), 0, 1000),
      fat: safeNumber(String(food.fat), 0, 1000),
    };
    if (!item.name) {
      setNotice('Please enter a food name.');
      return;
    }
    setData((d) => ({
      ...d,
      foods: food.id ? d.foods.map((f) => (f.id === food.id ? item : f)) : [item, ...d.foods],
    }));
    setModal(false);
    setEditing(null);
  };
  const removeFood = (id: string) =>
    setConfirmAction({
      title: 'Delete food entry?',
      message: 'This food entry will be permanently removed from your diary.',
      confirmLabel: 'Delete entry',
      onConfirm: () => setData((d) => ({ ...d, foods: d.foods.filter((f) => f.id !== id) })),
    });
  const exportData = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kaonary-backup-${today()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };
  const importData = (file: File) => {
    if (file.size > 5 * 1024 * 1024) {
      setNotice('Backup file is too large (5 MB max).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const p = JSON.parse(String(reader.result));
        if (
          !p ||
          typeof p !== 'object' ||
          !p.profile ||
          !Array.isArray(p.foods) ||
          !Array.isArray(p.weights) ||
          p.foods.length > 20000 ||
          p.weights.length > 5000
        )
          throw Error();
        const cleanFoods = p.foods
          .map((f: any) => ({
            id: String(f.id || crypto.randomUUID()).slice(0, 80),
            name: String(f.name || '').slice(0, 80),
            meal: ['Breakfast', 'Lunch', 'Dinner', 'Snack'].includes(f.meal) ? f.meal : 'Snack',
            calories: safeNumber(String(f.calories), 0, 10000),
            protein: safeNumber(String(f.protein), 0, 1000),
            carbs: safeNumber(String(f.carbs), 0, 1000),
            fat: safeNumber(String(f.fat), 0, 1000),
            date: /^\d{4}-\d{2}-\d{2}$/.test(f.date) ? f.date : today(),
          }))
          .filter((f: Food) => f.name);
        if (
          !confirm(`Import ${cleanFoods.length} food entries? This replaces current Kaonary data.`)
        )
          return;
        setData({
          ...defaults,
          ...p,
          onboarded: true,
          foods: cleanFoods,
          profile: {
            ...defaults.profile,
            ...Object.fromEntries(Object.entries(p.profile).filter(([key]) => key !== 'email')),
          },
          weights: Array.isArray(p.weights) ? p.weights.slice(0, 5000) : [],
        });
        setNotice('Backup imported successfully.');
      } catch {
        setNotice('That backup file is invalid or unsupported.');
      }
    };
    reader.readAsText(file);
  };
  if (!data.onboarded)
    return (
      <Onboarding
        profile={data.profile}
        onChange={updateProfile}
        onFinish={() => {
          setTab('home');
          setData((d) => ({
            ...d,
            onboarded: true,
            weights: d.weights.length ? d.weights : [{ date: today(), weight: d.profile.weight }],
          }));
        }}
      />
    );
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <img className="brand-logo" src="/favicon.svg" alt="Kaonary" />
          <div>
            <b>KAONARY</b>
            <small>YOUR NUTRITION COMPANION</small>
          </div>
        </div>
        <nav>
          {(
            [
              ['home', Home, 'Overview'],
              ['diary', Utensils, 'Food diary'],
              ['progress', TrendingUp, 'Progress'],
              ['settings', Settings, 'Settings'],
            ] as const
          ).map(([id, Icon, label]) => (
            <button
              key={id}
              className={tab === id ? 'nav-item active' : 'nav-item'}
              onClick={() => setTab(id)}
            >
              <Icon size={18} />
              {label}
            </button>
          ))}
        </nav>
        <button
          className="sidebar-add"
          onClick={() => {
            setEditing(null);
            setModal(true);
          }}
        >
          <Plus size={19} /> Add food
        </button>
        <div className="side-bottom">
          <ShieldCheck size={17} />
          <span>Your data stays on this device.</span>
        </div>
      </aside>
      <main className="main">
        <header className="topbar">
          <div className="mobile-brand">
            <img className="brand-logo" src="/favicon.svg" alt="Kaonary" />
            <b>KAONARY</b>
          </div>
          <div className="top-tag">EAT SMART. TRACK BETTER.</div>
          <button
            className="avatar"
            onClick={() => setTab('settings')}
            aria-label="Open profile settings"
          >
            <FiUser size={18} />
          </button>
        </header>
        {tab === 'home' && (
          <>
            <div className="page-head">
              <div>
                <p className="eyebrow">YOUR DAILY CHECK-IN</p>
                <h1>
                  Good day, {data.profile.name.trim().split(' ')[0] || 'there'}.{' '}
                  <em>Let's fuel up.</em>
                </h1>
                <p className="muted">Small, consistent choices add up.</p>
              </div>
              <DateNav date={date} setDate={setDate} />
            </div>
            <section className="overview-grid">
              <div className={`card calorie-card ${overGoal ? 'over-goal' : ''}`}>
                <div className="card-top">
                  <span>DAILY CALORIES</span>
                  <Flame size={18} />
                </div>
                <div className="calorie-row">
                  <div>
                    <strong>{fmt(Math.max(0, data.profile.calories - totals.calories))}</strong>
                    <span>kcal remaining</span>
                  </div>
                  <div
                    className="ring"
                    style={{ '--progress': `${progress}%` } as React.CSSProperties}
                  >
                    <div>
                      <b>{progress}%</b>
                      <small>consumed</small>
                    </div>
                  </div>
                </div>
                <div className="bar">
                  <i style={{ width: `${progress}%` }} />
                </div>
                <div className="bar-label">
                  <span>{fmt(totals.calories)} eaten</span>
                  <span>{fmt(data.profile.calories)} goal</span>
                </div>
              </div>
              <div className="card target-card">
                <div className="card-top">
                  <span>YOUR DAILY TARGET</span>
                  <Target size={18} />
                </div>
                <h2>
                  {fmt(data.profile.calories)} <small>kcal</small>
                </h2>
                <p className="muted">
                  {data.profile.goal} · {data.profile.goalWeight} kg goal weight
                </p>
                <button className="text-action" onClick={() => setTab('settings')}>
                  Edit targets <ArrowRight size={14} />
                </button>
              </div>
            </section>
            <section className="macro-grid">
              {(
                [
                  ['Protein', totals.protein, data.profile.protein, 'g'],
                  ['Carbs', totals.carbs, data.profile.carbs, 'g'],
                  ['Fat', totals.fat, data.profile.fat, 'g'],
                ] as const
              ).map(([label, value, target, unit]) => (
                <MacroCard key={label} label={label} value={value} target={target} unit={unit} />
              ))}
            </section>
            <section className="section-head">
              <div>
                <p className="eyebrow">TODAY'S FUEL</p>
                <h2>Food diary</h2>
              </div>
              <button
                className="primary small"
                onClick={() => {
                  setEditing(null);
                  setModal(true);
                }}
              >
                <Plus size={16} /> Add food
              </button>
            </section>
            <FoodList
              foods={dayFoods}
              onEdit={(f) => {
                setEditing(f);
                setModal(true);
              }}
              onDelete={removeFood}
            />
            <section className="section-head">
              <div>
                <p className="eyebrow">QUICK REPEAT</p>
                <h2>Recently logged foods</h2>
              </div>
            </section>
            <RecentFoods foods={data.foods} onAdd={(f) => saveFood({ ...f, id: undefined })} />
          </>
        )}
        {tab === 'diary' && (
          <>
            <div className="page-head">
              <div>
                <p className="eyebrow">YOUR MEALS, YOUR WAY</p>
                <h1>
                  Food <em>diary.</em>
                </h1>
                <p className="muted">Keep track of what keeps you going.</p>
              </div>
              <DateNav date={date} setDate={setDate} />
            </div>
            <div className="diary-summary card">
              <div>
                <span className="muted">CALORIES LOGGED</span>
                <h2>
                  {fmt(totals.calories)} <small>/ {fmt(data.profile.calories)} kcal</small>
                </h2>
              </div>
              <button
                className="primary"
                onClick={() => {
                  setEditing(null);
                  setModal(true);
                }}
              >
                <Plus size={16} /> Add food
              </button>
            </div>
            <div className="search-box card">
              <Search size={17} />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search foods in this diary..."
              />
              <button className="icon-btn" onClick={() => setSearch('')}>
                <X size={15} />
              </button>
            </div>
            <FoodList
              foods={dayFoods.filter((f) => f.name.toLowerCase().includes(search.toLowerCase()))}
              onEdit={(f) => {
                setEditing(f);
                setModal(true);
              }}
              onDelete={removeFood}
            />
            <section className="section-head">
              <div>
                <p className="eyebrow">YOUR FOOD LIBRARY</p>
                <h2>Previously logged</h2>
              </div>
            </section>
            <RecentFoods foods={data.foods} onAdd={(f) => saveFood({ ...f, id: undefined })} />
          </>
        )}
        {tab === 'progress' && <Progress data={data} setData={setData} />}
        {tab === 'settings' && (
          <SettingsPage
            profile={data.profile}
            update={updateProfile}
            theme={data.theme}
            setTheme={(theme) => setData((d) => ({ ...d, theme }))}
            exportData={exportData}
            importData={importData}
            reset={() =>
              setConfirmAction({
                title: 'Delete all app data?',
                message:
                  'This permanently removes your profile, food diary, and weight history from this device. Export a backup first if needed.',
                confirmLabel: 'Delete all data',
                onConfirm: () => {
                  localStorage.removeItem('kaonary.v1');
                  setData(defaults);
                },
              })
            }
          />
        )}
        {notice && (
          <div className="toast" role="status">
            {notice}
            <button onClick={() => setNotice('')}>
              <X size={15} />
            </button>
          </div>
        )}
      </main>
      <nav className="mobile-nav">
        <button className={tab === 'home' ? 'selected' : ''} onClick={() => setTab('home')}>
          <FiHome size={19} />
          <span>Today</span>
        </button>
        <button className={tab === 'diary' ? 'selected' : ''} onClick={() => setTab('diary')}>
          <FiBookOpen size={19} />
          <span>Diary</span>
        </button>
        <button
          className="nav-add"
          aria-label="Add food"
          onClick={() => {
            setEditing(null);
            setModal(true);
          }}
        >
          <Plus size={25} />
        </button>
        <button className={tab === 'progress' ? 'selected' : ''} onClick={() => setTab('progress')}>
          <FiTrendingUp size={19} />
          <span>Progress</span>
        </button>
        <button className={tab === 'settings' ? 'selected' : ''} onClick={() => setTab('settings')}>
          <FiUser size={19} />
          <span>You</span>
        </button>
      </nav>
      {confirmAction && (
        <ConfirmModal
          {...confirmAction}
          onClose={() => setConfirmAction(null)}
          onConfirm={() => {
            confirmAction.onConfirm();
            setConfirmAction(null);
          }}
        />
      )}
      {celebration && <CelebrationModal onClose={() => setCelebration(false)} />}
      {modal && (
        <FoodModal
          initial={editing}
          recentFoods={data.foods}
          onQuickAdd={(f) => saveFood({ ...f, id: undefined })}
          onClose={() => {
            setModal(false);
            setEditing(null);
          }}
          onSave={saveFood}
        />
      )}
    </div>
  );
}
function Onboarding({
  profile,
  onChange,
  onFinish,
}: {
  profile: Profile;
  onChange: (p: Partial<Profile>) => void;
  onFinish: () => void;
}) {
  const [step, setStep] = useState(0);
  const [goal, setGoal] = useState(profile.goal);
  const [validation, setValidation] = useState('');
  const next = () => {
    if (step === 1) {
      if (
        !profile.name.trim() ||
        !profile.weight ||
        profile.weight <= 0 ||
        !profile.goalWeight ||
        profile.goalWeight <= 0
      ) {
        setValidation('Please complete your name, current weight, and goal weight.');
        return;
      }
    }
    if (step === 3) {
      if (profile.calories < 500 || profile.protein < 0 || profile.carbs < 0 || profile.fat < 0) {
        setValidation('Please enter valid daily nutrition targets.');
        return;
      }
    }
    setValidation('');
    setStep((s) => Math.min(4, s + 1));
  };
  return (
    <div className="onboarding">
      <div className="onboard-top">
        <div className="brand">
          <img className="brand-logo" src="/favicon.svg" alt="Kaonary" />
          <div>
            <b>KAONARY</b>
            <small>YOUR PERSONAL NUTRITION COMPANION</small>
          </div>
        </div>
        <span className="step-count">{step + 1} / 5</span>
      </div>
      <div className="onboard-content">
        <div className="step-dots">
          {[0, 1, 2, 3, 4].map((i) => (
            <i key={i} className={i <= step ? 'done' : ''} />
          ))}
        </div>
        {step === 0 && (
          <>
            <div className="welcome-symbol">
              <img src="/favicon.svg" alt="Kaonary" />
            </div>
            <p className="eyebrow">EAT SMART. TRACK BETTER.</p>
            <h1>
              Build better habits.
              <br />
              <em>One meal at a time.</em>
            </h1>
            <p className="muted wide">
              A simple space to track your food, understand your nutrition, and stay consistent with
              your goals.
            </p>
            <div className="feature-pills">
              <span>
                <Activity size={15} /> Daily insights
              </span>
              <span>
                <Target size={15} /> Personal goals
              </span>
              <span>
                <LockKeyhole size={15} /> Private by design
              </span>
            </div>
          </>
        )}
        {step === 1 && (
          <>
            <p className="eyebrow">LET'S GET TO KNOW YOU</p>
            <h1>
              Your starting <em>point.</em>
            </h1>
            <p className="muted">
              These details help personalize your targets. Age and height are optional.
            </p>
            <div className="field-grid">
              <Field
                label="Name"
                value={profile.name}
                onChange={(v) => onChange({ name: v.slice(0, 40) })}
                placeholder="e.g. Alex"
              />
              <label className="field">
                <span>Gender</span>
                <select
                  value={profile.gender}
                  onChange={(e) => onChange({ gender: e.target.value as Profile['gender'] })}
                >
                  <option>Male</option>
                  <option>Female</option>
                </select>
              </label>
              <Field
                label="Age (optional)"
                value={profile.age}
                onChange={(v) => onChange({ age: v })}
                placeholder="e.g. 28"
                type="number"
              />
              <Field
                label="Height in cm (optional)"
                value={profile.height}
                onChange={(v) => onChange({ height: v })}
                placeholder="e.g. 165"
                type="number"
              />
              <Field
                label="Current weight (kg)"
                value={String(profile.weight)}
                onChange={(v) => onChange({ weight: safeNumber(v, 1, 500) })}
                type="number"
              />
              <Field
                label="Goal weight (kg)"
                value={String(profile.goalWeight)}
                onChange={(v) => onChange({ goalWeight: safeNumber(v, 1, 500) })}
                type="number"
              />
            </div>
          </>
        )}
        {step === 2 && (
          <>
            <p className="eyebrow">WHAT ARE YOU WORKING TOWARD?</p>
            <h1>
              Choose your <em>goal.</em>
            </h1>
            <p className="muted">You can change this anytime.</p>
            <div className="goal-options">
              {(['Build muscle', 'Lose weight', 'Maintain weight'] as const).map((g, i) => (
                <button
                  key={g}
                  className={goal === g ? 'goal-option chosen' : 'goal-option'}
                  onClick={() => {
                    setGoal(g);
                    onChange({ goal: g });
                  }}
                >
                  <span className="goal-icon">{i === 0 ? '↗' : i === 1 ? '↓' : '≈'}</span>
                  <span>
                    <b>{g}</b>
                    <small>
                      {i === 0
                        ? 'Build strength and muscle mass'
                        : i === 1
                          ? 'Create a steady calorie deficit'
                          : 'Keep your weight consistent'}
                    </small>
                  </span>
                  {goal === g && <Check size={18} />}
                </button>
              ))}
            </div>
          </>
        )}
        {step === 3 && (
          <>
            <p className="eyebrow">YOUR DAILY TARGETS</p>
            <h1>
              Make it <em>yours.</em>
            </h1>
            <p className="muted">Suggested starting targets. Adjust them to suit your plan.</p>
            <div className="field-grid">
              <Field
                label="Calories (kcal)"
                value={String(profile.calories)}
                onChange={(v) => onChange({ calories: safeNumber(v, 500, 10000) })}
                type="number"
              />
              <Field
                label="Protein (g)"
                value={String(profile.protein)}
                onChange={(v) => onChange({ protein: safeNumber(v, 0, 1000) })}
                type="number"
              />
              <Field
                label="Carbs (g)"
                value={String(profile.carbs)}
                onChange={(v) => onChange({ carbs: safeNumber(v, 0, 1000) })}
                type="number"
              />
              <Field
                label="Fat (g)"
                value={String(profile.fat)}
                onChange={(v) => onChange({ fat: safeNumber(v, 0, 1000) })}
                type="number"
              />
            </div>
            <p className="hint">These are editable estimates, not medical or dietetic advice.</p>
          </>
        )}
        {step === 4 && (
          <>
            <div className="welcome-symbol success">
              <Check size={38} />
            </div>
            <p className="eyebrow">YOU'RE ALL SET</p>
            <h1>
              Let's make every
              <br />
              <em>meal count.</em>
            </h1>
            <p className="muted wide">
              Your Kaonary space is ready. Your food diary and progress are stored locally on this
              device.
            </p>
            <div className="ready-summary">
              <div>
                <span>DAILY CALORIES</span>
                <b>{fmt(profile.calories)} kcal</b>
              </div>
              <div>
                <span>PROTEIN GOAL</span>
                <b>{fmt(profile.protein)} g</b>
              </div>
              <div>
                <span>WEIGHT GOAL</span>
                <b>{profile.goalWeight} kg</b>
              </div>
            </div>
          </>
        )}
        {validation && (
          <p className="validation-message" role="alert">
            {validation}
          </p>
        )}
      </div>
      <div className="onboard-footer">
        {step > 0 && (
          <button
            className="secondary"
            onClick={() => {
              setValidation('');
              setStep((s) => s - 1);
            }}
          >
            <ArrowLeft size={16} /> Back
          </button>
        )}
        <button className="primary" onClick={step === 4 ? onFinish : next}>
          {step === 4 ? 'Go to my dashboard' : 'Continue'} {step !== 4 && <ArrowRight size={16} />}
        </button>
      </div>
    </div>
  );
}
function Field({
  label,
  value,
  onChange,
  placeholder,
  type = 'text',
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      <input
        type={type}
        min={type === 'number' ? 0 : undefined}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}
function DateNav({ date, setDate }: { date: string; setDate: (v: string) => void }) {
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(() => new Date(date + 'T12:00:00'));
  const shift = (n: number) => {
    const d = new Date(date + 'T12:00:00');
    d.setDate(d.getDate() + n);
    setDate(d.toISOString().slice(0, 10));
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
function MacroCard({
  label,
  value,
  target,
  unit,
}: {
  label: string;
  value: number;
  target: number;
  unit: string;
}) {
  const pct = Math.min(100, Math.round((value / Math.max(1, target)) * 100));
  return (
    <div className="card macro-card">
      <span>{label.toUpperCase()}</span>
      <strong>
        {fmt(value)}
        <small>
          {' '}
          / {fmt(target)}
          {unit}
        </small>
      </strong>
      <div className="bar">
        <i style={{ width: `${pct}%` }} />
      </div>
      <small className="macro-foot">{pct}% of daily goal</small>
    </div>
  );
}
function FoodList({
  foods,
  onEdit,
  onDelete,
}: {
  foods: Food[];
  onEdit: (f: Food) => void;
  onDelete: (id: string) => void;
}) {
  if (!foods.length)
    return (
      <div className="empty card">
        <div className="empty-icon">
          <Utensils size={22} />
        </div>
        <h3>No meals logged yet</h3>
        <p className="muted">Add your first food entry to start tracking your day.</p>
      </div>
    );
  return (
    <div className="food-list">
      {foods.map((f) => (
        <div className="food-row card" key={f.id}>
          <div className="food-icon">
            <Utensils size={17} />
          </div>
          <div className="food-info">
            <b>{f.name}</b>
            <span>
              {f.meal} · P {fmt(f.protein)}g · C {fmt(f.carbs)}g · F {fmt(f.fat)}g
            </span>
          </div>
          <strong className="food-kcal">
            {fmt(f.calories)} <small>kcal</small>
          </strong>
          <button className="icon-btn" onClick={() => onEdit(f)} aria-label="Edit food">
            <Settings size={16} />
          </button>
          <button
            className="icon-btn danger"
            onClick={() => onDelete(f.id)}
            aria-label="Delete food"
          >
            <Trash2 size={16} />
          </button>
        </div>
      ))}
    </div>
  );
}
function FoodModal({
  initial,
  recentFoods,
  onQuickAdd,
  onClose,
  onSave,
}: {
  initial: Food | null;
  recentFoods: Food[];
  onQuickAdd: (f: Food) => void;
  onClose: () => void;
  onSave: (f: any) => void;
}) {
  const [name, setName] = useState(initial?.name || '');
  const [meal, setMeal] = useState(initial?.meal || 'Breakfast');
  const [calories, setCalories] = useState(String(initial?.calories ?? ''));
  const [protein, setProtein] = useState(String(initial?.protein ?? ''));
  const [carbs, setCarbs] = useState(String(initial?.carbs ?? ''));
  const [fat, setFat] = useState(String(initial?.fat ?? ''));
  const [query, setQuery] = useState('');
  const unique = Array.from(
    new Map(
      recentFoods.map((f) => [
        `${f.name.toLowerCase()}|${f.calories}|${f.protein}|${f.carbs}|${f.fat}`,
        f,
      ]),
    ).values(),
  )
    .filter((f) => f.name.toLowerCase().includes(query.toLowerCase()))
    .slice(0, 6);
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <form
        className="modal"
        onSubmit={(e) => {
          e.preventDefault();
          onSave({
            id: initial?.id,
            name,
            meal,
            calories,
            protein,
            carbs,
            fat,
          });
        }}
      >
        <div className="modal-head">
          <div>
            <p className="eyebrow">FOOD ENTRY</p>
            <h2>{initial ? 'Edit food' : 'Add food'}</h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose}>
            <X size={19} />
          </button>
        </div>
        {!initial && (
          <div className="previous-foods">
            <div className="search-box">
              <Search size={16} />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search your previous foods..."
              />
            </div>
            {unique.length > 0 && (
              <div className="quick-food-list">
                {unique.map((f) => (
                  <button type="button" key={f.id} onClick={() => onQuickAdd(f)}>
                    <span>
                      <b>{f.name}</b>
                      <small>
                        {f.calories} kcal · P {f.protein}g · C {f.carbs}g · F {f.fat}g
                      </small>
                    </span>
                    <Plus size={17} />
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
        <label className="field full">
          <span>Food name</span>
          <input
            autoFocus
            maxLength={80}
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Chicken breast"
          />
        </label>
        <label className="field full">
          <span>Meal</span>
          <select value={meal} onChange={(e) => setMeal(e.target.value)}>
            {['Breakfast', 'Lunch', 'Dinner', 'Snack'].map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
        </label>
        <div className="field-grid">
          <Field label="Calories (kcal)" value={calories} onChange={setCalories} type="number" />
          <Field label="Protein (g)" value={protein} onChange={setProtein} type="number" />
          <Field label="Carbs (g)" value={carbs} onChange={setCarbs} type="number" />
          <Field label="Fat (g)" value={fat} onChange={setFat} type="number" />
        </div>
        <button className="primary full-btn" type="submit">
          Save food entry <ArrowRight size={16} />
        </button>
      </form>
    </div>
  );
}
function RecentFoods({ foods, onAdd }: { foods: Food[]; onAdd: (f: Food) => void }) {
  const recent = Array.from(
    new Map(
      [...foods]
        .sort((a, b) => b.date.localeCompare(a.date))
        .map((f) => [`${f.name.toLowerCase()}|${f.calories}|${f.protein}|${f.carbs}|${f.fat}`, f]),
    ).values(),
  ).slice(0, 5);
  if (!recent.length)
    return <p className="muted">Foods you log will appear here for quick repeat.</p>;
  return (
    <div className="food-list">
      {recent.map((f) => (
        <div className="food-row card" key={f.id}>
          <div className="food-icon">
            <Utensils size={17} />
          </div>
          <div className="food-info">
            <b>{f.name}</b>
            <span>
              {f.calories} kcal · P {f.protein}g · C {f.carbs}g · F {f.fat}g
            </span>
          </div>
          <button className="quick-add-btn" onClick={() => onAdd(f)}>
            <Plus size={15} /> Add
          </button>
        </div>
      ))}
    </div>
  );
}
function Progress({
  data,
  setData,
}: {
  data: State;
  setData: React.Dispatch<React.SetStateAction<State>>;
}) {
  const [weight, setWeight] = useState(String(data.profile.weight));
  const latest = [...data.weights].sort((a, b) => b.date.localeCompare(a.date))[0];
  return (
    <>
      <div className="page-head">
        <div>
          <p className="eyebrow">CONSISTENCY OVER PERFECTION</p>
          <h1>
            Your <em>progress.</em>
          </h1>
          <p className="muted">A little progress each day adds up.</p>
        </div>
      </div>
      <StatsPanel foods={data.foods} target={data.profile.calories} />
      <div className="progress-cards">
        <div className="card">
          <Weight size={19} />
          <span>CURRENT WEIGHT</span>
          <h2>
            {latest?.weight ?? data.profile.weight} <small>kg</small>
          </h2>
          <p className="muted">Goal: {data.profile.goalWeight} kg</p>
        </div>
        <div className="card">
          <Target size={19} />
          <span>YOUR GOAL</span>
          <h2>{data.profile.goal}</h2>
          <p className="muted">Keep showing up.</p>
        </div>
      </div>
      <div className="card weight-entry">
        <div>
          <p className="eyebrow">WEIGHT CHECK-IN</p>
          <h2>Log your weight</h2>
          <p className="muted">Record a check-in whenever you like.</p>
        </div>
        <div className="weight-input">
          <input
            type="number"
            min="1"
            max="500"
            step="0.1"
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
          />
          <span>kg</span>
          <button
            className="primary"
            onClick={() => {
              const w = safeNumber(weight, 1, 500);
              if (w) {
                setData((d) => ({
                  ...d,
                  profile: { ...d.profile, weight: w },
                  weights: [
                    ...d.weights.filter((x) => x.date !== today()),
                    { date: today(), weight: w },
                  ],
                }));
              }
            }}
          >
            Save weight
          </button>
        </div>
      </div>
      <div className="section-head">
        <div>
          <p className="eyebrow">YOUR HISTORY</p>
          <h2>Weight history</h2>
        </div>
      </div>
      {data.weights.length ? (
        <div className="card history">
          {[...data.weights]
            .sort((a, b) => b.date.localeCompare(a.date))
            .map((w) => (
              <div key={w.date}>
                <span>
                  {new Date(w.date + 'T12:00:00').toLocaleDateString('en', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </span>
                <b>{w.weight} kg</b>
              </div>
            ))}
        </div>
      ) : (
        <div className="empty card">
          <Weight size={22} />
          <h3>No check-ins yet</h3>
          <p className="muted">Your weight history will appear here.</p>
        </div>
      )}
    </>
  );
}
function StatsPanel({ foods, target }: { foods: Food[]; target: number }) {
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const key = d.toISOString().slice(0, 10);
    const kcal = foods.filter((f) => f.date === key).reduce((a, f) => a + f.calories, 0);
    return {
      key,
      label: d.toLocaleDateString('en', { weekday: 'short' }),
      kcal,
      over: kcal > target,
    };
  });
  const max = Math.max(1, ...days.map((d) => d.kcal));
  const logged = foods.length;
  const average = logged
    ? Math.round(
        foods.reduce((a, f) => a + f.calories, 0) /
          Math.max(1, new Set(foods.map((f) => f.date)).size),
      )
    : 0;
  return (
    <div className="card stats-panel">
      <div className="settings-title">
        <div>
          <h2>Nutrition statistics</h2>
          <p className="muted">Your last 7 days of logged calories.</p>
        </div>
        <BarChart3 size={19} />
      </div>
      <div className="stats-metrics">
        <div>
          <span>LOGGED ENTRIES</span>
          <b>{logged}</b>
        </div>
        <div>
          <span>DAILY AVG. ON LOGGED DAYS</span>
          <b>
            {fmt(average)} <small>kcal</small>
          </b>
        </div>
      </div>
      <div className="weekly-bars">
        {days.map((d) => (
          <div key={d.key}>
            <div className={`weekly-bar-track ${d.over ? 'over-goal' : ''}`}>
              <i style={{ height: `${Math.max(3, (d.kcal / max) * 100)}%` }} />
            </div>
            <b>{d.kcal ? fmt(d.kcal) : '—'}</b>
            <span>{d.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
function SettingsPage({
  profile,
  update,
  theme,
  setTheme,
  exportData,
  importData,
  reset,
}: {
  profile: Profile;
  update: (p: Partial<Profile>) => void;
  theme: 'dark' | 'light';
  setTheme: (v: 'dark' | 'light') => void;
  exportData: () => void;
  importData: (f: File) => void;
  reset: () => void;
}) {
  return (
    <>
      <div className="page-head">
        <div>
          <p className="eyebrow">MAKE KAONARY YOURS</p>
          <h1>
            App <em>settings.</em>
          </h1>
          <p className="muted">Manage your profile, goals, and personal data.</p>
        </div>
      </div>
      <div className="settings-section card">
        <div className="settings-title">
          <div>
            <h2>Profile & goals</h2>
            <p className="muted">Update your personal details and daily targets.</p>
          </div>
          <Target size={19} />
        </div>
        <div className="field-grid">
          <Field
            label="Name"
            value={profile.name}
            onChange={(v) => update({ name: v.slice(0, 40) })}
            placeholder="e.g. Alex"
          />
          <label className="field">
            <span>Gender</span>
            <select
              value={profile.gender}
              onChange={(e) => update({ gender: e.target.value as Profile['gender'] })}
            >
              <option>Male</option>
              <option>Female</option>
            </select>
          </label>
          <Field label="Age (optional)" value={profile.age} onChange={(v) => update({ age: v })} />
          <Field
            label="Height in cm (optional)"
            value={profile.height}
            onChange={(v) => update({ height: v })}
          />
          <Field
            label="Current weight (kg)"
            value={String(profile.weight)}
            onChange={(v) => update({ weight: safeNumber(v, 1, 500) })}
            type="number"
          />
          <Field
            label="Goal weight (kg)"
            value={String(profile.goalWeight)}
            onChange={(v) => update({ goalWeight: safeNumber(v, 1, 500) })}
            type="number"
          />
          <label className="field">
            <span>Goal</span>
            <select
              value={profile.goal}
              onChange={(e) => update({ goal: e.target.value as Profile['goal'] })}
            >
              {['Build muscle', 'Lose weight', 'Maintain weight'].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          {(
            [
              ['Calories (kcal)', 'calories'],
              ['Protein (g)', 'protein'],
              ['Carbs (g)', 'carbs'],
              ['Fat (g)', 'fat'],
            ] as const
          ).map(([label, key]) => (
            <Field
              key={key}
              label={label}
              value={String(profile[key])}
              onChange={(v) => update({ [key]: safeNumber(v, 0, 10000) } as Partial<Profile>)}
              type="number"
            />
          ))}
        </div>
      </div>
      <div className="settings-section card">
        <div className="settings-title">
          <div>
            <h2>Appearance</h2>
            <p className="muted">Choose the theme that feels right.</p>
          </div>
          <Sun size={19} />
        </div>
        <div className="theme-options">
          <button className={theme === 'dark' ? 'chosen' : ''} onClick={() => setTheme('dark')}>
            <Moon size={17} /> Dark mode
          </button>
          <button className={theme === 'light' ? 'chosen' : ''} onClick={() => setTheme('light')}>
            <Sun size={17} /> Light mode
          </button>
        </div>
      </div>
      <div className="settings-section card">
        <div className="settings-title">
          <div>
            <h2>Data & privacy</h2>
            <p className="muted">Your data is stored in this browser on this device.</p>
          </div>
          <ShieldCheck size={19} />
        </div>
        <div className="privacy-note">
          <LockKeyhole size={18} />
          <p>
            <b>Private by design.</b> Kaonary does not use accounts, analytics, or a remote
            database. Browser storage is not encrypted by default. Keep your device locked and
            protect exported backups.
          </p>
        </div>
        <div className="settings-actions">
          <button className="secondary" onClick={exportData}>
            <Download size={16} /> Export backup
          </button>
          <label className="secondary upload-btn">
            Import backup
            <input
              type="file"
              accept="application/json,.json"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) importData(f);
                e.currentTarget.value = '';
              }}
            />
          </label>
        </div>
        <button className="danger-action" onClick={reset}>
          <Trash2 size={16} /> Delete all app data
        </button>
      </div>
      <p className="version-note">KAONARY · VERSION 1.0.0 · YOUR DATA STAYS YOURS</p>
    </>
  );
}

function ConfirmModal({
  title,
  message,
  confirmLabel,
  onClose,
  onConfirm,
}: {
  title: string;
  message: string;
  confirmLabel: string;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="confirm-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
      >
        <div className="confirm-icon">
          <Trash2 size={22} />
        </div>
        <h2 id="confirm-title">{title}</h2>
        <p>{message}</p>
        <div className="confirm-actions">
          <button className="secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="danger-confirm" onClick={onConfirm}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
function CelebrationModal({ onClose }: { onClose: () => void }) {
  return (
    <div
      className="modal-backdrop celebration-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="confirm-modal celebration-modal" role="dialog" aria-modal="true">
        <div className="celebration-icon">🎉</div>
        <p className="eyebrow">DAILY GOAL ACHIEVED</p>
        <h2>You did it!</h2>
        <p>You reached your calorie goal for today. Keep building those consistent habits.</p>
        <button className="primary full-btn" onClick={onClose}>
          Awesome!
        </button>
      </div>
    </div>
  );
}
export default App;

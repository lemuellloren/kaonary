import { useEffect, useState } from 'react';
import type { CSSProperties } from 'react';
import {
  ArrowRight,
  BookOpen,
  Flame,
  Home,
  House,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Target,
  TrendingUp,
  Utensils,
  UserRound,
  X,
} from 'lucide-react';
import type { AppState as State } from './types/app';
import type { Food } from './types/food';
import type { Profile } from './types/profile';
import { defaults, readState, STORAGE_KEY, normalizeAppState } from './services/storage/storage';
import { today } from './utils/date';
import { safeNumber, fmt } from './utils/number';
import { Onboarding } from './features/onboarding/Onboarding';
import { DateNav } from './components/ui/DateNav';
import { MacroCard, FoodList, RecentFoods } from './features/dashboard/components/DashboardParts';
import { FoodModal } from './features/food/FoodModal';
import { Progress } from './features/progress/Progress';
import { SettingsPage } from './features/settings/SettingsPage';
import { ConfirmModal, CelebrationModal } from './components/ui/Modals';
import { MealPresets } from './features/meals/MealPresets';

const normalizeFoodName = (name: string) => name.trim().toLowerCase();

function App() {
  const [data, setData] = useState<State>(readState);
  const [tab, setTab] = useState<'home' | 'diary' | 'progress' | 'settings'>('home');
  const [date, setDate] = useState(today());
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<Food | null>(null);
  const [notice, setNotice] = useState('');
  const [search, setSearch] = useState('');
  const [diaryPage, setDiaryPage] = useState(1);
  const diaryPageSize = 5;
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
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      setNotice('Storage is full. Export a backup and remove older records.');
    }
  }, [data]);

  useEffect(() => {
    setDiaryPage(1);
  }, [date, search]);

  useEffect(() => {
    if (!notice) return;

    const timeout = window.setTimeout(() => {
      setNotice('');
    }, 4000);

    return () => window.clearTimeout(timeout);
  }, [notice]);

  const updateProfile = (patch: Partial<Profile>) =>
    setData((d) => ({ ...d, profile: { ...d.profile, ...patch } }));

  const dayFoods = data.foods.filter((f) => f.date === date);

  const filteredDayFoods = dayFoods.filter((food) =>
    food.name.toLowerCase().includes(search.trim().toLowerCase()),
  );

  const totalDiaryPages = Math.max(1, Math.ceil(filteredDayFoods.length / diaryPageSize));
  const currentDiaryPage = Math.min(diaryPage, totalDiaryPages);

  const paginatedDayFoods = filteredDayFoods.slice(
    (currentDiaryPage - 1) * diaryPageSize,
    currentDiaryPage * diaryPageSize,
  );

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
    if (date !== today() || totals.calories < data.profile.calories || totals.calories <= 0) {
      return;
    }

    const key = `kaonary.goal-celebrated.${date}`;
    try {
      if (!localStorage.getItem(key)) {
        localStorage.setItem(key, '1');
        setCelebration(true);
      }
    } catch {
      setCelebration(true);
    }
  }, [totals.calories, data.profile.calories, date]);

  const saveFood = (food: Omit<Food, 'id' | 'date'> & { id?: string }): string | null => {
    const item: Food = {
      id: food.id && food.id.length <= 80 ? food.id : crypto.randomUUID(),
      date,
      name: food.name.trim().slice(0, 80),
      meal: ['Breakfast', 'Lunch', 'Dinner', 'Snack'].includes(food.meal)
        ? (food.meal as Food['meal'])
        : 'Snack',
      calories: safeNumber(String(food.calories), 0, 10000),
      protein: safeNumber(String(food.protein), 0, 1000),
      carbs: safeNumber(String(food.carbs), 0, 1000),
      fat: safeNumber(String(food.fat), 0, 1000),
    };

    if (!item.name) {
      return 'Please enter a food name.';
    }

    const duplicate = data.foods.some(
      (existingFood) =>
        existingFood.date === date &&
        normalizeFoodName(existingFood.name) === normalizeFoodName(item.name) &&
        existingFood.id !== item.id,
    );

    if (duplicate) {
      return `${item.name} is already logged for this date.`;
    }

    setData((d) => ({
      ...d,
      foods: food.id ? d.foods.map((f) => (f.id === food.id ? item : f)) : [item, ...d.foods],
    }));

    setModal(false);
    setEditing(null);
    setNotice(food.id ? 'Food entry updated successfully.' : 'Food added successfully.');

    return null;
  };

  const saveMealPreset = (name: string, foods: Omit<Food, 'id' | 'date'>[]) => {
    const cleanName = name.trim().slice(0, 40);
    const uniqueFoods = foods.filter(
      (food, index, list) =>
        list.findIndex((item) => normalizeFoodName(item.name) === normalizeFoodName(food.name)) ===
        index,
    );

    if (!cleanName || !uniqueFoods.length) return;

    setData((d) => ({
      ...d,
      mealPresets: [
        {
          id: crypto.randomUUID(),
          name: cleanName,
          foods: uniqueFoods,
          createdAt: new Date().toISOString(),
        },
        ...d.mealPresets,
      ],
    }));

    setNotice(
      uniqueFoods.length < foods.length
        ? 'Preset saved. Duplicate foods were skipped.'
        : 'Meal preset saved successfully.',
    );
  };

  const addMealPreset = (preset: State['mealPresets'][number]) => {
    const existingNames = new Set(
      data.foods.filter((food) => food.date === date).map((food) => normalizeFoodName(food.name)),
    );

    const uniqueFoods = preset.foods.filter((food) => {
      const key = normalizeFoodName(food.name);

      if (!key || existingNames.has(key)) return false;

      existingNames.add(key);
      return true;
    });

    if (!uniqueFoods.length) {
      setNotice('All foods in this preset are already in your diary.');
      return;
    }

    const newFoods: Food[] = uniqueFoods.map((food) => ({
      ...food,
      id: crypto.randomUUID(),
      date,
    }));

    setData((current) => ({
      ...current,
      foods: [...newFoods, ...current.foods],
    }));

    setSearch('');
    setTab('diary');

    setNotice(
      uniqueFoods.length < preset.foods.length
        ? `Added ${uniqueFoods.length} food(s). Duplicates were skipped.`
        : `${preset.name} added to your diary.`,
    );
  };

  const updateMealPreset = (preset: State['mealPresets'][number]) => {
    setData((d) => ({
      ...d,
      mealPresets: d.mealPresets.map((item) =>
        item.id === preset.id ? { ...item, name: preset.name.trim().slice(0, 40) } : item,
      ),
    }));

    setNotice('Meal preset updated.');
  };

  const deleteMealPreset = (id: string) => {
    setData((d) => ({
      ...d,
      mealPresets: d.mealPresets.filter((preset) => preset.id !== id),
    }));

    setNotice('Meal preset deleted.');
  };

  const removeFood = (id: string) =>
    setConfirmAction({
      title: 'Delete food entry?',
      message: 'This food entry will be permanently removed from your diary.',
      confirmLabel: 'Delete entry',
      onConfirm: () =>
        setData((d) => ({
          ...d,
          foods: d.foods.filter((f) => f.id !== id),
        })),
    });

  const exportData = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kaonary-backup-${today()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const importData = (file: File) => {
    if (!file.name.toLowerCase().endsWith('.json') || file.size > 5 * 1024 * 1024) {
      setNotice('Choose a valid JSON backup no larger than 5 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => setNotice('The backup file could not be read.');
    reader.onload = () => {
      try {
        const parsed: unknown = JSON.parse(String(reader.result));
        const imported = normalizeAppState(parsed);

        setConfirmAction({
          title: 'Import backup?',
          message: `This will replace your current Kaonary data with ${imported.foods.length} food entries and ${imported.weights.length} weight records.`,
          confirmLabel: 'Import backup',
          onConfirm: () => {
            setData({ ...imported, onboarded: true });
            setNotice('Backup imported successfully.');
          },
        });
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
            <UserRound size={18} />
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
                  <div className="ring" style={{ '--progress': `${progress}%` } as CSSProperties}>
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
              foods={dayFoods.slice(0, 5)}
              onEdit={(f) => {
                setEditing(f);
                setModal(true);
              }}
              onDelete={removeFood}
            />

            {dayFoods.length > 5 && (
              <button
                className="text-action"
                onClick={() => {
                  setSearch('');
                  setTab('diary');
                }}
              >
                View all foods <ArrowRight size={14} />
              </button>
            )}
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
              foods={paginatedDayFoods}
              onEdit={(f) => {
                setEditing(f);
                setModal(true);
              }}
              onDelete={removeFood}
            />

            {filteredDayFoods.length > 0 && (
              <div className="diary-pagination">
                <span>
                  Showing {(currentDiaryPage - 1) * diaryPageSize + 1}–
                  {Math.min(currentDiaryPage * diaryPageSize, filteredDayFoods.length)} of{' '}
                  {filteredDayFoods.length} entries
                </span>

                {totalDiaryPages > 1 && (
                  <div className="diary-pagination-controls">
                    <button
                      className="secondary"
                      disabled={currentDiaryPage === 1}
                      onClick={() => setDiaryPage(currentDiaryPage - 1)}
                    >
                      Previous
                    </button>

                    <span>
                      {currentDiaryPage} / {totalDiaryPages}
                    </span>

                    <button
                      className="secondary"
                      disabled={currentDiaryPage === totalDiaryPages}
                      onClick={() => setDiaryPage(currentDiaryPage + 1)}
                    >
                      Next
                    </button>
                  </div>
                )}
              </div>
            )}

            <section className="section-head">
              <div>
                <p className="eyebrow">YOUR FOOD LIBRARY</p>
                <h2>Previously logged</h2>
              </div>
            </section>

            <RecentFoods foods={data.foods} onAdd={(f) => saveFood({ ...f, id: undefined })} />

            <MealPresets
              presets={data.mealPresets}
              dayFoods={dayFoods}
              onSavePreset={saveMealPreset}
              onAddPreset={addMealPreset}
              onUpdatePreset={updateMealPreset}
              onDeletePreset={deleteMealPreset}
            />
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
                  try {
                    localStorage.removeItem(STORAGE_KEY);
                  } catch {
                    // State is still reset in memory if browser storage is unavailable.
                  }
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
          <House size={19} />
          <span>Today</span>
        </button>
        <button className={tab === 'diary' ? 'selected' : ''} onClick={() => setTab('diary')}>
          <BookOpen size={19} />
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
          <TrendingUp size={19} />
          <span>Progress</span>
        </button>
        <button className={tab === 'settings' ? 'selected' : ''} onClick={() => setTab('settings')}>
          <UserRound size={19} />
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

export default App;

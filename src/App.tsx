import { useEffect, useState } from 'react';
import type { CSSProperties } from 'react';
import {
  ArrowRight,
  BookOpen,
  Droplets,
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
import type { AppState as State, WaterEntry } from './types/app';
import type { Food } from './types/food';
import type { Profile } from './types/profile';
import { defaults, readState, STORAGE_KEY, normalizeAppState } from './services/storage/storage';
import { today } from './utils/date';
import { safeNumber, fmt } from './utils/number';
import { Onboarding } from './features/onboarding/Onboarding';
import { DateNav } from './components/ui/DateNav';
import { PageHeader } from './components/ui/PageHeader';
import { KaryToast } from './components/ui/KaryToast';
import { MacroCard, FoodList, RecentFoods } from './features/dashboard/components/DashboardParts';
import { FoodModal } from './features/food/FoodModal';
import { Progress } from './features/progress/Progress';
import { SettingsPage } from './features/settings/SettingsPage';
import { ConfirmModal, CelebrationModal } from './components/ui/Modals';
import { MealPresets } from './features/meals/MealPresets';
import { WaterTracker } from './features/water/WaterTracker';
import { WaterSummary } from './features/dashboard/components/WaterSummary';
import './App.css';

const normalizeFoodName = (name: string) => name.trim().toLowerCase();

function App() {
  const [data, setData] = useState<State>(readState);
  const [tab, setTab] = useState<'home' | 'diary' | 'water' | 'progress' | 'settings'>('home');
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
  const dayWaterEntries = data.waterIntakes.filter((entry) => entry.date === date);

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

  const calorieGoal = Math.max(1, data.profile.calories);
  const actualCalorieProgress = Math.round((totals.calories / calorieGoal) * 100);
  const progress = Math.min(100, actualCalorieProgress);
  const overGoal = totals.calories > data.profile.calories;

  const calorieStatusText =
    totals.calories > data.profile.calories
      ? `${fmt(totals.calories - data.profile.calories)} kcal over your goal`
      : totals.calories === data.profile.calories
        ? 'Daily calorie goal reached.'
        : `${fmt(data.profile.calories - totals.calories)} kcal left to reach your goal`;

  useEffect(() => {
    const goalReached = totals.calories >= data.profile.calories && totals.calories > 0;

    if (date !== today() || !goalReached) {
      return;
    }

    const key = `kaonary.goal-celebrated.${date}`;

    try {
      if (localStorage.getItem(key)) return;

      localStorage.setItem(key, '1');
    } catch {
      // Continue showing the celebration if storage is unavailable.
    }

    setNotice('');
    setCelebration(true);
  }, [totals.calories, data.profile.calories, date]);

  const addWater = (amount: number) => {
    const entry: WaterEntry = {
      id: crypto.randomUUID(),
      date,
      amount: safeNumber(amount, 1, 5000),
      createdAt: new Date().toISOString(),
    };

    setData((d) => ({
      ...d,
      waterIntakes: [entry, ...d.waterIntakes],
    }));

    setNotice(`${fmt(entry.amount)} mL water added.`);
  };

  const deleteWater = (id: string) => {
    setConfirmAction({
      title: 'Delete water entry?',
      message: 'This water intake entry will be permanently removed.',
      confirmLabel: 'Delete entry',
      onConfirm: () => {
        setData((d) => ({
          ...d,
          waterIntakes: d.waterIntakes.filter((entry) => entry.id !== id),
        }));

        setNotice('Water entry deleted.');
      },
    });
  };

  const updateWaterGoal = (goal: number) => {
    setData((d) => ({
      ...d,
      waterGoal: goal,
    }));

    setNotice('Daily water goal updated.');
  };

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

    if (!cleanName || foods.length === 0) {
      setNotice('Enter a preset name and select at least one food.');
      return false;
    }

    const duplicate = data.mealPresets.some(
      (preset) => normalizeFoodName(preset.name) === normalizeFoodName(cleanName),
    );

    if (duplicate) {
      setNotice(`A preset named "${cleanName}" already exists.`);
      return false;
    }

    const preset = {
      id: crypto.randomUUID(),
      name: cleanName,
      foods,
      createdAt: new Date().toISOString(),
    };

    setData((d) => ({
      ...d,
      mealPresets: [preset, ...d.mealPresets],
    }));

    setNotice('Meal preset saved successfully.');
    return true;
  };

  const addMealPreset = (preset: State['mealPresets'][number]) => {
    if (!preset.foods.length) {
      setNotice('This preset has no foods to add.');
      return;
    }

    const newFoods: Food[] = preset.foods.map((food) => ({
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

    setNotice(`${preset.name} added to your diary.`);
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
      onConfirm: () => {
        setData((d) => ({
          ...d,
          foods: d.foods.filter((f) => f.id !== id),
        }));

        setNotice('Food entry deleted.');
      },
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
          message: `This will replace your current Kaonary data with ${imported.foods.length} food entries, ${imported.weights.length} weight records, and ${imported.waterIntakes.length} water entries.`,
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
              ['water', Droplets, 'Water tracker'],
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
            <PageHeader
              page="dashboard"
              eyebrow="YOUR DAILY CHECK-IN"
              title={
                <>
                  Good day, {data.profile.name.trim().split(' ')[0] || 'there'}.{' '}
                  <em>Let's fuel up.</em>
                </>
              }
              message="Let's get stronger, bro!"
            >
              <DateNav
                date={date}
                setDate={setDate}
                foods={data.foods}
                calorieGoal={data.profile.calories}
              />
            </PageHeader>

            <section className="overview-grid">
              <div className={`card calorie-card ${overGoal ? 'over-goal' : ''}`}>
                <div className="card-top calorie-card-top">
                  <div className="calorie-card-heading">
                    <div className="calorie-card-icon">
                      <Flame size={20} />
                    </div>
                    <div>
                      <span className="eyebrow">DAILY NUTRITION</span>
                      <h2>Calories</h2>
                    </div>
                  </div>
                </div>

                <div className="calorie-row">
                  <div>
                    <strong>{fmt(Math.max(0, data.profile.calories - totals.calories))}</strong>
                    <span>kcal remaining</span>
                    <p className="muted calorie-status">{calorieStatusText}</p>
                  </div>

                  <div className="ring" style={{ '--progress': `${progress}%` } as CSSProperties}>
                    <div>
                      <b>{actualCalorieProgress}%</b>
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

            <div className="home-hydration-section">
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

              <WaterSummary
                goal={data.waterGoal}
                entries={dayWaterEntries}
                onAdd={addWater}
                onOpen={() => setTab('water')}
              />
            </div>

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
            <PageHeader
              page="diary"
              eyebrow="YOUR MEALS, YOUR WAY"
              title={
                <>
                  Food <em>diary.</em>
                </>
              }
              message="Fuel your gains."
            >
              <DateNav
                date={date}
                setDate={setDate}
                foods={data.foods}
                calorieGoal={data.profile.calories}
              />
            </PageHeader>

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

        {tab === 'water' && (
          <>
            <PageHeader
              page="water"
              eyebrow="STAY HYDRATED"
              title={
                <>
                  Water <em>tracker.</em>
                </>
              }
              message="Stay hydrated, bro!"
            >
              <DateNav
                date={date}
                setDate={setDate}
                foods={data.foods}
                calorieGoal={data.profile.calories}
              />
            </PageHeader>

            <WaterTracker
              date={date}
              goal={data.waterGoal}
              entries={dayWaterEntries}
              onAdd={addWater}
              onDelete={deleteWater}
              onGoalChange={updateWaterGoal}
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
                  'This permanently removes your profile, food diary, weight history, and water history from this device. Export a backup first if needed.',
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

        {notice && !celebration && !confirmAction && !modal && (
          <KaryToast key={notice} message={notice} onClose={() => setNotice('')} />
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

        <button className={tab === 'water' ? 'selected' : ''} onClick={() => setTab('water')}>
          <Droplets size={19} />
          <span>Water</span>
        </button>

        <button className={tab === 'progress' ? 'selected' : ''} onClick={() => setTab('progress')}>
          <TrendingUp size={19} />
          <span>Progress</span>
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

import { karyAddress } from './utils/karyMessages';
import { dashboardMessage, diaryMessage, greeting, waterMessage } from './utils/karyMessages';
import { lazy, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Droplets,
  Home,
  House,
  Library,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  TrendingUp,
  Utensils,
  UserRound,
  X,
} from 'lucide-react';
import type { AppState as State, WaterEntry } from './types/app';
import type { Food, Meal } from './types/food';
import type { Profile } from './types/profile';
import { normalizeLibrary } from './services/storage/libraryStorage';
import type { CommitLibrary } from './features/library/libraryFoodUtils';
import { prepareDiaryEntry, type LogServing } from './features/library/diaryLoggingUtils';
import { FeatureBoundary } from './components/ui/FeatureBoundary';
import './components/ui/PeriodToggle.css';
import {
  defaults,
  readState,
  STORAGE_KEY,
  DIARY_FOOD_LIMIT,
  BACKUP_LIMIT,
  backupBlob,
  parseBackup,
} from './services/storage/storage';
import { today } from './utils/date';
import { safeNumber, fmt } from './utils/number';
import { Onboarding } from './features/onboarding/Onboarding';
import { DateNav } from './components/ui/DateNav';
import { PageHeader } from './components/ui/PageHeader';
import { KaryToast } from './components/ui/KaryToast';
import {
  NutritionSummary,
  GroupedFoodList,
  RecentFoods,
} from './features/dashboard/components/DashboardParts';
import { FoodModal } from './features/food/FoodModal';
import { SettingsPage } from './features/settings/SettingsPage';
import { ConfirmModal, CelebrationModal } from './components/ui/Modals';
import { MealPresets } from './features/meals/MealPresets';
import { WaterTracker } from './features/water/WaterTracker';
import { WaterSummary } from './features/dashboard/components/WaterSummary';

import type { NutritionSnapshot } from './features/dashboard/components/nutritionImage';
import { TargetModal } from './features/dashboard/components/TargetModal';

import './App.css';

const LibraryPage = lazy(() =>
  import('./features/library/LibraryPage').then((m) => ({ default: m.LibraryPage })),
);

const Progress = lazy(() =>
  import('./features/progress/Progress').then((m) => ({ default: m.Progress })),
);
const ShareNutritionModal = lazy(() =>
  import('./features/dashboard/components/ShareNutritionModal').then((m) => ({
    default: m.ShareNutritionModal,
  })),
);

const targetsSaved = 'Nutrition targets updated successfully.';

const normalizeFoodName = (name: string) => name.trim().toLowerCase();

function App() {
  const [initial] = useState(readState);
  const [data, setData] = useState<State>(initial.data);
  const [recovery, setRecovery] = useState(initial.recovery);
  const [writeFailed, setWriteFailed] = useState(false);
  const persisted = useRef<State | null>(null);
  const [tab, setTab] = useState<'home' | 'diary' | 'library' | 'water' | 'progress' | 'settings'>(
    'home',
  );
  const [date, setDate] = useState(today());
  const [modal, setModal] = useState<boolean | Meal>(false);
  const [editing, setEditing] = useState<Food | null>(null);
  const [notice, setNotice] = useState('');
  const [search, setSearch] = useState('');
  const diarySearch = useRef<HTMLInputElement>(null);
  const clearDiarySearch = () => {
    setSearch('');
    diarySearch.current?.focus();
  };

  const [confirmAction, setConfirmAction] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    onConfirm: () => void;
  } | null>(null);

  const [shareSnapshot, setShareSnapshot] = useState<NutritionSnapshot | null>(null);
  useEffect(() => {
    if (tab !== 'home') setShareSnapshot(null);
  }, [tab]);
  const [editingTargets, setEditingTargets] = useState(false);
  const [celebration, setCelebration] = useState(false);

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = data.theme;
    if (recovery) {
      if (data !== initial.data) setNotice('Saving is paused. Changes are temporary.');
      return;
    }
    if (persisted.current === data) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      persisted.current = data;
      setWriteFailed(false);
    } catch {
      setWriteFailed(true);
      setNotice('Could not save changes. Export a backup before leaving.');
    }
  }, [data, recovery, initial]);

  useEffect(() => {
    if (!notice || celebration) return;

    const timeout = window.setTimeout(() => {
      setNotice('');
    }, 4000);

    return () => window.clearTimeout(timeout);
  }, [notice, celebration]);

  const updateProfile = (patch: Partial<Profile>) =>
    setData((d) => ({ ...d, profile: { ...d.profile, ...patch } }));

  const dayFoods = data.foods.filter((f) => f.date === date);
  const dayWaterEntries = data.waterIntakes.filter((entry) => entry.date === date);
  const waterTotal = dayWaterEntries.reduce((sum, entry) => sum + entry.amount, 0);
  const historical = date < today();

  const totals = dayFoods.reduce(
    (a, f) => ({
      calories: a.calories + f.calories,
      protein: a.protein + f.protein,
      carbs: a.carbs + f.carbs,
      fat: a.fat + f.fat,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 },
  );

  const libraryFeedback = useRef('');
  const celebrateGoal = useCallback(
    (day: string, calories: number) => {
      const goalReached = calories >= data.profile.calories && calories > 0;

      if (day !== today() || !goalReached) {
        return;
      }

      const key = `kaonary.goal-celebrated.${day}`;

      try {
        if (localStorage.getItem(key)) return;

        localStorage.setItem(key, '1');
      } catch {
        // Continue showing the celebration if storage is unavailable.
      }

      // Keep target and Library confirmations until the celebration closes.
      setNotice((message) =>
        message === targetsSaved || message === libraryFeedback.current ? message : '',
      );
      setCelebration(true);
    },
    [data.profile.calories],
  );
  useEffect(() => celebrateGoal(date, totals.calories), [celebrateGoal, date, totals.calories]);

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

  const undoLastWater = () => {
    // addWater prepends entries, and filtering by date preserves that order.
    const latest = dayWaterEntries[0];
    if (!latest) return;

    setData((d) => {
      const index = d.waterIntakes.findIndex(
        (entry) => entry.date === date && entry.id === latest.id,
      );
      if (index === -1) return d;

      const waterIntakes = [...d.waterIntakes];
      waterIntakes.splice(index, 1);
      return { ...d, waterIntakes };
    });

    setNotice(`Last ${fmt(latest.amount)} mL water entry removed.`);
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

    const original = food.id ? data.foods.find((entry) => entry.id === food.id) : undefined;
    const unchanged = original && normalizeFoodName(original.name) === normalizeFoodName(item.name);
    const duplicate =
      !unchanged &&
      data.foods.some(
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

  const download = (blob: Blob, kind: 'backup' | 'recovery') => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');

    a.href = url;
    a.download = `kaonary-${kind}-${today()}.json`;

    document.body.appendChild(a);
    a.click();
    a.remove();

    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const commitSnapshot = (next: State, message: string): string | null => {
    if (recovery) return 'Saving is paused. Restore a valid backup first.';
    try {
      backupBlob(next);
    } catch {
      return 'This change would exceed the 5 MB backup limit. Reduce your saved data first.';
    }
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (persisted.current && saved !== JSON.stringify(persisted.current))
        return 'Saved data changed elsewhere. Reload before saving changes.';
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      return 'Could not save this change. Check available browser storage and retry.';
    }
    persisted.current = next;
    setWriteFailed(false);
    setData(next);
    setNotice(message);
    return null;
  };

  const commitLibrary: CommitLibrary = (library, message) => {
    if (recovery) return 'Saving is paused. Restore a valid backup before changing the Library.';
    const next = { ...data, library };
    try {
      next.library = normalizeLibrary(library);
    } catch {
      return 'Invalid food library data. Check the food details and try again.';
    }

    return commitSnapshot(next, message);
  };

  const logServing: LogServing = (request) => {
    if (recovery) return 'Restore a valid backup before logging food.';
    if (!persisted.current)
      return 'Could not verify saved data. Check browser storage and reload before logging.';
    if (data.foods.length >= DIARY_FOOD_LIMIT)
      return 'Your Diary has reached the 20,000 entry limit.';
    const entry = prepareDiaryEntry(data.library, request);
    if (typeof entry === 'string') return entry;
    const foods = [entry, ...data.foods];
    const destination = entry.date === date ? '' : ' on ' + entry.date;
    const message = entry.name + ' added to ' + entry.meal + destination + '.';
    const error = commitSnapshot({ ...data, foods }, message);
    if (error) return error;
    libraryFeedback.current = message;
    // The normal goal effect only observes the globally selected day.
    if (entry.date !== date && entry.date === today()) {
      const total = foods.reduce((sum, f) => (f.date === entry.date ? sum + f.calories : sum), 0);
      celebrateGoal(entry.date, total);
    }
    return null;
  };

  const exportData = () => {
    try {
      download(backupBlob(data), 'backup');
    } catch {
      setNotice('Backup exceeds the 5 MB import limit. Reduce the data size before exporting.');
    }
  };

  const importData = (file: File) => {
    if (!file.name.toLowerCase().endsWith('.json') || file.size > BACKUP_LIMIT) {
      setNotice('Choose a valid JSON backup no larger than 5 MB.');
      return;
    }

    const reader = new FileReader();

    reader.onerror = () => setNotice('The backup file could not be read.');

    reader.onload = () => {
      try {
        const imported = parseBackup(String(reader.result));
        const { library } = imported;
        const clearsLibrary =
          (data.library.foods.length || data.library.restaurants.length) &&
          !library.foods.length &&
          !library.restaurants.length;
        const warning = recovery
          ? ' This will overwrite the protected original data.'
          : clearsLibrary
            ? ' This backup has no Library records. Your current Library and favorites will be erased.'
            : '';

        setConfirmAction({
          title: 'Import backup?',
          message: `Replace all data with ${imported.foods.length} diary entries, ${imported.weights.length} weight records, ${imported.waterIntakes.length} water entries, ${imported.mealPresets.length} meal presets, ${library.foods.length} Library foods and ${library.restaurants.length} restaurants?${warning}`,
          confirmLabel: 'Import backup',
          onConfirm: () => {
            try {
              localStorage.setItem(STORAGE_KEY, JSON.stringify(imported));
            } catch {
              setNotice('Could not save the backup. Your existing data was not replaced.');
              return;
            }
            persisted.current = imported;
            setRecovery(null);
            setWriteFailed(false);
            setData(imported);
            setNotice('Backup imported successfully.');
          },
        });
      } catch {
        setNotice('That backup file is invalid or unsupported.');
      }
    };

    reader.readAsText(file);
  };

  const storageWarning = (recovery || writeFailed) && (
    <div className="card" role="alert">
      {recovery ? (
        <>
          {recovery} Changes are temporary. Import a valid backup in Settings to resume saving.
          <button
            type="button"
            className="text-action"
            onClick={() => {
              try {
                const raw = localStorage.getItem(STORAGE_KEY);
                if (raw === null) throw new Error();
                download(new Blob([raw], { type: 'application/json' }), 'recovery');
              } catch {
                setNotice('Could not read the original storage.');
              }
            }}
          >
            Download original data
          </button>
        </>
      ) : (
        'Changes are not saved. Export a backup before leaving.'
      )}
    </div>
  );

  if (!data.onboarded)
    return (
      <>
        {storageWarning}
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
      </>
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
              ['library', Library, 'Food library'],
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

      <main className={`main${tab === 'home' ? ' main-home' : ''}`}>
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

        {storageWarning}
        {tab === 'home' && (
          <>
            <div className="home-header">
              <PageHeader
                page="dashboard"
                eyebrow="YOUR DAILY CHECK-IN"
                title={
                  <>
                    {greeting(new Date().getHours())},{' '}
                    <em>{data.profile.name.trim().split(/\s+/)[0] || 'there'}!</em>
                  </>
                }
                message={dashboardMessage({
                  historical,
                  entries: dayFoods.length,
                  calories: totals.calories,
                  target: data.profile.calories,
                  water: waterTotal,
                  waterGoal: data.waterGoal,
                })}
              >
                <DateNav
                  date={date}
                  setDate={setDate}
                  foods={data.foods}
                  calorieGoal={data.profile.calories}
                />
              </PageHeader>
            </div>

            <div className="home-tracking-grid">
              <NutritionSummary
                totals={totals}
                targets={data.profile}
                onEditTargets={() => setEditingTargets(true)}
                onShare={() => {
                  if (shareSnapshot) return;
                  const { calories, protein, carbs, fat } = data.profile;
                  setShareSnapshot({
                    address: karyAddress(data.profile.gender),
                    date,
                    totals,
                    targets: { calories, protein, carbs, fat },
                    water: waterTotal,
                    waterGoal: data.waterGoal,
                  });
                }}
              />

              <WaterSummary
                goal={data.waterGoal}
                entries={dayWaterEntries}
                onAdd={addWater}
                onUndo={undoLastWater}
                onOpen={() => setTab('water')}
              />
            </div>

            <section className="section-head">
              <div>
                <p className="eyebrow">TODAY'S FUEL</p>
                <h2>Today's meals</h2>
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

            <GroupedFoodList
              key={date}
              foods={dayFoods}
              onAdd={(meal) => {
                setEditing(null);
                setModal(meal);
              }}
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
              message={diaryMessage(dayFoods, historical)}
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

            <p className="diary-entry-count">
              {dayFoods.length} food {dayFoods.length === 1 ? 'entry' : 'entries'} logged
            </p>

            <div className="search-box card">
              <Search size={17} />

              <input
                ref={diarySearch}
                aria-label="Search foods for the selected date"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search foods in this diary..."
              />

              <button className="icon-btn" aria-label="Clear search" onClick={clearDiarySearch}>
                <X size={15} />
              </button>
            </div>

            <GroupedFoodList
              key={date}
              foods={dayFoods}
              search={{ query: search, onClear: clearDiarySearch }}
              onAdd={(meal) => {
                setEditing(null);
                setModal(meal);
              }}
              onEdit={(f) => {
                setEditing(f);
                setModal(true);
              }}
              onDelete={removeFood}
            />

            <section className="section-head">
              <div>
                <p className="eyebrow">RECENT FOODS</p>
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

        {tab === 'library' && (
          <FeatureBoundary name="Food library" onDismiss={() => setTab('home')}>
            <LibraryPage
              selectedDate={date}
              onLog={logServing}
              library={data.library}
              locked={!!recovery}
              commit={commitLibrary}
            />
          </FeatureBoundary>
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
              message={waterMessage(waterTotal, data.waterGoal, historical)}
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

        {tab === 'progress' && (
          <FeatureBoundary name="Progress" onDismiss={() => setTab('home')}>
            <Progress data={data} setData={setData} />
          </FeatureBoundary>
        )}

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
                  'This permanently removes your profile, food diary, meal presets, weight history, water history, Library foods, restaurants and favorites from this device. Export a backup first if needed.',
                confirmLabel: 'Delete all data',
                onConfirm: () => {
                  try {
                    localStorage.removeItem(STORAGE_KEY);
                  } catch {
                    setNotice('Could not delete saved data. Please check browser storage.');
                    return;
                  }

                  persisted.current = defaults;
                  setRecovery(null);
                  setWriteFailed(false);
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

        <button className={tab === 'library' ? 'selected' : ''} onClick={() => setTab('library')}>
          <Library size={19} />
          <span>Library</span>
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

      {tab === 'home' && shareSnapshot && (
        <FeatureBoundary name="Share nutrition" modal onDismiss={() => setShareSnapshot(null)}>
          <ShareNutritionModal snapshot={shareSnapshot} onClose={() => setShareSnapshot(null)} />
        </FeatureBoundary>
      )}

      {editingTargets && (
        <TargetModal
          targets={data.profile}
          onClose={() => setEditingTargets(false)}
          onSave={(targets) => {
            updateProfile(targets);
            setEditingTargets(false);
            setNotice(targetsSaved);
          }}
        />
      )}

      {celebration && (
        <CelebrationModal
          address={karyAddress(data.profile.gender)}
          onClose={() => setCelebration(false)}
        />
      )}

      {modal && (
        <FoodModal
          initial={editing}
          defaultMeal={typeof modal === 'string' ? modal : undefined}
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

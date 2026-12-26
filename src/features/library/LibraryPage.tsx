import { useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ConfirmModal } from '../../components/ui/Modals';
import { LibraryFoodModal } from './LibraryFoodModal';
import { LibraryFoodCard } from './LibraryFoodCard';
import type { Editor, CommitFoods } from './libraryFoodUtils';
import { Plus, Search, Star, Store, Utensils } from 'lucide-react';
import { PageHeader } from '../../components/ui/PageHeader';
import type { FoodLibrary, LibraryFood } from '../../types/library';
import { fmtDecimal } from '../../utils/number';
import './LibraryPage.css';

const tabs = [
  {
    label: 'All foods',
    icon: Utensils,
    title: 'No foods yet',
    message: 'Your personal foods and restaurant menu items will appear here.',
  },
  {
    label: 'Restaurants',
    icon: Store,
    title: 'No restaurants yet',
    message: 'Keep menus from your favorite cafés, carinderias, and restaurants together here.',
  },
  {
    label: 'Favorites',
    icon: Star,
    title: 'No favorites yet',
    message: 'Foods and restaurants you mark as favorites will appear here.',
  },
];

function DeleteFood({
  food,
  onClose,
  onConfirm,
}: {
  food: LibraryFood;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const container = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const root = document.getElementById('root')!;
    const previous = document.activeElement as HTMLElement;
    root.inert = true;
    container.current?.querySelector('button')?.focus();
    return () => {
      root.inert = false;
      previous?.focus({ preventScroll: true });
    };
  }, []);
  return createPortal(
    <div
      className="personal-delete"
      ref={container}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          onClose();
        }
        if (event.key === 'Tab') {
          const buttons = event.currentTarget.querySelectorAll('button');
          event.preventDefault();
          buttons[document.activeElement === buttons[0] ? 1 : 0].focus();
        }
      }}
    >
      <ConfirmModal
        title="Delete food?"
        message={`Remove “${food.name}” from your Food Library? Existing Diary entries and Meal Presets will remain unchanged.`}
        confirmLabel="Delete food"
        onClose={onClose}
        onConfirm={onConfirm}
      />
    </div>,
    document.body,
  );
}

type Props = { library: FoodLibrary; locked: boolean; commit: CommitFoods };
export function LibraryPage({ library, locked, commit }: Props) {
  const [editor, setEditor] = useState<Editor | null>(null);
  const [deleting, setDeleting] = useState<LibraryFood | null>(null);
  const [problem, setProblem] = useState('');
  const addButton = useRef<HTMLButtonElement>(null);
  const records = useRef<HTMLDivElement>(null);
  function removeFood() {
    if (!deleting) return;
    const triggers = Array.from(
      records.current!.querySelectorAll<HTMLButtonElement>('.personal-management > button'),
    );
    const index = foods
      .filter((food) => food.restaurantId === null)
      .findIndex((food) => food.id === deleting.id);
    const next = triggers[index + 1] ?? triggers[index - 1] ?? addButton.current;
    const error = commit(
      library.foods.filter((food) => food.id !== deleting.id || food.restaurantId !== null),
      'Food removed from your library.',
    );
    setDeleting(null);
    if (error) {
      setProblem(error);
      requestAnimationFrame(() =>
        records.current?.querySelector<HTMLElement>('[role="alert"]')?.focus(),
      );
      return;
    }
    requestAnimationFrame(() => next?.focus());
  }

  const [active, setActive] = useState(0);
  const { icon: Icon, title, message } = tabs[active];
  const names = new Map(library.restaurants.map((r) => [r.id, r.name]));
  const counts = new Map<string, number>();
  for (const food of library.foods) {
    if (food.restaurantId) counts.set(food.restaurantId, (counts.get(food.restaurantId) ?? 0) + 1);
  }
  const foods = library.foods.filter((food) => active === 0 || (active === 2 && food.favorite));
  const restaurants = library.restaurants.filter(
    (place) => active === 1 || (active === 2 && place.favorite),
  );

  return (
    <div className="library-page">
      <PageHeader
        page="library"
        eyebrow="YOUR FOOD, YOUR RULES"
        title={
          <>
            Food <em>library.</em>
          </>
        }
        message="Know your fuel, bro!"
      />
      <section className="food-library" aria-label="Food library">
        <div className="search-box card">
          <Search size={17} aria-hidden="true" />
          <input
            type="search"
            placeholder="Search your food library"
            aria-label="Search your food library"
            disabled
          />
        </div>
        <div className="library-actions">
          <button
            type="button"
            disabled={locked}
            ref={addButton}
            className="primary"
            aria-haspopup="dialog"
            onClick={() => {
              setProblem('');
              addButton.current?.focus({ preventScroll: true });
              setEditor({ mode: 'create' });
            }}
          >
            <Plus size={15} />
            Add food
          </button>
          <button type="button" disabled className="secondary">
            <Store size={15} />
            Add restaurant
          </button>
        </div>
        <p className="library-note">Search and restaurant management are coming soon.</p>
        <div className="period-toggle" role="tablist" aria-label="Library categories">
          {tabs.map(({ label }, i) => (
            <button
              key={label}
              type="button"
              role="tab"
              id={'library-tab-' + i}
              aria-selected={active === i}
              aria-controls="library-records"
              tabIndex={active === i ? 0 : -1}
              onClick={() => setActive(i)}
              onKeyDown={(event) => {
                const next = (
                  {
                    ArrowLeft: (i + tabs.length - 1) % tabs.length,
                    ArrowRight: (i + 1) % tabs.length,
                    Home: 0,
                    End: tabs.length - 1,
                  } as Record<string, number>
                )[event.key];
                if (next === undefined) return;
                event.preventDefault();
                setActive(next);
                document.getElementById('library-tab-' + next)?.focus();
              }}
            >
              {label}
            </button>
          ))}
        </div>
        <div
          ref={records}
          id="library-records"
          role="tabpanel"
          aria-labelledby={'library-tab-' + active}
          tabIndex={0}
        >
          {!foods.length && !restaurants.length && (
            <div className="empty card">
              <span className="empty-icon">
                <Icon size={20} aria-hidden="true" />
              </span>
              <h3>{title}</h3>
              <p className="muted">{message}</p>
            </div>
          )}
          {problem && (
            <p role="alert" tabIndex={-1}>
              {problem}
            </p>
          )}
          {foods.map((food) =>
            food.restaurantId === null ? (
              <LibraryFoodCard
                key={food.id}
                food={food}
                locked={locked}
                onAction={(mode) => {
                  setProblem('');
                  if (mode === 'delete') setDeleting(food);
                  else setEditor({ mode, food });
                }}
              />
            ) : (
              <article className="library-item card" key={food.id}>
                <h3>
                  <Utensils size={15} aria-hidden="true" />
                  {food.name}
                  {food.favorite && <Star size={15} aria-label="Favorite" role="img" />}
                </h3>
                <p>
                  {names.get(food.restaurantId)} ·{' '}
                  {food.source[0].toUpperCase() + food.source.slice(1)}
                </p>
                <p>
                  <strong>{fmtDecimal(food.calories)} kcal</strong> per {food.servingQuantity}{' '}
                  {food.servingUnit}
                </p>
                <p>
                  Protein {fmtDecimal(food.protein)} g · Carbs {fmtDecimal(food.carbs)} g · Fat{' '}
                  {fmtDecimal(food.fat)} g
                </p>
              </article>
            ),
          )}
          {restaurants.map((place) => {
            const count = counts.get(place.id) ?? 0;
            return (
              <article className="library-item card" key={place.id}>
                <h3>
                  <Store size={16} aria-hidden="true" />
                  {place.name}
                  {place.favorite && <Star size={15} aria-label="Favorite" role="img" />}
                </h3>
                <p>
                  Restaurant · {count} menu {count === 1 ? 'item' : 'items'}
                </p>
              </article>
            );
          })}
        </div>
      </section>
      {editor && (
        <LibraryFoodModal
          editor={editor}
          foods={library.foods}
          commit={commit}
          onClose={() => setEditor(null)}
          onSaved={() => {
            if (editor.mode !== 'edit') {
              setActive(0);
              requestAnimationFrame(() =>
                records.current
                  ?.querySelector<HTMLButtonElement>('.personal-management > button')
                  ?.focus(),
              );
            }
            setEditor(null);
          }}
        />
      )}
      {deleting && (
        <DeleteFood food={deleting} onClose={() => setDeleting(null)} onConfirm={removeFood} />
      )}
    </div>
  );
}

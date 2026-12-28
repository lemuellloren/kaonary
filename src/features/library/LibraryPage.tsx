import { useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ConfirmModal } from '../../components/ui/Modals';
import { LibraryFoodModal } from './LibraryFoodModal';
import { LibraryFoodCard } from './LibraryFoodCard';
import type { Editor, CommitLibrary } from './libraryFoodUtils';
import { ChevronRight, Plus, Search, Star, Store, Utensils } from 'lucide-react';
import { PageHeader } from '../../components/ui/PageHeader';
import type { FoodLibrary, LibraryFood, Restaurant } from '../../types/library';
import { RestaurantDetail } from './RestaurantDetail';
import { RestaurantModal } from './RestaurantModal';
import { removeRestaurant, menuCount } from './restaurantUtils';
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

function ConfirmRemoval({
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
        title={title}
        message={message}
        confirmLabel={confirmLabel}
        onClose={onClose}
        onConfirm={onConfirm}
      />
    </div>,
    document.body,
  );
}

type Props = { library: FoodLibrary; locked: boolean; commit: CommitLibrary };
export function LibraryPage({ library, locked, commit }: Props) {
  const [editor, setEditor] = useState<Editor | null>(null);
  const [deleting, setDeleting] = useState<LibraryFood | null>(null);
  const [problem, setProblem] = useState('');
  const addButton = useRef<HTMLButtonElement>(null);
  const records = useRef<HTMLDivElement>(null);

  const [selectedRestaurantId, selectRestaurant] = useState<string | null>(null);
  const [restaurantEditor, editRestaurant] = useState<Restaurant | null | undefined>(undefined);
  const [removing, setRemoving] = useState(false);
  const [active, setActive] = useState(0);
  const selected =
    active === 1 ? library.restaurants.find((r) => r.id === selectedRestaurantId) : undefined;
  function changeTab(index: number) {
    setProblem('');
    selectRestaurant(null);
    setActive(index);
  }
  function openRestaurant(id: string) {
    setProblem('');
    setActive(1);
    selectRestaurant(id);
    requestAnimationFrame(() =>
      records.current?.querySelector<HTMLElement>('.restaurant-heading h2')?.focus(),
    );
  }
  function back(id?: string) {
    changeTab(1);
    requestAnimationFrame(() => {
      const buttons = records.current?.querySelectorAll<HTMLButtonElement>('.restaurant-link');
      const match = Array.from(buttons ?? []).find((b) => b.dataset.restaurant === id);
      (match ?? buttons?.[0] ?? document.getElementById('library-tab-1'))?.focus();
    });
  }
  function report(error: string) {
    setProblem(error);
    requestAnimationFrame(() =>
      records.current?.querySelector<HTMLElement>('[role="alert"]')?.focus(),
    );
  }
  function deleteRestaurant() {
    setRemoving(false);
    if (!selected) return;
    const index = library.restaurants.indexOf(selected);
    const next = removeRestaurant(library, selected.id);
    const error = commit(next, 'Restaurant and menu items removed.');
    if (error) return report(error);
    back((next.restaurants[index] ?? next.restaurants[index - 1])?.id);
  }
  function removeFood() {
    if (!deleting) return;
    setDeleting(null);
    if (
      !library.foods.includes(deleting) ||
      (deleting.restaurantId !== null && !names.has(deleting.restaurantId))
    )
      return report('This item is no longer available.');
    const index = foods.indexOf(deleting);
    const error = commit(
      { ...library, foods: library.foods.filter((f) => f.id !== deleting.id) },
      'Food removed from your library.',
    );
    if (error) return report(error);
    requestAnimationFrame(() => {
      const buttons = records.current?.querySelectorAll<HTMLButtonElement>(
        '.personal-card .personal-management > button',
      );
      (
        buttons?.[index] ??
        buttons?.[index - 1] ??
        records.current?.querySelector<HTMLButtonElement>('.restaurant-detail .primary') ??
        addButton.current
      )?.focus();
    });
  }
  const { icon: Icon, title, message } = tabs[active];
  const names = new Map(library.restaurants.map((r) => [r.id, r.name]));
  const counts = new Map<string, number>();
  for (const food of library.foods) {
    if (food.restaurantId) counts.set(food.restaurantId, (counts.get(food.restaurantId) ?? 0) + 1);
  }
  const foods = library.foods.filter((food) =>
    selected ? food.restaurantId === selected.id : active === 0 || (active === 2 && food.favorite),
  );
  const restaurants = library.restaurants.filter(
    (place) => (!selected && active === 1) || (active === 2 && place.favorite),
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
              setEditor({ mode: 'create', restaurantId: null });
            }}
          >
            <Plus size={15} />
            Add food
          </button>
          <button
            type="button"
            disabled={locked}
            aria-haspopup="dialog"
            onClick={() => {
              setProblem('');
              editRestaurant(null);
            }}
            className="secondary"
          >
            <Store size={15} />
            Add restaurant
          </button>
        </div>
        <p className="library-note">Search and favorites management are coming soon.</p>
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
              onClick={() => changeTab(i)}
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
                changeTab(next);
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
          {selected && (
            <RestaurantDetail
              restaurant={selected}
              count={foods.length}
              locked={locked}
              onBack={() => back(selected.id)}
              onAdd={() => {
                setProblem('');
                setEditor({ mode: 'create', restaurantId: selected.id });
              }}
              onAction={(action) => {
                setProblem('');
                if (action === 'edit') editRestaurant(selected);
                else setRemoving(true);
              }}
            />
          )}
          {!selected && !foods.length && !restaurants.length && (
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

          {foods.map((food) => (
            <LibraryFoodCard
              key={food.id}
              food={food}
              restaurantName={food.restaurantId ? names.get(food.restaurantId) : undefined}
              locked={locked}
              onAction={(mode) => {
                setProblem('');
                if (mode === 'delete') setDeleting(food);
                else setEditor({ mode, food });
              }}
            />
          ))}
          {restaurants.map((place) => (
            <button
              type="button"
              className="restaurant-link library-item card"
              data-restaurant={place.id}
              key={place.id}
              onClick={() => openRestaurant(place.id)}
            >
              <Store size={19} aria-hidden="true" />
              <span>
                <strong>
                  {place.name}{' '}
                  {place.favorite && <Star size={14} role="img" aria-label="Favorite" />}
                </strong>
                <small>{menuCount(counts.get(place.id) ?? 0)}</small>
              </span>
              <ChevronRight size={18} aria-hidden="true" />
            </button>
          ))}
        </div>
      </section>
      {restaurantEditor !== undefined && (
        <RestaurantModal
          library={library}
          original={restaurantEditor}
          commit={commit}
          onClose={() => editRestaurant(undefined)}
          onSaved={(id) => {
            editRestaurant(undefined);
            if (!restaurantEditor) openRestaurant(id);
          }}
        />
      )}
      {removing && selected && (
        <ConfirmRemoval
          title="Delete restaurant?"
          confirmLabel="Delete restaurant"
          message={
            'Remove “' +
            selected.name +
            '” and its ' +
            menuCount(foods.length) +
            ' from your Library? Existing Diary entries and Meal Presets will remain unchanged.'
          }
          onClose={() => setRemoving(false)}
          onConfirm={deleteRestaurant}
        />
      )}
      {editor && (
        <LibraryFoodModal
          editor={editor}
          library={library}
          commit={commit}
          onClose={() => setEditor(null)}
          onSaved={() => {
            if (editor.mode !== 'edit') {
              if (!selected || (editor.mode === 'create' && editor.restaurantId === null))
                changeTab(0);
              requestAnimationFrame(() =>
                records.current
                  ?.querySelector<HTMLButtonElement>('.personal-card .personal-management > button')
                  ?.focus(),
              );
            }
            setEditor(null);
          }}
        />
      )}
      {deleting && (
        <ConfirmRemoval
          title="Delete food?"
          confirmLabel="Delete food"
          message={
            'Remove “' +
            deleting.name +
            '” from your Food Library? Existing Diary entries and Meal Presets will remain unchanged.'
          }
          onClose={() => setDeleting(null)}
          onConfirm={removeFood}
        />
      )}
    </div>
  );
}

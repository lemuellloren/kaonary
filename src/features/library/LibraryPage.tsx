import { libraryMessage } from '../../utils/karyMessages';
import { type LogServing, type DiaryDestination } from './diaryLoggingUtils';
import { ServingCalculatorModal } from './ServingCalculatorModal';
import { KaryToast } from '../../components/ui/KaryToast';
import { FavoriteButton } from './FavoriteButton';
import { LibraryFilters } from './LibraryFilters';
import { indexLibrary, visibleRecords, emptyView, defaults, resultCount } from './libraryViewUtils';
import { normalized, type FoodAction } from './libraryFoodUtils';
import { useCallback, useMemo, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ConfirmModal } from '../../components/ui/Modals';
import { LibraryFoodModal } from './LibraryFoodModal';
import { LibraryFoodCard } from './LibraryFoodCard';
import type { Editor, CommitLibrary } from './libraryFoodUtils';
import { ChevronRight, Plus, Star, Store, Utensils } from 'lucide-react';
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
    message: 'Your personal foods and restaurant menu items will appear here.',
  },
  {
    label: 'Restaurants',
    icon: Store,
    message: 'Keep menus from your favorite cafés, carinderias, and restaurants together here.',
  },
  {
    label: 'Favorites',
    icon: Star,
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

type Props = {
  selectedDate: string;
  onLog: LogServing;
  library: FoodLibrary;
  locked: boolean;
  commit: CommitLibrary;
};
export function LibraryPage({ selectedDate, onLog, library, locked, commit }: Props) {
  const [lastDestination, setLastDestination] = useState<DiaryDestination | null>(null);
  const [calculatorFoodId, setCalculatorFoodId] = useState<string | null>(null);
  const calculatorTrigger = useRef<HTMLButtonElement | null>(null);
  const calculatorFood = calculatorFoodId
    ? library.foods.find((food) => food.id === calculatorFoodId)
    : undefined;
  const openCalculator = useCallback((id: string, trigger: HTMLButtonElement) => {
    calculatorTrigger.current = trigger;
    setCalculatorFoodId(id);
  }, []);
  useLayoutEffect(() => {
    if (calculatorFood || !calculatorTrigger.current) return;
    const trigger = calculatorTrigger.current;
    calculatorTrigger.current = null;
    setCalculatorFoodId(null);
    (trigger.isConnected ? trigger : records.current)?.focus({ preventScroll: true });
  }, [calculatorFood]);
  const [editor, setEditor] = useState<Editor | null>(null);
  const [deleting, setDeleting] = useState<LibraryFood | null>(null);
  const [problem, setProblem] = useState('');
  const addButton = useRef<HTMLButtonElement>(null);
  const records = useRef<HTMLDivElement>(null);

  const [selectedRestaurantId, selectRestaurant] = useState<string | null>(null);
  const [restaurantEditor, editRestaurant] = useState<Restaurant | null | undefined>(undefined);
  const [removing, setRemoving] = useState(false);
  const [active, setActive] = useState(0);

  const [view, setView] = useState(emptyView);
  const [origin, setOrigin] = useState<{ tab: number; view: typeof emptyView } | null>(null);
  const [warning, setWarning] = useState('');
  useEffect(() => {
    if (!warning) return;
    const timer = setTimeout(() => setWarning(''), 6000);
    return () => clearTimeout(timer);
  }, [warning]);
  const input = useRef<HTMLInputElement>(null);
  const selected =
    active === 1 ? library.restaurants.find((r) => r.id === selectedRestaurantId) : undefined;
  function changeTab(index: number) {
    setProblem('');
    setOrigin(null);
    setView(emptyView);
    selectRestaurant(null);
    setActive(index);
  }
  function openRestaurant(id: string, created = false) {
    setOrigin(created ? null : { tab: active, view });
    setView(emptyView);
    setProblem('');
    setActive(1);
    selectRestaurant(id);
    requestAnimationFrame(() =>
      records.current?.querySelector<HTMLElement>('.restaurant-heading h2')?.focus(),
    );
  }
  function back(id?: string) {
    const tab = origin?.tab ?? 1;
    changeTab(tab);
    if (origin) setView(origin.view);
    requestAnimationFrame(() => {
      const buttons = records.current?.querySelectorAll<HTMLButtonElement>('.restaurant-link');
      const match = Array.from(buttons ?? []).find((b) => b.dataset.restaurant === id);
      (match ?? buttons?.[0] ?? document.getElementById('library-tab-' + tab))?.focus();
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
  const { icon: Icon, message } = tabs[active];

  const { names, counts, search } = useMemo(() => indexLibrary(library), [library]);
  const total = selected ? (counts.get(selected.id) ?? 0) : 0;
  const { query, filters } = view;
  const term = normalized(query);
  const filtered = filters.type !== 'all' || filters.source !== 'all';
  const favorites = active === 2;
  const { foods, restaurants } = useMemo(
    () => visibleRecords(library, search, active, selected?.id, term, filters),
    [library, search, active, selected, term, filters],
  );
  const onAction = useCallback((food: LibraryFood, mode: FoodAction) => {
    setProblem('');
    if (mode === 'delete') setDeleting(food);
    else setEditor({ mode, food });
  }, []);
  const toggle = useCallback(
    (id: string, kind: 'foods' | 'restaurants' = 'foods') => {
      if (locked) return;
      const list = library[kind];
      const record = list.find((item) => item.id === id);
      if (!record) return;
      const updated = {
        ...record,
        favorite: !record.favorite,
        updatedAt: new Date().toISOString(),
      };
      const stars = () =>
        records.current?.querySelectorAll<HTMLButtonElement>(
          '#favorite-' + kind + ' .library-star',
        );
      const index = favorites
        ? Array.from(stars() ?? []).findIndex((button) => button.dataset.id === id)
        : -1;
      const error = commit(
        { ...library, [kind]: list.map((item) => (item.id === id ? updated : item)) },
        '',
      );
      if (error) {
        setWarning('Could not update favorite. ' + error);
        return;
      }
      setWarning('');
      if (favorites && record.favorite)
        requestAnimationFrame(() => {
          const buttons = stars();
          (
            buttons?.[index] ??
            buttons?.[index - 1] ??
            document.getElementById('heading-' + kind)
          )?.focus();
        });
    },
    [library, locked, commit, favorites],
  );

  function empty(label: string, description: string, food: boolean) {
    const narrowed = term || (food && filtered);
    return (
      <div className="empty card">
        <span className="empty-icon">
          <Icon size={20} aria-hidden="true" />
        </span>
        <h3>{narrowed ? 'No matching ' + label : 'No ' + label + ' yet'}</h3>
        <p>{narrowed ? 'Try another search or change your selection.' : description}</p>
        {term && (
          <button
            type="button"
            className="secondary"
            onClick={() => {
              setView({ ...view, limit: emptyView.limit, query: '' });
              input.current?.focus();
            }}
          >
            Clear search
          </button>
        )}
        {food && filtered && (
          <button
            type="button"
            className="secondary"
            onClick={() => {
              setView({ ...view, limit: emptyView.limit, filters: defaults });
              input.current?.focus();
            }}
          >
            Clear filters
          </button>
        )}
      </div>
    );
  }
  const foodCards = foods
    .slice(0, view.limit)
    .map((food) => (
      <LibraryFoodCard
        key={food.id}
        food={food}
        restaurantName={food.restaurantId ? names.get(food.restaurantId) : undefined}
        locked={locked}
        onCalculate={openCalculator}
        onFavorite={toggle}
        onAction={onAction}
      />
    ));

  const more = foods.length > view.limit && (
    <button
      className="secondary library-more"
      type="button"
      onClick={() => {
        setView({ ...view, limit: view.limit + emptyView.limit });
        requestAnimationFrame(() =>
          records.current
            ?.querySelectorAll<HTMLButtonElement>('.personal-card .library-star')
            [view.limit]?.focus(),
        );
      }}
    >
      Show more foods ({view.limit} of {foods.length})
    </button>
  );
  const restaurantCards = restaurants.map((place) => (
    <article key={place.id} className="library-item card">
      <button
        type="button"
        className="restaurant-link"
        data-restaurant={place.id}
        onClick={() => openRestaurant(place.id)}
      >
        <Store size={19} aria-hidden="true" />
        <span>
          <strong>{place.name}</strong>
          <small>{menuCount(counts.get(place.id) ?? 0)}</small>
        </span>
        <ChevronRight size={18} aria-hidden="true" />
      </button>
      <FavoriteButton
        id={place.id}
        favorite={place.favorite}
        locked={locked}
        onToggle={() => toggle(place.id, 'restaurants')}
        label={'restaurant ' + place.name}
      />
    </article>
  ));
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
        message={libraryMessage(
          library,
          favorites ? 'favorites' : active === 1 ? 'restaurants' : 'foods',
          selected ? total : undefined,
        )}
      />
      <section className="food-library" aria-label="Food library">
        <LibraryFilters
          key={active + '-' + selected?.id}
          input={input}
          query={query}
          filters={filters}
          detail={!!selected}
          hiddenFilters={active === 1 && !selected}
          placeholder={
            selected
              ? 'Search menu items'
              : active === 1
                ? 'Search restaurants'
                : favorites
                  ? 'Search favorites'
                  : 'Search foods or restaurants'
          }
          onQuery={(query) => setView({ ...view, limit: emptyView.limit, query })}
          onApply={(filters) => setView({ ...view, limit: emptyView.limit, filters })}
        />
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
              count={total}
              fromFavorites={origin?.tab === 2}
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

          {problem && (
            <p role="alert" tabIndex={-1}>
              {problem}
            </p>
          )}
          <p
            className={
              favorites || (selected && !term && !filtered) ? 'sr-only' : 'library-results'
            }
            role="status"
            aria-live="polite"
            aria-atomic="true"
          >
            {favorites
              ? resultCount(foods.length, 'favorite food') +
                ', ' +
                resultCount(restaurants.length, 'favorite restaurant')
              : selected
                ? menuCount(foods.length) + ' matched'
                : active === 1
                  ? resultCount(restaurants.length, 'restaurant')
                  : resultCount(foods.length, 'food')}
          </p>
          {favorites ? (
            <>
              <section id="favorite-foods" aria-labelledby="heading-foods">
                <h3 id="heading-foods" tabIndex={-1}>
                  Favorite foods <span>{foods.length}</span>
                </h3>
                {foodCards.length
                  ? foodCards
                  : empty('favorite foods', 'Tap the star on a food to save it here.', true)}
                {more}
              </section>
              <section id="favorite-restaurants" aria-labelledby="heading-restaurants">
                <h3 id="heading-restaurants" tabIndex={-1}>
                  Favorite restaurants <span>{restaurants.length}</span>
                </h3>
                {restaurantCards.length
                  ? restaurantCards
                  : empty(
                      'favorite restaurants',
                      'Tap the star on a restaurant to save it here.',
                      false,
                    )}
              </section>
            </>
          ) : (
            <>
              {foodCards}
              {more}
              {restaurantCards}
              {!foods.length &&
                !restaurants.length &&
                (!selected || total > 0) &&
                empty(
                  selected ? 'menu items' : active === 1 ? 'restaurants' : 'foods',
                  message,
                  active === 0 || !!selected,
                )}
            </>
          )}
        </div>
      </section>
      {warning && <KaryToast message={warning} onClose={() => setWarning('')} />}

      {calculatorFood && (
        <ServingCalculatorModal
          key={calculatorFood.id}
          food={calculatorFood}
          selectedDate={selectedDate}
          lastDestination={lastDestination}
          locked={locked}
          onLog={(request) => {
            const error = onLog(request);
            if (!error) setLastDestination({ date: request.date, meal: request.meal });
            return error;
          }}
          restaurantName={
            calculatorFood.restaurantId ? names.get(calculatorFood.restaurantId) : undefined
          }
          onClose={() => setCalculatorFoodId(null)}
        />
      )}
      {restaurantEditor !== undefined && (
        <RestaurantModal
          library={library}
          original={restaurantEditor}
          commit={commit}
          onClose={() => editRestaurant(undefined)}
          onSaved={(id) => {
            editRestaurant(undefined);
            if (!restaurantEditor) openRestaurant(id, true);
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
            menuCount(total) +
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
              else setView(emptyView);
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

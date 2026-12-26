import { useState } from 'react';
import { Plus, Search, Star, Store, Utensils } from 'lucide-react';
import { PageHeader } from '../../components/ui/PageHeader';
import type { FoodLibrary } from '../../types/library';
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

export function LibraryPage({ library }: { library: FoodLibrary }) {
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
          <button type="button" disabled className="primary">
            <Plus size={15} />
            Add food
          </button>
          <button type="button" disabled className="secondary">
            <Store size={15} />
            Add restaurant
          </button>
        </div>
        <p className="library-note">Search and creation tools are coming soon.</p>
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
          {foods.map((food) => (
            <article className="library-item card" key={food.id}>
              <h3>
                <Utensils size={15} aria-hidden="true" />
                {food.name}
                {food.favorite && <Star size={15} aria-label="Favorite" role="img" />}
              </h3>
              <p>
                {food.restaurantId ? names.get(food.restaurantId) : 'Personal food'} ·{' '}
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
          ))}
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
    </div>
  );
}

import { FavoriteButton } from './FavoriteButton';
import { memo, useId, useLayoutEffect, useRef, useState } from 'react';
import {
  FileText,
  Calculator,
  Pencil,
  EllipsisVertical,
  Copy,
  Trash2,
  Utensils,
} from 'lucide-react';
import type { LibraryFood } from '../../types/library';
import { fmtDecimal } from '../../utils/number';
import { sources, macros, type FoodAction } from './libraryFoodUtils';
import './LibraryFoodCard.css';

const icons = { official: FileText, estimated: Calculator, custom: Pencil };
const actions = [
  { id: 'edit', label: 'Edit', icon: Pencil },
  { id: 'duplicate', label: 'Duplicate', icon: Copy },
  { id: 'delete', label: 'Delete', icon: Trash2 },
] as const;
type Props = {
  food: LibraryFood;
  restaurantName?: string;
  locked: boolean;
  onCalculate: (id: string, trigger: HTMLButtonElement) => void;
  onFavorite: (id: string) => void;
  onAction: (food: LibraryFood, action: FoodAction) => void;
};

export const LibraryFoodCard = memo(function LibraryFoodCard({
  food,
  restaurantName,
  locked,
  onFavorite,
  onCalculate,
  onAction,
}: Props) {
  const Source = icons[food.source];
  return (
    <article className="personal-card card">
      <div className="personal-card-head">
        <span className="food-icon">
          <Utensils size={17} aria-hidden="true" />
        </span>
        <div>
          <h3>{food.name}</h3>
          <p>
            {restaurantName ?? 'Personal food'} · {food.servingQuantity} {food.servingUnit}
          </p>
        </div>
        <div className="food-card-actions">
          <FavoriteButton
            id={food.id}
            favorite={food.favorite}
            locked={locked}
            onToggle={() => onFavorite(food.id)}
            label={'food ' + food.name + (restaurantName ? ' at ' + restaurantName : '')}
          />
          <LibraryMenu
            name={restaurantName ? food.name + ' at ' + restaurantName : food.name}
            locked={locked}
            onAction={(action) => onAction(food, action)}
          />
        </div>
      </div>
      <div className="personal-energy">
        <strong>
          {fmtDecimal(food.calories)} <small>kcal</small>
        </strong>
        <span title="Nutrition source selected by you">
          <Source size={14} aria-hidden="true" />
          {sources[food.source].label}
        </span>
      </div>
      <MacroValues values={food} />
      <button
        type="button"
        className="adjust-serving"
        aria-haspopup="dialog"
        aria-label={
          'Adjust serving for ' + food.name + (restaurantName ? ' at ' + restaurantName : '')
        }
        onClick={(event) => onCalculate(food.id, event.currentTarget)}
      >
        <Calculator size={15} aria-hidden="true" />
        Adjust serving
      </button>
    </article>
  );
});

type MenuProps = { name: string; locked: boolean } & (
  | { restaurant: true; onAction: (action: 'edit' | 'delete') => void }
  | { restaurant?: false; onAction: (action: FoodAction) => void }
);
export function LibraryMenu(props: MenuProps) {
  const { name, locked } = props;
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const startAtEnd = useRef(false);
  function close() {
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  }
  useLayoutEffect(() => {
    if (!open) return;
    const button = trigger.current!;
    const panel = menu.current!;
    function position() {
      const rect = button.getBoundingClientRect();
      const viewportBottom =
        window.innerWidth <= 640 ? window.innerHeight - 68 : window.innerHeight;
      const below = viewportBottom - rect.bottom - 12;
      const above = rect.top - 12;
      const flip = below < panel.scrollHeight + 4 && above > below;
      panel.style.bottom = flip ? 'calc(100% + 4px)' : 'auto';
      panel.style.top = flip ? 'auto' : 'calc(100% + 4px)';
      panel.style.maxHeight = Math.max(40, flip ? above : below) + 'px';
    }
    function dismiss(event: Event) {
      const target = event.target as Node;
      if (!button.contains(target) && !panel.contains(target)) setOpen(false);
    }
    position();
    const items = panel.querySelectorAll('button');
    items[startAtEnd.current ? items.length - 1 : 0].focus({ preventScroll: true });
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('focusin', dismiss);
    window.addEventListener('resize', position);
    window.addEventListener('scroll', position, true);
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('focusin', dismiss);
      window.removeEventListener('resize', position);
      window.removeEventListener('scroll', position, true);
    };
  }, [open]);

  return (
    <div className="personal-management">
      <button
        ref={trigger}
        type="button"
        disabled={locked}
        className="icon-btn"
        aria-label={'Manage ' + name}
        aria-haspopup="menu"
        aria-controls={open ? menuId : undefined}
        aria-expanded={open}
        onClick={() => {
          startAtEnd.current = false;
          setOpen(!open);
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            startAtEnd.current = e.key === 'ArrowUp';
            setOpen(true);
          }
        }}
      >
        <EllipsisVertical size={18} aria-hidden="true" />
      </button>
      {open && (
        <div
          role="menu"
          aria-label={'Manage ' + name}
          id={menuId}
          ref={menu}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.preventDefault();
              close();
              return;
            }
            const items = Array.from(e.currentTarget.querySelectorAll('button'));
            const index = items.indexOf(document.activeElement as HTMLButtonElement);
            let next;
            switch (e.key) {
              case 'ArrowDown':
                next = (index + 1) % items.length;
                break;
              case 'ArrowUp':
                next = (index + items.length - 1) % items.length;
                break;
              case 'Home':
                next = 0;
                break;
              case 'End':
                next = items.length - 1;
                break;
              case 'Tab':
                setOpen(false);
                return;
              default:
                return;
            }
            e.preventDefault();
            items[next].focus();
          }}
        >
          {actions
            .filter((a) => !props.restaurant || a.id !== 'duplicate')
            .map(({ id, icon: Icon, label }) => (
              <button
                type="button"
                role="menuitem"
                key={id}
                tabIndex={-1}
                onClick={() => {
                  close();
                  if (!props.restaurant) props.onAction(id);
                  else if (id !== 'duplicate') props.onAction(id);
                }}
              >
                <Icon size={15} aria-hidden="true" />
                {label} {props.restaurant ? 'restaurant' : 'food'}
              </button>
            ))}
        </div>
      )}
    </div>
  );
}

export function MacroValues({
  values,
}: {
  values: Pick<LibraryFood, 'protein' | 'carbs' | 'fat'> | null;
}) {
  return (
    <dl>
      {macros.map((key) => (
        <div key={key} className={'personal-' + key}>
          <dt>{key}</dt>
          <dd>{values ? fmtDecimal(values[key]) : '—'} g</dd>
        </div>
      ))}
    </dl>
  );
}

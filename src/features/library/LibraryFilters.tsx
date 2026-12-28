import { useEffect, useRef, useState, type RefObject } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { defaults, type Filters } from './libraryViewUtils';
import { sources } from './libraryFoodUtils';
import './LibraryFilters.css';
type Props = {
  input: RefObject<HTMLInputElement>;
  placeholder: string;
  query: string;
  onQuery: (value: string) => void;
  filters: Filters;
  onApply: (filters: Filters) => void;
  detail: boolean;
  hiddenFilters: boolean;
};
export function LibraryFilters({
  input,
  placeholder,
  query,
  onQuery,
  filters,
  onApply,
  detail,
  hiddenFilters,
}: Props) {
  const [draft, setDraft] = useState<Filters | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const open = draft !== null;
  const count = Number(filters.source !== 'all') + Number(filters.type !== 'all');
  function close() {
    setDraft(null);
    trigger.current?.focus();
  }
  useEffect(() => {
    if (!open) return;
    function dismiss(event: Event) {
      if (
        !panel.current?.contains(event.target as Node) &&
        !trigger.current?.contains(event.target as Node)
      )
        setDraft(null);
    }
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('focusin', dismiss);
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('focusin', dismiss);
    };
  }, [open]);
  function group<K extends keyof Filters>(key: K, title: string, options: Filters[K][]) {
    if (!draft) return null;
    return (
      <fieldset>
        <legend>{title}</legend>
        <div className={'period-toggle filter-' + key}>
          {options.map((value) => (
            <label key={value}>
              <input
                type="radio"
                name={'library-' + key}
                value={value}
                checked={draft[key] === value}
                onChange={() => setDraft({ ...draft, [key]: value })}
              />
              <span>{value in sources ? sources[value as keyof typeof sources].label : value}</span>
            </label>
          ))}
        </div>
      </fieldset>
    );
  }
  return (
    <div
      className="library-filters"
      onKeyDown={(e) => {
        if (open && e.key === 'Escape') {
          e.preventDefault();
          close();
        }
      }}
    >
      <div className="library-search">
        <div className="search-box card">
          <Search size={17} aria-hidden="true" />
          <input
            type="search"
            ref={input}
            placeholder={placeholder}
            aria-label={placeholder}
            value={query}
            onChange={(e) => onQuery(e.target.value)}
          />
          {query && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => {
                onQuery('');
                input.current?.focus();
              }}
            >
              <X size={16} />
            </button>
          )}
        </div>
        {!hiddenFilters && (
          <button
            ref={trigger}
            type="button"
            className="card filter-trigger"
            aria-expanded={open}
            aria-controls="food-filters"
            aria-label={'Food filters, ' + count + ' active'}
            onClick={() => setDraft(open ? null : filters)}
          >
            <SlidersHorizontal size={18} aria-hidden="true" />
            {count > 0 && <span>{count}</span>}
          </button>
        )}
      </div>
      <div ref={panel} hidden={!open} className="card library-filter-panel" id="food-filters">
        {draft && (
          <>
            <h2>Filters</h2>
            {!detail && group('type', 'Food type', ['all', 'personal', 'restaurant'])}
            {group('source', 'Nutrition source', ['all', 'official', 'estimated', 'custom'])}
            <div className="filter-actions">
              <button type="button" className="secondary" onClick={() => setDraft(defaults)}>
                Reset
              </button>
              <button
                type="button"
                className="primary"
                onClick={() => {
                  onApply(draft);
                  close();
                }}
              >
                Apply filters
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

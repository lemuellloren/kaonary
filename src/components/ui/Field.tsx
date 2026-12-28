import './Field.css';
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { Check, ChevronDown, CircleAlert } from 'lucide-react';

export function FieldError({ id, message }: { id: string; message: string }) {
  return (
    <span className="kaonary-field-error" id={id} role="alert">
      <CircleAlert size={14} aria-hidden="true" />
      <span>{message}</span>
    </span>
  );
}

export function Field({
  error,
  onBlur,
  label,
  value,
  onChange,
  placeholder,
  type = 'text',
  allowDecimal = true,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
  allowDecimal?: boolean;
  error?: string;
  onBlur?: () => void;
}) {
  const id = useId();
  const isNumeric = type === 'number';
  const displayValue =
    isNumeric && !allowDecimal && value !== '' && Number.isFinite(Number(value))
      ? String(Math.round(Number(value)))
      : value;

  const [draft, setDraft] = useState(displayValue);
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    if (!isEditing) {
      setDraft(displayValue);
    }
  }, [displayValue, isEditing]);

  return (
    <label className="field">
      <span id={id}>{label}</span>
      <input
        aria-labelledby={error ? id : undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? id + '-error' : undefined}
        type={isNumeric ? 'text' : type}
        inputMode={isNumeric ? (allowDecimal ? 'decimal' : 'numeric') : undefined}
        value={isNumeric ? draft : value}
        placeholder={placeholder}
        onFocus={() => {
          if (isNumeric) setIsEditing(true);
        }}
        onChange={(e) => {
          const next = e.target.value;

          if (isNumeric) {
            const valid = allowDecimal ? /^\d*\.?\d*$/ : /^\d*$/;
            if (!valid.test(next)) return;
            setDraft(next);
          }

          onChange(next);
        }}
        onBlur={() => {
          onBlur?.();
          if (!isNumeric) return;

          setIsEditing(false);

          if (!draft) {
            setDraft(displayValue);
            return;
          }

          if (!allowDecimal) {
            const normalized = String(Math.round(Number(draft)));
            setDraft(normalized);
            onChange(normalized);
          }
        }}
      />
      {error && <FieldError id={id + '-error'} message={error} />}
    </label>
  );
}

type DropdownOption = {
  label: string;
  value: string;
};

export function Dropdown({
  errorId,
  label,
  value,
  onChange,
  options,
  placeholder = 'Select an option',
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: DropdownOption[];
  errorId?: string;
  placeholder?: string;
}) {
  const [active, setActive] = useState<number | null>(null);
  const open = active !== null;
  const wrapper = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const listId = useId();
  const selected = options.findIndex((option) => option.value === value);
  const typed = useRef({ text: '', time: 0 });

  function choose(index: number) {
    setActive(null);
    trigger.current?.focus({ preventScroll: true });
    onChange(options[index].value);
  }

  useLayoutEffect(() => {
    if (!open) return;
    const button = trigger.current!;
    const list = menu.current!;
    const modal = button.closest('dialog, .modal');
    const viewport = window.visualViewport;
    function position() {
      const rect = button.getBoundingClientRect();
      const bounds = modal?.getBoundingClientRect();
      const top = viewport?.offsetTop ?? 0;
      const bottom = top + (viewport?.height ?? window.innerHeight);
      const above = rect.top - Math.max(top, bounds?.top ?? top) - 12;
      const below = Math.min(bottom, bounds?.bottom ?? bottom) - rect.bottom - 12;
      const up = below < Math.min(240, list.scrollHeight + 2) && above > below;
      list.style.maxHeight = Math.max(0, Math.min(240, up ? above : below)) + 'px';
      list.classList.toggle('opens-up', up);
    }
    function dismiss(event: Event) {
      if (!wrapper.current?.contains(event.target as Node)) setActive(null);
    }
    position();
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('focusin', dismiss);
    window.addEventListener('scroll', position, true);
    window.addEventListener('resize', position);
    viewport?.addEventListener('resize', position);
    viewport?.addEventListener('scroll', position);
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('focusin', dismiss);
      window.removeEventListener('scroll', position, true);
      window.removeEventListener('resize', position);
      viewport?.removeEventListener('resize', position);
      viewport?.removeEventListener('scroll', position);
    };
  }, [open]);

  useLayoutEffect(() => {
    const list = menu.current;
    if (active === null || !list) return;
    const item = list.children[active] as HTMLElement;
    if (!item) return;
    const top = item.offsetTop;
    const bottom = top + item.offsetHeight;
    if (top < list.scrollTop) list.scrollTop = top;
    else if (bottom > list.scrollTop + list.clientHeight)
      list.scrollTop = bottom - list.clientHeight;
  }, [active]);

  function handleKey(event: React.KeyboardEvent<HTMLButtonElement>) {
    if (event.key === 'Tab') {
      setActive(null);
      return;
    }
    if (event.key === 'Escape') {
      if (open) {
        event.preventDefault();
        event.stopPropagation();
        setActive(null);
      }
      return;
    }
    if (!options.length || event.ctrlKey || event.metaKey || event.altKey) return;
    switch (event.key) {
      case 'ArrowDown':
        setActive(
          active === null ? Math.max(0, selected) : Math.min(options.length - 1, active + 1),
        );
        break;
      case 'ArrowUp':
        setActive(
          active === null
            ? selected >= 0
              ? selected
              : options.length - 1
            : Math.max(0, active - 1),
        );
        break;
      case 'Home':
        setActive(0);
        break;
      case 'End':
        setActive(options.length - 1);
        break;
      case 'Enter':
      case ' ':
        if (active === null) setActive(Math.max(0, selected));
        else choose(active);
        break;
      default: {
        if (event.key.length !== 1) return;
        const prefix = event.timeStamp - typed.current.time < 650 ? typed.current.text : '';
        typed.current = { text: prefix + event.key.toLowerCase(), time: event.timeStamp };
        const match = options.findIndex((item) =>
          item.label.toLowerCase().startsWith(typed.current.text),
        );
        if (match >= 0) setActive(match);
      }
    }
    event.preventDefault();
  }

  return (
    <div className="field">
      <span>{label}</span>
      <div className="field-dropdown" ref={wrapper}>
        <button
          ref={trigger}
          type="button"
          role="combobox"
          aria-invalid={errorId ? true : undefined}
          aria-describedby={errorId}
          className="field-dropdown-trigger"
          aria-label={label}
          aria-expanded={open}
          aria-controls={open ? listId : undefined}
          aria-activedescendant={active === null ? undefined : `${listId}-${active}`}
          onKeyDown={handleKey}
          onClick={(event) => {
            event.currentTarget.focus({ preventScroll: true });
            setActive(open ? null : Math.max(0, selected));
          }}
        >
          <span className={selected >= 0 ? '' : 'is-placeholder'}>
            {options[selected]?.label ?? placeholder}
          </span>
          <ChevronDown
            size={16}
            aria-hidden="true"
            className={`field-dropdown-chevron${open ? ' is-open' : ''}`}
          />
        </button>
        {open && (
          <div
            id={listId}
            ref={menu}
            className="field-dropdown-menu"
            role="listbox"
            aria-label={label}
            onMouseDown={(event) => event.preventDefault()}
          >
            {options.map((option, index) => (
              <div
                id={`${listId}-${index}`}
                key={option.value}
                role="option"
                aria-selected={index === selected}
                className={`field-dropdown-option${index === selected ? ' is-selected' : ''}${active === index ? ' is-active' : ''}`}
                onClick={() => choose(index)}
              >
                <span>{option.label}</span>
                {index === selected && <Check size={15} aria-hidden="true" />}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

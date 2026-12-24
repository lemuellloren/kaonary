import './Field.css';
import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';

export function Field({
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
}) {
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
      <span>{label}</span>
      <input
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
    </label>
  );
}

type DropdownOption = {
  label: string;
  value: string;
};

export function Dropdown({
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
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const selectedOption = options.find((option) => option.value === value);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);

    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  return (
    <div className="field">
      <span>{label}</span>

      <div className={`field-dropdown${open ? ' is-open' : ''}`} ref={dropdownRef}>
        <button
          type="button"
          className="field-dropdown-trigger"
          aria-label={`${label}: ${selectedOption?.label ?? placeholder}`}
          aria-haspopup="listbox"
          aria-expanded={open}
          onClick={() => setOpen((current) => !current)}
        >
          <span className={selectedOption ? '' : 'is-placeholder'}>
            {selectedOption?.label ?? placeholder}
          </span>

          <ChevronDown size={16} className={`field-dropdown-chevron${open ? ' is-open' : ''}`} />
        </button>

        {open && (
          <div className="field-dropdown-menu" role="listbox">
            {options.map((option) => {
              const selected = option.value === value;

              return (
                <button
                  key={option.value}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  className={`field-dropdown-option${selected ? ' is-selected' : ''}`}
                  onClick={() => {
                    onChange(option.value);
                    setOpen(false);
                  }}
                >
                  <span>{option.label}</span>
                  {selected && <Check size={15} />}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

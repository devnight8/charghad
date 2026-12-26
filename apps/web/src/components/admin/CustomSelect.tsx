'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Search } from 'lucide-react';

export interface CustomSelectOption {
  value: string;
  label: string;
  description?: string;
  disabled?: boolean;
}

interface CustomSelectProps {
  id?: string;
  name?: string;
  value: string;
  onChange: (value: string) => void;
  options: CustomSelectOption[];
  placeholder?: string;
  disabled?: boolean;
  searchable?: boolean;
  className?: string;
  buttonClassName?: string;
  'aria-label'?: string;
}

export function CustomSelect({
  id,
  name,
  value,
  onChange,
  options,
  placeholder = 'انتخاب کنید…',
  disabled = false,
  searchable,
  className = '',
  buttonClassName = '',
  'aria-label': ariaLabel,
}: CustomSelectProps) {
  const autoId = useId();
  const controlId = id ?? autoId;
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [highlightIndex, setHighlightIndex] = useState(-1);
  const [dropUp, setDropUp] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const showSearch = searchable ?? options.length > 7;
  const selected = useMemo(
    () => options.find((opt) => opt.value === value) ?? null,
    [options, value],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        (opt.description?.toLowerCase().includes(q) ?? false) ||
        opt.value.toLowerCase().includes(q),
    );
  }, [options, query]);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  useEffect(() => {
    if (open && rootRef.current) {
      const rect = rootRef.current.getBoundingClientRect();
      const estimated = Math.min(320, options.length * 40 + (showSearch ? 56 : 16));
      const spaceBelow = window.innerHeight - rect.bottom;
      const spaceAbove = rect.top;
      setDropUp(spaceBelow < estimated + 12 && spaceAbove > spaceBelow);
    }
    if (open) {
      const idx = filtered.findIndex((opt) => opt.value === value);
      setHighlightIndex(idx >= 0 ? idx : 0);
      if (showSearch) {
        requestAnimationFrame(() => searchRef.current?.focus());
      }
    } else {
      setQuery('');
    }
  }, [open, showSearch]); // eslint-disable-line react-hooks/exhaustive-deps

  const selectOption = (opt: CustomSelectOption) => {
    if (opt.disabled) return;
    onChange(opt.value);
    setOpen(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;
    if (!open) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setOpen(true);
      }
      return;
    }

    if (e.key === 'Escape') {
      e.preventDefault();
      setOpen(false);
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightIndex((prev) => {
        const next = prev + 1;
        return next >= filtered.length ? 0 : next;
      });
      return;
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightIndex((prev) => {
        const next = prev - 1;
        return next < 0 ? Math.max(0, filtered.length - 1) : next;
      });
      return;
    }

    if (e.key === 'Enter' && highlightIndex >= 0 && filtered[highlightIndex]) {
      e.preventDefault();
      selectOption(filtered[highlightIndex]);
    }
  };

  return (
    <div ref={rootRef} className={`relative w-full ${className}`} onKeyDown={handleKeyDown}>
      {name && <input type="hidden" name={name} value={value} />}
      <button
        id={controlId}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => !disabled && setOpen((prev) => !prev)}
        className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-2xl border bg-stone-50/90 px-3.5 py-2.5 text-right text-sm font-bold text-stone-800 outline-none transition ${
          open
            ? 'border-[var(--brand-primary)] bg-white ring-4 ring-pink-500/10'
            : 'border-stone-200 hover:border-stone-300 hover:bg-white'
        } disabled:cursor-not-allowed disabled:opacity-60 ${buttonClassName}`}
      >
        <span className={`truncate ${selected ? 'text-stone-900' : 'text-stone-400'}`}>
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-stone-400 transition-transform duration-200 ${
            open ? 'rotate-180 text-[var(--brand-primary)]' : ''
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          className={`absolute right-0 z-50 w-full min-w-[210px] overflow-hidden ${dropUp ? 'bottom-full mb-2' : 'top-full mt-2'} rounded-2xl border border-stone-200/90 bg-white shadow-[0_18px_45px_rgba(28,25,23,0.14)] ring-1 ring-black/5`}
        >
          {showSearch && (
            <div className="border-b border-stone-100 p-2">
              <div className="relative">
                <Search className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-400" />
                <input
                  ref={searchRef}
                  type="text"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setHighlightIndex(0);
                  }}
                  placeholder="جستجو…"
                  className="w-full rounded-xl border border-stone-200 bg-stone-50 py-1.5 pr-8 pl-3 text-xs font-medium text-stone-800 outline-none transition focus:border-[var(--brand-primary)] focus:bg-white"
                />
              </div>
            </div>
          )}

          <div className="max-h-64 overflow-y-auto p-1.5">
            {filtered.length === 0 ? (
              <div className="px-3 py-4 text-center text-xs text-stone-400">موردی یافت نشد</div>
            ) : (
              filtered.map((opt, idx) => {
                const isSelected = opt.value === value;
                const isHighlighted = idx === highlightIndex;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    disabled={opt.disabled}
                    onMouseEnter={() => setHighlightIndex(idx)}
                    onClick={() => selectOption(opt)}
                    className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2 text-right transition ${
                      isSelected
                        ? 'bg-pink-50 text-[var(--brand-primary)]'
                        : isHighlighted
                          ? 'bg-stone-100 text-stone-900'
                          : 'text-stone-700 hover:bg-stone-50'
                    } disabled:cursor-not-allowed disabled:opacity-45`}
                  >
                    <div className="min-w-0">
                      <div className={`truncate text-xs ${isSelected ? 'font-black' : 'font-bold'}`}>
                        {opt.label}
                      </div>
                      {opt.description && (
                        <div className="mt-0.5 truncate text-[10px] font-normal text-stone-400">
                          {opt.description}
                        </div>
                      )}
                    </div>
                    {isSelected && <Check className="h-4 w-4 shrink-0 text-[var(--brand-primary)]" />}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

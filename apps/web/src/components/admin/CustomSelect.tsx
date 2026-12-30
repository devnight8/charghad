'use client';

import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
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

interface MenuCoords {
  top?: number;
  bottom?: number;
  left: number;
  width: number;
  maxHeight: number;
  isDark: boolean;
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
  const [coords, setCoords] = useState<MenuCoords | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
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

  const computeCoords = useCallback(() => {
    if (!rootRef.current || typeof window === 'undefined') return;
    const rect = rootRef.current.getBoundingClientRect();
    const vv = window.visualViewport;
    const vw = vv?.width ?? window.innerWidth;
    const vh = vv?.height ?? window.innerHeight;
    const offsetTop = vv?.offsetTop ?? 0;
    const offsetLeft = vv?.offsetLeft ?? 0;

    // Close automatically if the trigger was scrolled completely out of view
    if (rect.bottom < offsetTop - 8 || rect.top > offsetTop + vh + 8) {
      setOpen(false);
      return;
    }

    const desiredWidth = Math.max(rect.width, 210);
    const width = Math.min(desiredWidth, Math.max(160, vw - 16));
    let left = rect.right - width;
    const minLeft = offsetLeft + 8;
    const maxLeft = offsetLeft + vw - width - 8;
    left = Math.max(minLeft, Math.min(left, Math.max(minLeft, maxLeft)));

    const estimated = Math.min(320, options.length * 42 + (showSearch ? 56 : 16));
    const spaceBelow = Math.min(window.innerHeight, offsetTop + vh) - rect.bottom - 12;
    const spaceAbove = rect.top - offsetTop - 12;
    const shouldDropUp = spaceBelow < Math.min(estimated, 200) && spaceAbove > spaceBelow;
    const maxHeight = Math.min(320, Math.max(140, shouldDropUp ? spaceAbove : spaceBelow));
    const isDark = Boolean(rootRef.current.closest('.admin-dark'));

    if (shouldDropUp) {
      setCoords({
        bottom: Math.max(8, window.innerHeight - rect.top + 6),
        left,
        width,
        maxHeight,
        isDark,
      });
    } else {
      setCoords({
        top: Math.max(8, rect.bottom + 6),
        left,
        width,
        maxHeight,
        isDark,
      });
    }
  }, [options.length, showSearch]);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (rootRef.current?.contains(target) || menuRef.current?.contains(target)) {
        return;
      }
      setOpen(false);
    };
    const handleTouchOutside = (e: TouchEvent) => {
      const target = e.target as Node;
      if (rootRef.current?.contains(target) || menuRef.current?.contains(target)) {
        return;
      }
      setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleTouchOutside, { passive: true });
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleTouchOutside);
    };
  }, [open]);

  useEffect(() => {
    if (!open) {
      setQuery('');
      setCoords(null);
      return;
    }

    computeCoords();
    const idx = filtered.findIndex((opt) => opt.value === value);
    setHighlightIndex(idx >= 0 ? idx : 0);
    if (showSearch) {
      requestAnimationFrame(() => searchRef.current?.focus());
    }

    let raf = 0;
    const scheduleReposition = (e?: Event) => {
      if (e?.target && menuRef.current && menuRef.current.contains(e.target as Node)) {
        return;
      }
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(computeCoords);
    };

    window.addEventListener('scroll', scheduleReposition, true);
    window.addEventListener('resize', scheduleReposition);
    window.visualViewport?.addEventListener('resize', scheduleReposition);
    window.visualViewport?.addEventListener('scroll', scheduleReposition);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', scheduleReposition, true);
      window.removeEventListener('resize', scheduleReposition);
      window.visualViewport?.removeEventListener('resize', scheduleReposition);
      window.visualViewport?.removeEventListener('scroll', scheduleReposition);
    };
  }, [open, showSearch, computeCoords]); // eslint-disable-line react-hooks/exhaustive-deps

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

  const isDark = coords?.isDark ?? false;

  const listbox =
    open && coords && typeof document !== 'undefined'
      ? createPortal(
          <div
            ref={menuRef}
            role="listbox"
            dir="rtl"
            onKeyDown={handleKeyDown}
            style={{
              position: 'fixed',
              top: coords.top,
              bottom: coords.bottom,
              left: coords.left,
              width: coords.width,
              maxWidth: 'calc(100vw - 16px)',
              maxHeight: coords.maxHeight,
              zIndex: 9990,
            }}
            className={`flex flex-col overflow-hidden rounded-2xl border shadow-[0_18px_45px_rgba(28,25,23,0.2)] ring-1 ${
              isDark
                ? 'border-[#263144] bg-[#141923] text-slate-100 ring-white/5'
                : 'border-stone-200/90 bg-white text-stone-800 ring-black/5'
            }`}
          >
            {showSearch && (
              <div className={`shrink-0 border-b p-2 ${isDark ? 'border-[#1f2937]' : 'border-stone-100'}`}>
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
                    className={`w-full rounded-xl border py-1.5 pr-8 pl-3 text-base font-medium outline-none transition focus:border-[var(--brand-primary)] sm:text-xs ${
                      isDark
                        ? 'border-[#2c384e] bg-[#0f141e] text-slate-100 placeholder:text-slate-500 focus:bg-[#0f141e]'
                        : 'border-stone-200 bg-stone-50 text-stone-800 focus:bg-white'
                    }`}
                  />
                </div>
              </div>
            )}

            <div className="flex-1 overflow-y-auto overscroll-contain p-1.5">
              {filtered.length === 0 ? (
                <div className={`px-3 py-4 text-center text-xs ${isDark ? 'text-slate-400' : 'text-stone-400'}`}>
                  موردی یافت نشد
                </div>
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
                      className={`flex min-h-[40px] w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2 text-right transition ${
                        isSelected
                          ? isDark
                            ? 'bg-pink-500/15 text-[#ff6cb4]'
                            : 'bg-pink-50 text-[var(--brand-primary)]'
                          : isHighlighted
                            ? isDark
                              ? 'bg-[#1f2838] text-white'
                              : 'bg-stone-100 text-stone-900'
                            : isDark
                              ? 'text-slate-200 hover:bg-[#1f2838]'
                              : 'text-stone-700 hover:bg-stone-50'
                      } disabled:cursor-not-allowed disabled:opacity-45`}
                    >
                      <div className="min-w-0">
                        <div className={`truncate text-xs ${isSelected ? 'font-black' : 'font-bold'}`}>
                          {opt.label}
                        </div>
                        {opt.description && (
                          <div
                            className={`mt-0.5 truncate text-[10px] font-normal ${
                              isDark ? 'text-slate-400' : 'text-stone-400'
                            }`}
                          >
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
          </div>,
          document.body,
        )
      : null;

  return (
    <div ref={rootRef} className={`relative w-full min-w-0 ${className}`} onKeyDown={handleKeyDown}>
      {name && <input type="hidden" name={name} value={value} />}
      <button
        id={controlId}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => !disabled && setOpen((prev) => !prev)}
        className={`flex w-full min-w-0 cursor-pointer items-center justify-between gap-2 rounded-2xl border bg-stone-50/90 px-3.5 py-2.5 text-right text-sm font-bold text-stone-800 outline-none transition ${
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

      {listbox}
    </div>
  );
}

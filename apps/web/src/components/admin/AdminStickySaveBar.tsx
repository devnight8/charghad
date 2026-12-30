'use client';

import { useEffect } from 'react';
import { CheckCircle2, Loader2, Save } from 'lucide-react';

export interface AdminStickySaveBarProps {
  saving: boolean;
  label?: string;
  savingLabel?: string;
  isDirty?: boolean;
  dirtyLabel?: string;
  cleanLabel?: string;
  disabled?: boolean;
  onSave: () => void;
  /** Optional secondary action button rendered beside the save button (e.g. Reset). */
  secondaryAction?: React.ReactNode;
  /** If true, hides the bar completely when neither dirty nor saving (great for bulk tables). */
  hideWhenClean?: boolean;
  /** Enable Ctrl+S / Cmd+S shortcut to trigger save. */
  enableShortcut?: boolean;
  /** Optional form id if the save button should submit a native <form>. */
  formId?: string;
}

/**
 * Floating sticky bottom action bar for admin tabs so Save is always reachable
 * without scrolling back to the top or bottom of long settings pages.
 */
export function AdminStickySaveBar({
  saving,
  label = 'ذخیره تغییرات',
  savingLabel = 'در حال ذخیره…',
  isDirty,
  dirtyLabel = 'تغییرات ذخیره‌نشده دارید',
  cleanLabel = 'همه تغییرات ذخیره شده‌اند',
  disabled = false,
  onSave,
  secondaryAction,
  hideWhenClean = false,
  enableShortcut = true,
  formId,
}: AdminStickySaveBarProps) {
  const isDisabled = disabled || saving;

  useEffect(() => {
    if (!enableShortcut) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && typeof e.key === 'string' && e.key.toLowerCase() === 's') {
        e.preventDefault();
        if (!isDisabled) onSave();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [enableShortcut, isDisabled, onSave]);

  if (hideWhenClean && !isDirty && !saving) return null;

  return (
    <div className="pointer-events-none sticky bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 mt-4 flex justify-center px-1 sm:bottom-4">
      <div
        className={`pointer-events-auto flex w-full max-w-4xl flex-wrap items-center justify-between gap-2 rounded-2xl border px-3 py-2.5 shadow-lg backdrop-blur-md transition sm:gap-2.5 sm:px-4 ${
          isDirty
            ? 'border-amber-300/90 bg-amber-50/95 shadow-amber-900/10'
            : 'border-stone-200/90 bg-white/95 shadow-stone-900/10'
        }`}
      >
        <div className="flex min-w-0 items-center gap-2 text-xs font-bold">
          {isDirty ? (
            <>
              <span className="h-2.5 w-2.5 shrink-0 animate-pulse rounded-full bg-amber-500" />
              <span className="truncate text-amber-900">{dirtyLabel}</span>
            </>
          ) : (
            <>
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              <span className="truncate text-stone-600">
                {isDirty === false ? (
                  cleanLabel
                ) : (
                  <>
                    ذخیره سریع تنظیمات <span className="hidden sm:inline">(Ctrl+S)</span>
                  </>
                )}
              </span>
            </>
          )}
        </div>

        <div className="flex w-full items-center justify-end gap-2 sm:w-auto">
          {secondaryAction}
          <button
            type={formId ? 'submit' : 'button'}
            form={formId}
            disabled={isDisabled}
            onClick={formId ? undefined : onSave}
            className="inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-xl bg-gradient-to-l from-[var(--brand-primary)] to-[var(--brand-primary-hover)] px-4 py-2 text-xs font-black text-white shadow-sm transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50 sm:px-5"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            <span>{saving ? savingLabel : label}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

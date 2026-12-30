'use client';

import React, { useCallback, useEffect, useState } from 'react';

export interface AdminSubTabItem<T extends string> {
  id: T;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  dirty?: boolean;
  badge?: string | number;
  badgeTone?: 'neutral' | 'danger' | 'amber' | 'emerald';
}

export function useAdminSubTab<T extends string>(
  paramKey: string,
  validTabs: readonly T[],
  defaultTab: T,
) {
  const [activeTab, setActiveTabState] = useState<T>(defaultTab);
  const [visited, setVisited] = useState<Set<T>>(() => new Set<T>([defaultTab]));

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const raw = params.get(paramKey) as T | null;
      if (raw && validTabs.includes(raw)) {
        setActiveTabState(raw);
        setVisited((prev) => {
          if (prev.has(raw)) return prev;
          const next = new Set(prev);
          next.add(raw);
          return next;
        });
      }
    } catch {
      // ignore URL parsing errors
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paramKey]);

  const setActiveTab = useCallback(
    (nextTab: T) => {
      setActiveTabState(nextTab);
      setVisited((prev) => {
        if (prev.has(nextTab)) return prev;
        const next = new Set(prev);
        next.add(nextTab);
        return next;
      });
      try {
        const url = new URL(window.location.href);
        url.searchParams.set(paramKey, nextTab);
        window.history.replaceState(
          window.history.state,
          '',
          url.pathname + url.search + url.hash,
        );
      } catch {
        // ignore history errors
      }
    },
    [paramKey],
  );

  return { activeTab, setActiveTab, visited };
}

export function AdminSubTabs<T extends string>({
  ariaLabel,
  tabs,
  activeTab,
  onChange,
  className = '',
}: {
  ariaLabel: string;
  tabs: Array<AdminSubTabItem<T>>;
  activeTab: T;
  onChange: (id: T) => void;
  className?: string;
}) {
  return (
    <nav
      aria-label={ariaLabel}
      className={`flex items-center gap-1.5 overflow-x-auto rounded-3xl border border-stone-200/90 bg-white p-2 shadow-2xs ${className}`}
    >
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const active = activeTab === tab.id;
        const badgeValue =
          typeof tab.badge === 'number' ? tab.badge.toLocaleString('fa-IR') : tab.badge;
        const badgeCls =
          tab.badgeTone === 'danger'
            ? active
              ? 'bg-amber-300 text-amber-950'
              : 'bg-rose-100 text-rose-700'
            : tab.badgeTone === 'amber'
              ? active
                ? 'bg-amber-200 text-amber-950'
                : 'bg-amber-100 text-amber-800'
              : tab.badgeTone === 'emerald'
                ? active
                  ? 'bg-white/25 text-white'
                  : 'bg-emerald-100 text-emerald-700'
                : active
                  ? 'bg-white/25 text-white'
                  : 'bg-stone-100 text-stone-700';

        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChange(tab.id)}
            className={`relative inline-flex min-h-10 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-2xl px-3.5 py-2 text-xs font-bold transition ${
              active
                ? 'bg-[var(--brand-primary)] text-white shadow-sm shadow-pink-500/20'
                : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
            }`}
          >
            <Icon className="h-3.5 w-3.5 shrink-0" />
            <span>{tab.label}</span>
            {badgeValue !== undefined && badgeValue !== '' && (
              <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-black tabular-nums leading-none ${badgeCls}`}>
                {badgeValue}
              </span>
            )}
            {tab.dirty && (
              <span
                title="تغییر ذخیره‌نشده در این تب"
                className={`h-2 w-2 shrink-0 rounded-full ${active ? 'bg-amber-200' : 'bg-amber-500'}`}
              />
            )}
          </button>
        );
      })}
    </nav>
  );
}

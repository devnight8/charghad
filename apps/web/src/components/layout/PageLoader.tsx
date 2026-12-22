'use client';

import { useSiteConfig } from '@/context/SiteConfigContext';

export function PageLoader() {
  const { ux } = useSiteConfig();
  const style = ux?.loadingStyle || 'bar';

  if (style === 'skeleton') {
    return (
      <main
        className="relative mx-auto min-h-[65vh] w-full max-w-store px-4 py-8 sm:py-10"
        dir="rtl"
        aria-live="polite"
        aria-busy="true"
        aria-label="در حال بارگذاری"
      >
        <div className="charghad-loading-bar" aria-hidden="true" />
        <div className="space-y-6">
          <div className="h-52 w-full animate-pulse rounded-3xl bg-stone-200/75 sm:h-72" />
          <div className="flex items-center justify-between gap-4">
            <div className="h-6 w-44 animate-pulse rounded-xl bg-stone-200/75" />
            <div className="h-9 w-28 animate-pulse rounded-full bg-stone-200/60" />
          </div>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="space-y-3 rounded-2xl border border-stone-100 bg-white p-3">
                <div className="aspect-[3/4] w-full animate-pulse rounded-xl bg-stone-200/75" />
                <div className="h-4 w-3/4 animate-pulse rounded-lg bg-stone-200/75" />
                <div className="h-4 w-1/2 animate-pulse rounded-lg bg-stone-200/60" />
              </div>
            ))}
          </div>
        </div>
      </main>
    );
  }

  if (style === 'brand') {
    return (
      <main
        className="relative flex min-h-[65vh] flex-col items-center justify-center bg-[#FAFAF9] px-4"
        dir="rtl"
        aria-live="polite"
        aria-busy="true"
        aria-label="در حال بارگذاری"
      >
        <div className="charghad-loading-bar" aria-hidden="true" />
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="bg-gradient-to-l from-[#1c1917] via-[#e4097f] to-[#1c1917] bg-[length:200%_100%] bg-clip-text text-2xl font-black tracking-tight text-transparent animate-pulse sm:text-3xl">
            حجاب‌سرای چارقد
          </div>
          <div className="h-1 w-24 overflow-hidden rounded-full bg-pink-100">
            <div className="h-full w-1/2 animate-pulse rounded-full bg-gradient-to-l from-[#e4097f] to-[#f472b6]" />
          </div>
          <p className="text-xs font-semibold text-stone-500">در حال بارگذاری…</p>
        </div>
      </main>
    );
  }

  // Default: sleek top progress bar only (no distracting dot in the middle)
  return (
    <main
      className="relative min-h-[60vh] bg-[#FAFAF9]"
      aria-live="polite"
      aria-busy="true"
      aria-label="در حال بارگذاری"
    >
      <div className="charghad-loading-bar" aria-hidden="true" />
    </main>
  );
}

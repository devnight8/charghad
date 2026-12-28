'use client';

import { usePathname } from 'next/navigation';
import { useSiteConfig } from '@/context/SiteConfigContext';

export type LoaderVariant = 'home' | 'catalog' | 'product' | 'article' | 'admin' | 'account';

function detectVariant(pathname: string): LoaderVariant {
  if (pathname === '/' || pathname === '/v2') return 'home';
  if (pathname.startsWith('/admin')) return 'admin';
  if (pathname.startsWith('/product/')) return 'product';
  if (pathname.startsWith('/mag/')) return 'article';
  if (pathname.startsWith('/mag')) return 'catalog';
  if (pathname.startsWith('/my-account') || pathname.startsWith('/checkout') || pathname.startsWith('/wishlist')) {
    return 'account';
  }
  return 'catalog';
}

function SkeletonBlock({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse rounded-2xl bg-stone-200/75 ${className}`} />;
}

function PageSkeleton({ variant }: { variant: LoaderVariant }) {
  if (variant === 'admin') {
    return (
      <div className="flex min-h-screen bg-[#F6F5F3]" dir="rtl">
        <aside className="hidden w-64 shrink-0 border-l border-stone-200/70 bg-white p-4 lg:block">
          <SkeletonBlock className="mb-5 h-10 w-36" />
          <SkeletonBlock className="mb-4 h-9 w-full rounded-xl" />
          <div className="space-y-2.5">
            {Array.from({ length: 8 }).map((_, i) => (
              <SkeletonBlock key={i} className="h-9 w-full rounded-xl" />
            ))}
          </div>
        </aside>
        <div className="flex-1 p-5 sm:p-7">
          <div className="mb-6 flex items-center justify-between gap-4">
            <SkeletonBlock className="h-8 w-44" />
            <div className="flex gap-2">
              <SkeletonBlock className="h-9 w-24 rounded-xl" />
              <SkeletonBlock className="h-9 w-28 rounded-xl" />
            </div>
          </div>
          <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <SkeletonBlock key={i} className="h-28 rounded-3xl" />
            ))}
          </div>
          <SkeletonBlock className="h-72 w-full rounded-3xl" />
        </div>
      </div>
    );
  }

  if (variant === 'product') {
    return (
      <div className="mx-auto w-full max-w-store px-4 py-8" dir="rtl">
        <SkeletonBlock className="mb-6 h-4 w-52 rounded-lg" />
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-5">
            <SkeletonBlock className="aspect-[3/4] w-full rounded-3xl" />
            <div className="grid grid-cols-4 gap-2.5">
              {Array.from({ length: 4 }).map((_, i) => (
                <SkeletonBlock key={i} className="aspect-square rounded-xl" />
              ))}
            </div>
          </div>
          <div className="space-y-5 lg:col-span-7">
            <SkeletonBlock className="h-8 w-3/4" />
            <SkeletonBlock className="h-5 w-40 rounded-lg" />
            <SkeletonBlock className="h-9 w-48" />
            <div className="flex flex-wrap gap-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <SkeletonBlock key={i} className="h-10 w-16 rounded-xl" />
              ))}
            </div>
            <SkeletonBlock className="h-12 w-full rounded-2xl sm:w-80" />
            <div className="grid grid-cols-2 gap-3 pt-2 sm:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <SkeletonBlock key={i} className="h-11 rounded-xl" />
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (variant === 'article') {
    return (
      <div className="mx-auto w-full max-w-3xl space-y-6 px-4 py-10" dir="rtl">
        <SkeletonBlock className="h-4 w-44 rounded-lg" />
        <SkeletonBlock className="h-9 w-4/5" />
        <SkeletonBlock className="aspect-[16/9] w-full rounded-3xl" />
        <div className="space-y-3">
          {Array.from({ length: 7 }).map((_, i) => (
            <SkeletonBlock key={i} className={`h-4 rounded-lg ${i === 6 ? 'w-2/3' : 'w-full'}`} />
          ))}
        </div>
      </div>
    );
  }

  if (variant === 'account') {
    return (
      <div className="mx-auto w-full max-w-store px-4 py-8" dir="rtl">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-4">
            <SkeletonBlock className="h-44 w-full rounded-3xl" />
            <SkeletonBlock className="h-12 w-full rounded-2xl" />
            <SkeletonBlock className="h-12 w-full rounded-2xl" />
          </div>
          <div className="space-y-4 lg:col-span-8">
            <SkeletonBlock className="h-36 w-full rounded-3xl" />
            <SkeletonBlock className="h-64 w-full rounded-3xl" />
          </div>
        </div>
      </div>
    );
  }

  if (variant === 'home') {
    return (
      <div className="mx-auto w-full max-w-store space-y-8 px-4 py-6 sm:py-8" dir="rtl">
        <SkeletonBlock className="h-56 w-full rounded-3xl sm:h-80" />
        <div className="grid grid-cols-4 gap-3 sm:grid-cols-8">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="flex flex-col items-center gap-2">
              <SkeletonBlock className="h-14 w-14 rounded-full sm:h-16 sm:w-16" />
              <SkeletonBlock className="h-3 w-12 rounded-md" />
            </div>
          ))}
        </div>
        <div className="flex items-center justify-between">
          <SkeletonBlock className="h-7 w-44" />
          <SkeletonBlock className="h-8 w-24 rounded-full" />
        </div>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="space-y-3 rounded-2xl border border-stone-100 bg-white p-3">
              <SkeletonBlock className="aspect-[3/4] w-full rounded-xl" />
              <SkeletonBlock className="h-4 w-3/4 rounded-lg" />
              <SkeletonBlock className="h-4 w-1/2 rounded-lg" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  // catalog (/shop, /[category], /mag)
  return (
    <div className="mx-auto w-full max-w-store px-4 py-8" dir="rtl">
      <div className="mb-6 flex items-center justify-between gap-4">
        <SkeletonBlock className="h-7 w-48" />
        <SkeletonBlock className="h-9 w-36 rounded-xl" />
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="hidden space-y-3 lg:col-span-3 lg:block">
          <SkeletonBlock className="h-10 w-full rounded-xl" />
          <SkeletonBlock className="h-44 w-full rounded-2xl" />
          <SkeletonBlock className="h-36 w-full rounded-2xl" />
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:col-span-9">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="space-y-3 rounded-2xl border border-stone-100 bg-white p-3">
              <SkeletonBlock className="aspect-[3/4] w-full rounded-xl" />
              <SkeletonBlock className="h-4 w-4/5 rounded-lg" />
              <SkeletonBlock className="h-4 w-1/2 rounded-lg" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function PageLoader({ variant }: { variant?: LoaderVariant }) {
  const pathname = usePathname() || '/';
  const { ux } = useSiteConfig();
  const style = ux?.loadingStyle || 'bar';
  const resolvedVariant = variant ?? detectVariant(pathname);

  if (style === 'skeleton') {
    return (
      <div
        className="relative min-h-[110vh] bg-[#FAFAF9]"
        dir="rtl"
        aria-live="polite"
        aria-busy="true"
        aria-label="در حال بارگذاری"
      >
        <div className="charghad-loading-bar" aria-hidden="true" />
        <PageSkeleton variant={resolvedVariant} />
      </div>
    );
  }

  if (style === 'brand') {
    return (
      <div
        className="relative flex min-h-[110vh] flex-col items-center justify-start bg-[#FAFAF9] px-4 pt-[32vh]"
        dir="rtl"
        aria-live="polite"
        aria-busy="true"
        aria-label="در حال بارگذاری"
      >
        <div className="charghad-loading-bar" aria-hidden="true" />
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="animate-pulse bg-gradient-to-l from-[#1c1917] via-[var(--brand-primary)] to-[#1c1917] bg-[length:200%_100%] bg-clip-text text-2xl font-black tracking-tight text-transparent sm:text-3xl">
            حجاب‌سرای چارقد
          </div>
          <div className="h-1 w-24 overflow-hidden rounded-full bg-pink-100">
            <div className="h-full w-1/2 animate-pulse rounded-full bg-gradient-to-l from-[var(--brand-primary)] to-[#f472b6]" />
          </div>
          <p className="text-xs font-semibold text-stone-500">در حال بارگذاری…</p>
        </div>
      </div>
    );
  }

  // Default: sleek top progress bar only (no center dot)
  return (
    <div
      className="relative min-h-[110vh] bg-[#FAFAF9]"
      aria-live="polite"
      aria-busy="true"
      aria-label="در حال بارگذاری"
    >
      <div className="charghad-loading-bar" aria-hidden="true" />
    </div>
  );
}

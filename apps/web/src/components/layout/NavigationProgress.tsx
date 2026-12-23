'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';

function NavigationProgressInner() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const searchKey = searchParams?.toString() || '';

  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(0);

  const incTimer = useRef<number | null>(null);
  const hideTimer = useRef<number | null>(null);
  const safetyTimer = useRef<number | null>(null);

  const clearAllTimers = () => {
    if (incTimer.current) {
      window.clearInterval(incTimer.current);
      incTimer.current = null;
    }
    if (hideTimer.current) {
      window.clearTimeout(hideTimer.current);
      hideTimer.current = null;
    }
    if (safetyTimer.current) {
      window.clearTimeout(safetyTimer.current);
      safetyTimer.current = null;
    }
  };

  const finish = () => {
    if (incTimer.current) {
      window.clearInterval(incTimer.current);
      incTimer.current = null;
    }
    if (safetyTimer.current) {
      window.clearTimeout(safetyTimer.current);
      safetyTimer.current = null;
    }
    setProgress(100);
    hideTimer.current = window.setTimeout(() => {
      setVisible(false);
      setProgress(0);
    }, 240);
  };

  const start = () => {
    clearAllTimers();
    setVisible(true);
    setProgress(22);
    incTimer.current = window.setInterval(() => {
      setProgress((prev) => {
        if (prev >= 86) return prev;
        return Math.min(86, prev + Math.max(1.5, (88 - prev) * 0.14));
      });
    }, 180);
    safetyTimer.current = window.setTimeout(finish, 10000);
  };

  // Complete progress bar and jump instantly to top when route changes
  useEffect(() => {
    if (visible) {
      finish();
    }
    if (typeof window !== 'undefined' && !window.location.hash) {
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, searchKey]);

  // Listen to internal link clicks globally for 0ms instant visual feedback
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

      const target = event.target as HTMLElement | null;
      const anchor = target?.closest('a[href]') as HTMLAnchorElement | null;
      if (!anchor) return;
      if (anchor.target && anchor.target !== '_self') return;
      if (anchor.hasAttribute('download')) return;

      const rawHref = anchor.getAttribute('href') || '';
      if (
        !rawHref ||
        rawHref.startsWith('#') ||
        rawHref.startsWith('mailto:') ||
        rawHref.startsWith('tel:') ||
        rawHref.startsWith('javascript:')
      ) {
        return;
      }

      try {
        const nextUrl = new URL(anchor.href, window.location.href);
        if (nextUrl.origin !== window.location.origin) return;
        const current = window.location.pathname + window.location.search;
        const next = nextUrl.pathname + nextUrl.search;
        if (current === next) return;
        start();
      } catch {
        // Ignore malformed URLs
      }
    };

    document.addEventListener('click', onClick, true);
    return () => {
      document.removeEventListener('click', onClick, true);
      clearAllTimers();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!visible) return null;

  return (
    <div
      className="pointer-events-none fixed inset-x-0 top-0 z-[9999] h-[3px] bg-pink-500/10"
      aria-hidden="true"
    >
      <div
        className="h-full bg-gradient-to-l from-[var(--brand-primary)] via-[#f472b6] to-[var(--brand-primary)] shadow-[0_0_10px_rgba(228,9,127,0.65)] transition-[width,opacity] duration-200 ease-out"
        style={{
          width: `${progress}%`,
          opacity: progress >= 100 ? 0 : 1,
        }}
      />
    </div>
  );
}

export function NavigationProgress() {
  return (
    <Suspense fallback={null}>
      <NavigationProgressInner />
    </Suspense>
  );
}

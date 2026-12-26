'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Copy,
  Home,
  PhoneCall,
  RefreshCw,
  ShoppingBag,
} from 'lucide-react';

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    console.error('[Charghad Error Boundary]', error);
  }, [error]);

  const handleCopyDigest = async () => {
    if (!error.digest) return;
    try {
      await navigator.clipboard.writeText(error.digest);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard restrictions
    }
  };

  return (
    <main className="relative flex min-h-[72vh] items-center justify-center overflow-hidden bg-gradient-to-b from-[#FAFAF9] via-rose-50/40 to-[#FAFAF9] px-4 py-20">
      <div className="pointer-events-none absolute -top-24 right-1/4 h-72 w-72 rounded-full bg-[var(--brand-primary)]/12 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 left-1/4 h-72 w-72 rounded-full bg-amber-400/12 blur-3xl" />

      <div className="relative mx-auto w-full max-w-xl rounded-3xl border border-stone-200/80 bg-white/95 p-8 text-center shadow-2xl shadow-stone-200/70 backdrop-blur sm:p-12">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3.5 py-1 text-xs font-bold text-rose-700 ring-1 ring-rose-200/70">
          <AlertTriangle className="h-3.5 w-3.5" />
          خطای موقت سرور · حجاب‌سرای چارقد
        </span>

        <div className="mt-4 bg-gradient-to-l from-[#1C1917] via-[var(--brand-primary)] to-amber-600 bg-clip-text text-8xl font-black tracking-tight text-transparent sm:text-9xl">
          ۵۰۰
        </div>

        <h1 className="mt-3 text-xl font-black text-stone-900 sm:text-2xl">
          دریافت اطلاعات با اختلال روبه‌رو شد!
        </h1>
        <p className="mx-auto mt-2.5 max-w-md text-sm leading-7 text-stone-500">
          متأسفانه یک خطای موقتی در پردازش درخواست شما رخ داد. می‌توانید همین الان دوباره تلاش کنید یا چند لحظه بعد به همین صفحه سر بزنید.
        </p>

        {error.digest && (
          <div className="mt-5 flex items-center justify-center">
            <button
              type="button"
              onClick={handleCopyDigest}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-stone-200 bg-stone-50 px-3 py-1.5 text-[11px] font-bold text-stone-600 transition hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]"
              title="کپی کد پیگیری خطا برای ارسال به پشتیبانی"
            >
              <span>کد پیگیری خطا:</span>
              <span dir="ltr" className="font-mono text-stone-900">
                {error.digest}
              </span>
              {copied ? (
                <Check className="h-3.5 w-3.5 text-emerald-600" />
              ) : (
                <Copy className="h-3.5 w-3.5 text-stone-400" />
              )}
            </button>
          </div>
        )}

        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-gradient-to-l from-[var(--brand-primary)] to-[var(--brand-primary-hover)] px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-pink-500/20 transition hover:brightness-110 sm:w-auto"
          >
            <RefreshCw className="h-4 w-4" />
            تلاش مجدد
          </button>
          <Link
            href="/"
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-stone-200 bg-white px-6 py-3.5 text-sm font-bold text-stone-800 transition hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)] sm:w-auto"
          >
            <Home className="h-4 w-4" />
            بازگشت به صفحه اصلی
          </Link>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-4 border-t border-stone-100 pt-5 text-xs font-bold text-stone-500">
          <Link
            href="/shop"
            className="inline-flex items-center gap-1 hover:text-[var(--brand-primary)]"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            مشاهده فروشگاه
          </Link>
          <Link
            href="/track-order"
            className="inline-flex items-center gap-1 hover:text-[var(--brand-primary)]"
          >
            <ArrowRight className="h-3.5 w-3.5" />
            پیگیری سفارش
          </Link>
          <Link
            href="/contact-us"
            className="inline-flex items-center gap-1 hover:text-[var(--brand-primary)]"
          >
            <PhoneCall className="h-3.5 w-3.5" />
            تماس با پشتیبانی
          </Link>
        </div>
      </div>
    </main>
  );
}

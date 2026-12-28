import Link from 'next/link';
import { Home, ShoppingBag, ArrowRight, Sparkles } from 'lucide-react';
import { NotFoundBeacon } from '@/components/shared/NotFoundBeacon';

export default function NotFound() {
  return (
    <main className="relative flex min-h-[72vh] items-center justify-center overflow-hidden bg-gradient-to-b from-[#FAFAF9] via-pink-50/35 to-[#FAFAF9] px-4 py-20">
      <NotFoundBeacon />
      <div className="pointer-events-none absolute -top-24 right-1/4 h-72 w-72 rounded-full bg-[var(--brand-primary)]/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 left-1/4 h-72 w-72 rounded-full bg-amber-400/10 blur-3xl" />

      <div className="relative mx-auto w-full max-w-xl rounded-3xl border border-stone-200/80 bg-white/95 p-8 text-center shadow-2xl shadow-stone-200/70 backdrop-blur sm:p-12">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-pink-50 px-3.5 py-1 text-xs font-bold text-[var(--brand-primary)]">
          <Sparkles className="h-3.5 w-3.5" />
          حجاب‌سرای چارقد
        </span>

        <div className="mt-4 bg-gradient-to-l from-[#1C1917] via-[var(--brand-primary)] to-[#1C1917] bg-clip-text text-8xl font-black tracking-tight text-transparent sm:text-9xl">
          ۴۰۴
        </div>

        <h1 className="mt-3 text-xl font-black text-stone-900 sm:text-2xl">
          این صفحه پیدا نشد!
        </h1>
        <p className="mx-auto mt-2.5 max-w-md text-sm leading-7 text-stone-500">
          ممکن است آدرس صفحه تغییر کرده باشد، محصول مورد نظرتان حذف شده باشد یا لینک را اشتباه وارد کرده باشید.
        </p>

        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            href="/"
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-l from-[var(--brand-primary)] to-[var(--brand-primary-hover)] px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-pink-500/20 transition hover:brightness-110 sm:w-auto"
          >
            <Home className="h-4 w-4" />
            بازگشت به صفحه اصلی
          </Link>
          <Link
            href="/shop"
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-stone-200 bg-white px-6 py-3.5 text-sm font-bold text-stone-800 transition hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)] sm:w-auto"
          >
            <ShoppingBag className="h-4 w-4" />
            مشاهده فروشگاه
          </Link>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-4 border-t border-stone-100 pt-5 text-xs font-bold text-stone-500">
          <Link href="/mag" className="inline-flex items-center gap-1 hover:text-[var(--brand-primary)]">
            <ArrowRight className="h-3.5 w-3.5" />
            مجله چارقد
          </Link>
          <Link href="/contact-us" className="inline-flex items-center gap-1 hover:text-[var(--brand-primary)]">
            تماس با پشتیبانی
          </Link>
          <Link href="/my-account" className="inline-flex items-center gap-1 hover:text-[var(--brand-primary)]">
            حساب کاربری
          </Link>
        </div>
      </div>
    </main>
  );
}

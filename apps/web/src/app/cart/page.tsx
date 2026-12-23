'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronDown, Minus, Plus, ShoppingBag, Tag, Trash2, Truck, X } from 'lucide-react';
import { CartReminder } from '@/components/Club';
import { useSiteConfig } from '@/context/SiteConfigContext';
import { methodIds, shippingFee } from '@charghad/shared';
import { useCart } from '@/context/CartContext';
import { formatToman } from '@/lib/catalog';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

export default function CartPage() {
  const {
    items,
    subtotal,
    totalQuantity,
    updateQuantity,
    removeItem,
    appliedCoupon,
    setAppliedCoupon,
  } = useCart();
  const [couponOpen, setCouponOpen] = useState(false);
  const [couponCode, setCouponCode] = useState('');
  const [couponFeedback, setCouponFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [couponSubmitting, setCouponSubmitting] = useState(false);

  const discountAmount = appliedCoupon?.discountAmount || 0;
  const { general } = useSiteConfig();
  const rule = methodIds.map(id => general.shipping[id]).find(method => method.enabled)!;
  const shippingCost = items.length ? shippingFee(rule, subtotal - discountAmount) : 0;
  const finalTotal = Math.max(0, subtotal - discountAmount + shippingCost);

  useEffect(() => {
    if (appliedCoupon) {
      setCouponCode(appliedCoupon.code);
      setCouponOpen(true);
    }
  }, [appliedCoupon?.code]);

  useEffect(() => {
    if (!appliedCoupon || appliedCoupon.subtotal === subtotal) return;

    const controller = new AbortController();
    const refreshCoupon = async () => {
      try {
        const response = await fetch(`${API_BASE}/coupons/validate`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code: appliedCoupon.code, subtotal }),
          signal: controller.signal,
        });
        if (!response.ok) {
          const error = await response.json().catch(() => ({}));
          throw new Error(Array.isArray(error.message) ? error.message[0] : error.message || 'کد تخفیف دیگر قابل استفاده نیست.');
        }
        const coupon = await response.json();
        setAppliedCoupon(coupon);
        setCouponFeedback({
          type: 'success',
          message: `تخفیف ${formatToman(coupon.discountAmount)} تومانی با مبلغ جدید سبد هماهنگ شد.`,
        });
      } catch (error) {
        if (controller.signal.aborted) return;
        setAppliedCoupon(null);
        setCouponFeedback({
          type: 'error',
          message: error instanceof Error ? error.message : 'اعتبار کد تخفیف بررسی نشد.',
        });
      }
    };

    void refreshCoupon();
    return () => controller.abort();
  }, [subtotal, appliedCoupon, setAppliedCoupon]);

  const applyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponCode.trim()) {
      setCouponFeedback({ type: 'error', message: 'کد تخفیف را وارد کنید.' });
      return;
    }

    setCouponSubmitting(true);
    setCouponFeedback(null);
    try {
      const response = await fetch(`${API_BASE}/coupons/validate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: couponCode.trim(), subtotal }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(
          Array.isArray(result.message)
            ? result.message[0]
            : result.message || 'این کد تخفیف معتبر نیست.',
        );
      }

      setAppliedCoupon(result);
      setCouponCode(result.code);
      setCouponFeedback({
        type: 'success',
        message: `${formatToman(result.discountAmount)} تومان تخفیف روی سفارشتان اعمال شد.`,
      });
      toast.success('کد تخفیف اعمال شد.');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'بررسی کد تخفیف انجام نشد.';
      setCouponFeedback({ type: 'error', message });
      toast.error(message);
    } finally {
      setCouponSubmitting(false);
    }
  };

  return (
    <div className="store-container py-8">
      {/* 3-Step Progress Bar matching charghadhejab.com/cart */}
      <div className="mb-8 flex items-center justify-center gap-3 text-xs font-bold sm:gap-6 sm:text-sm">
        <div className="flex items-center gap-2 text-brand">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand text-white">۱</span>
          <span>سبد خرید</span>
        </div>
        <span className="h-px w-8 bg-line sm:w-16" />
        <div className="flex items-center gap-2 text-ink-muted">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-surface text-ink-muted">۲</span>
          <span>تسویه حساب</span>
        </div>
        <span className="h-px w-8 bg-line sm:w-16" />
        <div className="flex items-center gap-2 text-ink-muted">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-surface text-ink-muted">۳</span>
          <span>تکمیل سفارش</span>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="mx-auto max-w-md rounded-2xl border border-line-light bg-white p-10 text-center shadow-sm">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-surface text-brand">
            <ShoppingBag className="h-8 w-8" />
          </div>
          <h1 className="text-lg font-extrabold text-ink-heading">سبد خرید شما در حال حاضر خالی است</h1>
          <p className="mt-2 text-xs text-ink-muted">
            برای مشاهده جدیدترین چادرها، عباها و روسری‌های چارقد وارد فروشگاه شوید.
          </p>
          <Link
            href="/shop"
            className="mt-6 inline-block rounded-pill bg-brand px-6 py-3 text-xs font-bold text-white transition hover:bg-brand-hover"
          >
            مشاهده محصولات و شروع خرید
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Cart Items Card */}
          <div className="rounded-2xl border border-line-light bg-white p-5 lg:col-span-8">
            <div className="mb-4 flex items-center justify-between border-b border-line-light pb-3">
              <h1 className="text-lg font-extrabold text-ink-heading">سبد خرید شما</h1>
              <span className="rounded-pill bg-surface px-3 py-1 text-xs font-bold text-ink-heading">
                {totalQuantity.toLocaleString('fa-IR')} کالا
              </span>
            </div>

            <div className="divide-y divide-line-light">
              {items.map((item) => (
                <div key={item.key} className="flex flex-wrap items-center justify-between gap-4 py-4">
                  <div className="flex items-center gap-4">
                    <Link
                      href={`/product/${item.slug}`}
                      className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-surface"
                    >
                      {item.imageUrl ? (
                        <img
                          src={item.imageUrl}
                          alt={item.title}
                          className="h-full w-full object-cover object-top"
                        />
                      ) : (
                        <span className="flex h-full w-full items-center justify-center text-xl font-extrabold text-brand">
                          چ
                        </span>
                      )}
                    </Link>
                    <div>
                      <Link
                        href={`/product/${item.slug}`}
                        className="text-sm font-bold text-ink-heading hover:text-brand"
                      >
                        {item.title}
                      </Link>
                      {item.variantLabel && (
                        <p className="mt-1 text-xs text-ink-muted">{item.variantLabel}</p>
                      )}
                      <p className="mt-1 text-xs font-semibold text-ink-body">
                        قیمت واحد: {formatToman(item.unitPrice)} تومان
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="flex items-center rounded-lg border border-line">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.key, item.quantity - 1)}
                        className="px-2.5 py-1.5 text-ink-heading hover:text-brand"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-8 text-center text-xs font-bold">
                        {item.quantity.toLocaleString('fa-IR')}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.key, item.quantity + 1)}
                        className="px-2.5 py-1.5 text-ink-heading hover:text-brand"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <span className="min-w-[110px] text-left text-sm font-extrabold text-brand">
                      {formatToman(item.unitPrice * item.quantity)} تومان
                    </span>

                    <button
                      type="button"
                      onClick={() => removeItem(item.key)}
                      className="rounded-full p-1.5 text-ink-muted hover:bg-red-50 hover:text-red-500"
                      aria-label="حذف کالا"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Order Summary Card */}
          <div className="lg:col-span-4">
            <div className="sticky top-36 rounded-2xl border border-line-light bg-white p-5 shadow-sm">
              <h2 className="mb-4 border-b border-line-light pb-3 text-base font-extrabold text-ink-heading">
                خلاصه سفارش
              </h2>

              <div className="space-y-3 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-ink-body">جمع کل کالاها</span>
                  <span className="font-bold text-ink-heading">{formatToman(subtotal)} تومان</span>
                </div>

                {discountAmount > 0 && (
                  <div className="flex items-center justify-between text-green-700">
                    <span>
                      تخفیف{appliedCoupon?.type === 'PERCENT' ? ` (${appliedCoupon.value}٪)` : ''}
                    </span>
                    <span className="font-bold">-{formatToman(discountAmount)} تومان</span>
                  </div>
                )}

                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-ink-body">
                    <Truck className="h-4 w-4 text-brand" />
                    <span>برآورد ارسال · {rule.title}</span>
                  </span>
                  <span className="font-bold text-green-700">
                    {rule.collect ? 'پس‌کرایه' : !shippingCost ? 'ارسال رایگان' : `${formatToman(shippingCost)} تومان`}
                  </span>
                </div>
              </div>

              {/* Coupon Toggle */}
              <div className="mt-4 border-t border-line-light pt-3">
                <button
                  type="button"
                  onClick={() => setCouponOpen((v) => !v)}
                  aria-expanded={couponOpen}
                  aria-controls="cart-coupon-panel"
                  className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-xs font-bold transition ${
                    appliedCoupon
                      ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                      : 'text-brand hover:bg-brand/5'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    {appliedCoupon ? <Check className="h-4 w-4" /> : <Tag className="h-4 w-4" />}
                    <span>
                      {appliedCoupon ? `کد ${appliedCoupon.code} اعمال شد` : 'کد تخفیف دارید؟'}
                    </span>
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 transition-transform duration-300 ${couponOpen ? 'rotate-180' : ''}`}
                  />
                </button>

                <AnimatePresence initial={false}>
                  {couponOpen && (
                    <motion.div
                      id="cart-coupon-panel"
                      key="coupon-panel"
                      initial={{ height: 0, opacity: 0, y: -6 }}
                      animate={{ height: 'auto', opacity: 1, y: 0 }}
                      exit={{ height: 0, opacity: 0, y: -6 }}
                      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden"
                    >
                      <form noValidate onSubmit={applyCoupon} className="space-y-2.5 px-1 pb-1 pt-3">
                        {appliedCoupon && (
                          <div className="flex items-center justify-between rounded-xl border border-emerald-100 bg-emerald-50/70 px-3 py-2">
                            <span className="flex min-w-0 items-center gap-2 text-[11px] font-semibold text-emerald-700">
                              <Check className="h-4 w-4 shrink-0" />
                              <span className="truncate">
                                {appliedCoupon.code} · {formatToman(discountAmount)} تومان تخفیف
                              </span>
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setAppliedCoupon(null);
                                setCouponCode('');
                                setCouponFeedback(null);
                              }}
                              className="mr-2 inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-bold text-ink-muted transition hover:bg-white hover:text-rose-600"
                              aria-label="حذف کد تخفیف"
                            >
                              <X className="h-3.5 w-3.5" />
                              حذف
                            </button>
                          </div>
                        )}
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={couponCode}
                            onChange={(e) => {
                              setCouponCode(e.target.value.toUpperCase());
                              setCouponFeedback(null);
                            }}
                            placeholder="کد تخفیف را وارد کنید"
                            aria-label="کد تخفیف"
                            autoComplete="off"
                            dir="ltr"
                            className="min-w-0 flex-1 rounded-xl border border-line-light bg-surface/60 px-3 py-2.5 text-left text-xs font-semibold tracking-wide outline-none transition placeholder:text-right placeholder:font-normal placeholder:tracking-normal focus:border-brand focus:bg-white focus:ring-2 focus:ring-brand/10"
                          />
                          <button
                            type="submit"
                            disabled={couponSubmitting || !couponCode.trim()}
                            className="min-w-20 rounded-xl bg-ink-heading px-3 py-2.5 text-xs font-bold text-white transition hover:bg-brand disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {couponSubmitting ? 'بررسی...' : 'اعمال'}
                          </button>
                        </div>
                        {couponFeedback && (
                          <p
                            role="status"
                            className={`text-[11px] font-medium leading-5 ${
                              couponFeedback.type === 'success' ? 'text-emerald-700' : 'text-rose-600'
                            }`}
                          >
                            {couponFeedback.message}
                          </p>
                        )}
                      </form>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Final Total */}
              <div className="mt-5 flex items-center justify-between border-t border-line-light pt-4">
                <span className="text-sm font-bold text-ink-heading">مبلغ قابل پرداخت</span>
                <span className="text-lg font-extrabold text-brand">
                  {formatToman(finalTotal)} تومان
                </span>
              </div>

              <Link
                href="/checkout"
                className="mt-5 block w-full rounded-lg bg-brand py-3.5 text-center text-sm font-bold text-white shadow transition hover:bg-brand-hover"
              >
                ثبت سفارش و ادامه تسویه حساب
              </Link>

              <div className="mt-3 flex justify-center border-t border-line-light pt-3">
                <CartReminder />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

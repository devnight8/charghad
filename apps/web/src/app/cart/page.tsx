'use client';

import { useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { Check, Minus, Plus, ShoppingBag, Tag, Trash2, Truck } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { formatToman } from '@/lib/catalog';

export default function CartPage() {
  const { items, subtotal, totalQuantity, updateQuantity, removeItem } = useCart();
  const [couponOpen, setCouponOpen] = useState(false);
  const [couponCode, setCouponCode] = useState('');
  const [discountPercent, setDiscountPercent] = useState(0);
  const [couponMessage, setCouponMessage] = useState('');

  const discountAmount = Math.floor((subtotal * discountPercent) / 100);
  const freeShipping = subtotal - discountAmount >= 2_000_000;
  const shippingCost = items.length === 0 ? 0 : freeShipping ? 0 : 65_000;
  const finalTotal = Math.max(0, subtotal - discountAmount + shippingCost);

  const applyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponCode.trim()) {
      toast.error('لطفاً کد تخفیف را وارد کنید');
      return;
    }
    if (couponCode.trim().toUpperCase() === 'CHARGHAD10') {
      setDiscountPercent(10);
      setCouponMessage('کد تخفیف ۱۰٪ با موفقیت اعمال شد!');
      toast.success('کد تخفیف ۱۰٪ با موفقیت اعمال شد!');
    } else {
      setDiscountPercent(0);
      setCouponMessage('کد تخفیف نامعتبر است (برای تست: CHARGHAD10)');
      toast.error('کد تخفیف وارد شده معتبر نیست', {
        description: 'برای تست از کد CHARGHAD10 استفاده کنید.',
      });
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
                    <span>تخفیف ({discountPercent}٪)</span>
                    <span className="font-bold">-{formatToman(discountAmount)} تومان</span>
                  </div>
                )}

                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-ink-body">
                    <Truck className="h-4 w-4 text-brand" />
                    <span>هزینه ارسال</span>
                  </span>
                  <span className="font-bold text-green-700">
                    {freeShipping ? 'ارسال رایگان' : `${formatToman(shippingCost)} تومان`}
                  </span>
                </div>
              </div>

              {/* Coupon Toggle */}
              <div className="mt-4 border-t border-line-light pt-4">
                <button
                  type="button"
                  onClick={() => setCouponOpen((v) => !v)}
                  className="flex items-center gap-1.5 text-xs font-bold text-brand hover:underline"
                >
                  <Tag className="h-3.5 w-3.5" />
                  <span>کد تخفیف دارید؟</span>
                </button>

                {couponOpen && (
                  <form noValidate onSubmit={applyCoupon} className="mt-3 space-y-2">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={couponCode}
                        onChange={(e) => setCouponCode(e.target.value)}
                        placeholder="مثلاً CHARGHAD10"
                        className="flex-1 rounded-lg border border-line bg-surface px-3 py-2 text-xs focus:border-brand focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="rounded-lg bg-ink-heading px-4 py-2 text-xs font-bold text-white hover:bg-brand"
                      >
                        اعمال
                      </button>
                    </div>
                    {couponMessage && (
                      <p className="flex items-center gap-1 text-[11px] font-medium text-brand">
                        <Check className="h-3.5 w-3.5" />
                        <span>{couponMessage}</span>
                      </p>
                    )}
                  </form>
                )}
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
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

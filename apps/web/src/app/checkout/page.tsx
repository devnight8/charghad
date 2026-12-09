'use client';

import { useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import {
  CheckCircle2,
  CreditCard,
  MapPin,
  Package,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { LocalOrder, useAuth } from '@/context/AuthContext';
import { formatToman } from '@/lib/catalog';

export default function CheckoutPage() {
  const { items, subtotal, clearCart } = useCart();
  const { addresses, createLocalOrder } = useAuth();

  const [selectedAddressId, setSelectedAddressId] = useState<string>(addresses[0]?.id || '');
  const [shippingMethod, setShippingMethod] = useState<'post_pishtaz' | 'tipax'>('post_pishtaz');
  const [gateway, setGateway] = useState<'zarinpal' | 'zibal' | 'sandbox'>('zarinpal');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [completedOrder, setCompletedOrder] = useState<LocalOrder | null>(null);

  const freeShipping = subtotal >= 2_000_000;
  const shippingCost = shippingMethod === 'tipax' ? 0 : freeShipping ? 0 : 65_000;
  const totalAmount = subtotal + shippingCost;

  const handlePlaceOrder = () => {
    const chosenAddress = addresses.find((a) => a.id === selectedAddressId) || addresses[0];
    if (!chosenAddress) {
      toast.error('لطفاً ابتدا یک آدرس در حساب کاربری ثبت کنید');
      return;
    }
    if (items.length === 0) {
      toast.error('سبد خرید شما خالی است');
      return;
    }

    setSubmitting(true);
    setTimeout(() => {
      const order = createLocalOrder({
        status: 'PAID',
        subtotal,
        discountAmount: 0,
        shippingCost,
        totalAmount,
        paymentGateway: gateway,
        shippingMethod: shippingMethod === 'post_pishtaz' ? 'پست پیشتاز' : 'تیپاکس (پس‌کرایه)',
        address: chosenAddress,
        items: items.map((i) => ({
          productId: i.productId,
          title: i.title,
          variantLabel: i.variantLabel,
          quantity: i.quantity,
          unitPrice: i.unitPrice,
          imageUrl: i.imageUrl,
        })),
      });
      clearCart();
      setCompletedOrder(order);
      setSubmitting(false);
      toast.success(`سفارش ${order.orderNumber} با موفقیت ثبت و پرداخت شد!`);
    }, 650);
  };

  if (completedOrder) {
    return (
      <div className="store-container py-12">
        <div className="mx-auto max-w-lg rounded-3xl border border-emerald-200 bg-white p-8 text-center shadow-xl">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
            <CheckCircle2 className="h-9 w-9" />
          </div>
          <h1 className="text-2xl font-black text-ink-heading">سفارش شما با موفقیت ثبت شد!</h1>
          <p className="mt-2 text-xs leading-6 text-ink-body">
            ممنون از خرید شما از حجاب‌سرای چارقد. سفارش شما وارد مرحله آماده‌سازی شد.
          </p>

          <div className="my-6 space-y-2 rounded-2xl bg-surface p-4 text-xs">
            <div className="flex justify-between">
              <span className="text-ink-muted">شماره سفارش:</span>
              <span className="font-black text-ink-heading">{completedOrder.orderNumber}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-ink-muted">مبلغ پرداخت‌شده:</span>
              <span className="font-black text-brand">
                {formatToman(completedOrder.totalAmount)} تومان
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-ink-muted">روش ارسال:</span>
              <span className="font-bold text-ink-heading">{completedOrder.shippingMethod}</span>
            </div>
          </div>

          <div className="flex flex-wrap justify-center gap-3">
            <Link
              href="/my-account"
              className="rounded-full bg-brand px-6 py-3 text-xs font-bold text-white hover:bg-brand-hover"
            >
              پیگیری در حساب کاربری
            </Link>
            <Link
              href="/shop"
              className="rounded-full border border-line bg-white px-6 py-3 text-xs font-bold text-ink-heading hover:border-brand"
            >
              بازگشت به فروشگاه
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="store-container py-8">
      {/* 3-Step Stepper */}
      <div className="mb-8 flex items-center justify-center gap-3 text-xs font-bold sm:gap-6 sm:text-sm">
        <Link href="/cart" className="flex items-center gap-2 text-emerald-600">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-600 text-white">✓</span>
          <span>سبد خرید</span>
        </Link>
        <span className="h-px w-8 bg-brand sm:w-16" />
        <div className="flex items-center gap-2 text-brand">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand text-white">۲</span>
          <span>تسویه حساب</span>
        </div>
        <span className="h-px w-8 bg-line sm:w-16" />
        <div className="flex items-center gap-2 text-ink-muted">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-surface text-ink-muted">۳</span>
          <span>تکمیل سفارش</span>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="mx-auto max-w-md rounded-2xl border border-line-light bg-white p-10 text-center">
          <Package className="mx-auto mb-3 h-10 w-10 text-ink-muted" />
          <p className="text-sm font-bold text-ink-heading">سبد خرید شما خالی است</p>
          <Link
            href="/shop"
            className="mt-4 inline-block rounded-full bg-brand px-6 py-2.5 text-xs font-bold text-white"
          >
            مشاهده محصولات
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-8">
            {/* 1. Address Selection */}
            <div className="rounded-2xl border border-line-light bg-white p-5">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-base font-extrabold text-ink-heading">
                  <MapPin className="h-5 w-5 text-brand" />
                  <span>۱. انتخاب آدرس تحویل سفارش</span>
                </h2>
                <Link href="/my-account" className="text-xs font-bold text-brand hover:underline">
                  مدیریت آدرس‌ها
                </Link>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {addresses.map((addr) => {
                  const active = (selectedAddressId || addresses[0]?.id) === addr.id;
                  return (
                    <button
                      key={addr.id}
                      type="button"
                      onClick={() => setSelectedAddressId(addr.id)}
                      className={`cursor-pointer rounded-xl border p-4 text-right transition ${
                        active
                          ? 'border-2 border-brand bg-pink-50/30'
                          : 'border-line-light bg-surface hover:border-brand/40'
                      }`}
                    >
                      <p className="text-sm font-extrabold text-ink-heading">{addr.title}</p>
                      <p className="mt-1 text-xs leading-6 text-ink-body">
                        {addr.province}، {addr.city} — {addr.fullAddress}
                      </p>
                      <p className="mt-1.5 text-[11px] text-ink-muted">
                        {addr.recipientName} | {addr.postalCode}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Shipping Method */}
            <div className="rounded-2xl border border-line-light bg-white p-5">
              <h2 className="mb-4 flex items-center gap-2 text-base font-extrabold text-ink-heading">
                <Truck className="h-5 w-5 text-brand" />
                <span>۲. شیوه ارسال</span>
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setShippingMethod('post_pishtaz')}
                  className={`cursor-pointer rounded-xl border p-4 text-right transition ${
                    shippingMethod === 'post_pishtaz'
                      ? 'border-2 border-brand bg-pink-50/30'
                      : 'border-line-light bg-surface'
                  }`}
                >
                  <p className="text-sm font-bold text-ink-heading">پست پیشتاز سراسری</p>
                  <p className="mt-1 text-xs text-emerald-700">
                    {freeShipping ? 'ارسال رایگان (خرید بالای ۲ میلیون)' : '۶۵,۰۰۰ تومان'}
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setShippingMethod('tipax')}
                  className={`cursor-pointer rounded-xl border p-4 text-right transition ${
                    shippingMethod === 'tipax'
                      ? 'border-2 border-brand bg-pink-50/30'
                      : 'border-line-light bg-surface'
                  }`}
                >
                  <p className="text-sm font-bold text-ink-heading">ارسال با تیپاکس</p>
                  <p className="mt-1 text-xs text-ink-muted">پرداخت هزینه ارسال در محل (پس‌کرایه)</p>
                </button>
              </div>
            </div>

            {/* 3. Payment Gateway */}
            <div className="rounded-2xl border border-line-light bg-white p-5">
              <h2 className="mb-4 flex items-center gap-2 text-base font-extrabold text-ink-heading">
                <CreditCard className="h-5 w-5 text-brand" />
                <span>۳. انتخاب درگاه پرداخت اینترنتی</span>
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {[
                  { id: 'zarinpal', label: 'درگاه زرین‌پال', sub: 'کلیه کارت‌های عضو شتاب' },
                  { id: 'zibal', label: 'درگاه زیبال', sub: 'پرداخت امن و سریع' },
                  { id: 'sandbox', label: 'شبیه‌ساز تست لوکال', sub: 'تست فوری بدون کسر وجه' },
                ].map((gw) => (
                  <button
                    key={gw.id}
                    type="button"
                    onClick={() => setGateway(gw.id as typeof gateway)}
                    className={`cursor-pointer rounded-xl border p-3.5 text-right transition ${
                      gateway === gw.id
                        ? 'border-2 border-brand bg-pink-50/30'
                        : 'border-line-light bg-surface'
                    }`}
                  >
                    <p className="text-xs font-extrabold text-ink-heading">{gw.label}</p>
                    <p className="mt-0.5 text-[11px] text-ink-muted">{gw.sub}</p>
                  </button>
                ))}
              </div>

              <div className="mt-4">
                <label className="mb-1.5 block text-xs font-bold text-ink-heading">
                  توضیحات سفارش (اختیاری)
                </label>
                <textarea
                  rows={2}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="اگر نکته‌ای درباره زمان تحویل یا بسته‌بندی دارید بنویسید..."
                  className="w-full rounded-xl border border-line bg-surface p-3 text-xs focus:border-brand focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Summary Sidebar */}
          <div className="lg:col-span-4">
            <div className="sticky top-28 rounded-2xl border border-line-light bg-white p-5 shadow-sm">
              <h2 className="mb-4 border-b border-line-light pb-3 text-base font-extrabold text-ink-heading">
                خلاصه نهایی سفارش
              </h2>

              <div className="mb-4 max-h-56 space-y-2.5 overflow-y-auto border-b border-line-light pb-4">
                {items.map((item) => (
                  <div key={item.key} className="flex items-center justify-between gap-2 text-xs">
                    <span className="truncate font-semibold text-ink-title">
                      {item.title} × {item.quantity.toLocaleString('fa-IR')}
                    </span>
                    <span className="shrink-0 font-bold text-ink-heading">
                      {formatToman(item.unitPrice * item.quantity)} تومان
                    </span>
                  </div>
                ))}
              </div>

              <div className="space-y-2.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-ink-body">جمع کالاها</span>
                  <span className="font-bold">{formatToman(subtotal)} تومان</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-body">هزینه ارسال</span>
                  <span className="font-bold text-emerald-700">
                    {shippingCost === 0 ? 'رایگان / پس‌کرایه' : `${formatToman(shippingCost)} تومان`}
                  </span>
                </div>
                <div className="flex items-center justify-between border-t border-line-light pt-3 text-sm">
                  <span className="font-extrabold text-ink-heading">مبلغ قابل پرداخت</span>
                  <span className="text-lg font-black text-brand">
                    {formatToman(totalAmount)} تومان
                  </span>
                </div>
              </div>

              <button
                type="button"
                disabled={submitting}
                onClick={handlePlaceOrder}
                className="mt-5 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-brand py-3.5 text-sm font-bold text-white shadow-md transition hover:bg-brand-hover disabled:opacity-60"
              >
                <ShieldCheck className="h-5 w-5" />
                <span>{submitting ? 'در حال ثبت و اتصال...' : 'پرداخت و ثبت نهایی سفارش'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

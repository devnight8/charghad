'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Copy, ExternalLink, Package, Search, Truck } from 'lucide-react';
import { toast } from 'sonner';
import { useCart } from '@/context/CartContext';
import { clientApiUrl } from '@/lib/client-api-url';
import { formatToman } from '@/lib/catalog';

interface TrackedOrder {
  orderNumber: string;
  status: string;
  trackingCode: string | null;
  shippingMethod: string | null;
  totalAmount: number;
  itemCount: number;
  createdAt: string;
  updatedAt: string;
}

const STEPS = [
  { key: 'PENDING_PAYMENT', label: 'ثبت سفارش' },
  { key: 'PAID', label: 'تأیید پرداخت' },
  { key: 'PROCESSING', label: 'در حال آماده‌سازی' },
  { key: 'SHIPPED', label: 'تحویل به پست' },
  { key: 'DELIVERED', label: 'تحویل به مشتری' },
];

const toEnglishDigits = (v: string) =>
  v.replace(/[۰-۹٠-٩]/g, (d) => String(d.charCodeAt(0) % 16));

export default function TrackOrderPage() {
  const { clearCart } = useCart();
  const clearedRef = useRef(false);
  const [paymentSuccessOrder, setPaymentSuccessOrder] = useState<string | null>(null);
  const [orderNumber, setOrderNumber] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [order, setOrder] = useState<TrackedOrder | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const orderParam = params.get('order')?.trim() || '';
    const paymentParam = params.get('payment')?.trim().toLowerCase() || '';
    if (orderParam) {
      setOrderNumber(orderParam);
    }
    if (paymentParam === 'success' && !clearedRef.current && orderParam) {
      // Only clear cart when checkout marker matches this order OR authenticated API confirms PAID
      try {
        const marker = sessionStorage.getItem('payment:' + orderParam);
        if (marker) {
          clearedRef.current = true;
          sessionStorage.removeItem('payment:' + orderParam);
          clearCart();
          setPaymentSuccessOrder(orderParam);
          toast.success('پرداخت با موفقیت انجام شد و سبد خرید شما خالی شد.');
        }
      } catch {
        // ignore storage errors
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanOrder = toEnglishDigits(orderNumber).trim().toUpperCase();
    const cleanPhone = toEnglishDigits(phone).replace(/\D/g, '');
    if (!cleanOrder) {
      toast.error('لطفاً شماره سفارش را وارد کنید.');
      return;
    }
    if (!/^09\d{9}$/.test(cleanPhone)) {
      toast.error('شماره موبایل معتبر وارد کنید (مثلاً 09123456789).');
      return;
    }

    setLoading(true);
    setOrder(null);
    try {
      const res = await fetch(`${clientApiUrl}/orders/track`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderNumber: cleanOrder, phone: cleanPhone }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.message || 'سفارشی با این مشخصات یافت نشد.');
        return;
      }
      setOrder(data);
    } catch {
      toast.error('خطا در برقراری ارتباط با سرور.');
    } finally {
      setLoading(false);
    }
  };

  const activeStepIndex = order ? STEPS.findIndex((s) => s.key === order.status) : -1;

  return (
    <div className="store-container py-10">
      <div className="mx-auto max-w-2xl">
        <div className="mb-6 text-center">
          <span className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand/10 text-brand">
            <Truck className="h-6 w-6" />
          </span>
          <h1 className="text-2xl font-black text-[#1C1917]">پیگیری سریع سفارش</h1>
          <p className="mt-1.5 text-xs text-stone-500">
            بدون نیاز به ورود، با شماره سفارش و شماره موبایل ثبت‌شده وضعیت بسته خود را ببینید
          </p>
        </div>

        {paymentSuccessOrder && (
          <div className="mb-5 flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-900">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
            <div className="text-xs leading-6">
              <p className="font-black">پرداخت شما با موفقیت انجام شد!</p>
              <p className="mt-0.5 text-emerald-800">
                سفارش شماره <b dir="ltr" className="font-mono">{paymentSuccessOrder}</b> ثبت شد و سبد خرید شما خالی گردید.
              </p>
            </div>
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          noValidate
          className="space-y-4 rounded-3xl border border-stone-200 bg-white p-6 shadow-xs"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-stone-700">شماره سفارش</label>
              <input
                type="text"
                dir="ltr"
                value={orderNumber}
                onChange={(e) => setOrderNumber(e.target.value)}
                placeholder="CHG-..."
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-sm font-semibold focus:border-brand focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-bold text-stone-700">شماره موبایل سفارش‌دهنده</label>
              <input
                type="tel"
                dir="ltr"
                inputMode="numeric"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="09123456789"
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-sm font-semibold focus:border-brand focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-brand py-3 text-sm font-bold text-white transition hover:bg-brand-hover disabled:opacity-60"
          >
            <Search className="h-4 w-4" />
            <span>{loading ? 'در حال جستجو...' : 'استعلام وضعیت سفارش'}</span>
          </button>
        </form>

        {order && (
          <div className="mt-6 space-y-5 rounded-3xl border border-stone-200 bg-white p-6 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-4">
              <div>
                <p className="text-xs text-stone-500">شماره سفارش</p>
                <p dir="ltr" className="text-base font-black text-[#1C1917]">{order.orderNumber}</p>
              </div>
              <div className="text-left">
                <p className="text-xs text-stone-500">تعداد اقلام / مبلغ</p>
                <p className="text-sm font-extrabold text-brand">
                  {order.itemCount.toLocaleString('fa-IR')} کالا · {formatToman(order.totalAmount)} تومان
                </p>
              </div>
            </div>

            {['CANCELLED', 'REFUNDED'].includes(order.status) ? (
              <div className="rounded-2xl bg-red-50 p-4 text-center text-xs font-bold text-red-700">
                وضعیت این سفارش: {order.status === 'CANCELLED' ? 'لغو شده' : 'مرجوع و بازگشت وجه'}
              </div>
            ) : (
              <div className="grid grid-cols-5 gap-1 sm:gap-2">
                {STEPS.map((step, idx) => {
                  const done = activeStepIndex >= idx;
                  return (
                    <div key={step.key} className="flex flex-col items-center text-center">
                      <div
                        className={`flex h-7 w-7 items-center justify-center rounded-full border-2 text-[11px] font-black sm:h-8 sm:w-8 sm:text-xs ${
                          done
                            ? 'border-emerald-600 bg-emerald-600 text-white'
                            : 'border-stone-200 bg-stone-50 text-stone-400'
                        }`}
                      >
                        {done ? <CheckCircle2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" /> : (idx + 1).toLocaleString('fa-IR')}
                      </div>
                      <span className={`mt-1.5 text-[9px] leading-tight font-bold sm:text-[10px] ${done ? 'text-[#1C1917]' : 'text-stone-400'}`}>
                        {step.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            {order.trackingCode && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
                <div className="flex items-center gap-2.5">
                  <Package className="h-5 w-5 text-emerald-700" />
                  <div>
                    <p className="text-[11px] font-semibold text-emerald-800">کد رهگیری مرسوله پستی</p>
                    <p dir="ltr" className="font-mono text-sm font-black text-emerald-950">{order.trackingCode}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      navigator.clipboard
                        .writeText(order.trackingCode!)
                        .then(() => toast.success('کد رهگیری کپی شد'))
                    }
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-emerald-800 shadow-2xs hover:bg-emerald-100"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    <span>کپی</span>
                  </button>
                  <a
                    href="https://tracking.post.ir/"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-800"
                  >
                    <span>سامانه پست</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            )}

            <div className="pt-2 text-center text-xs text-stone-500">
              نیاز به راهنمایی دارید؟{' '}
              <Link href="/contact-us" className="font-bold text-brand hover:underline">
                تماس با پشتیبانی چارقد
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

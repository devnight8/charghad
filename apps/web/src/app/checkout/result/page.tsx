'use client';

import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import React, { Suspense, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { CheckCircle2, ChevronLeft, Clock, ShoppingBag, XCircle } from 'lucide-react';
import { formatToman } from '@/lib/catalog';
import { clientApiUrl } from '@/lib/client-api-url';

type OrderPaymentRow = {
  gateway?: string;
  status?: string;
  refId?: string | null;
  traceNumber?: string | null;
  rrn?: string | null;
};

type ServerOrder = {
  id: string;
  orderNumber: string;
  cartSettled?: boolean;
  status: string;
  subtotal: number;
  discountAmount: number;
  walletUsed?: number;
  shippingCost: number;
  totalAmount: number;
  paidFullyByWallet?: boolean;
  paymentRefId?: string | null;
  paymentTraceNumber?: string | null;
  paymentRrn?: string | null;
  paymentGateway?: string | null;
  payments?: OrderPaymentRow[];
};

const PAID_STATUSES = ['PAID', 'PROCESSING', 'SHIPPED', 'DELIVERED'];

const REASON_LABELS: Record<string, string> = {
  cancelled: 'عملیات پرداخت توسط شما لغو شد یا از درگاه بازگشتید. سفارش شما همچنان در انتظار پرداخت است و می‌توانید دوباره اقدام کنید.',
  verify_failed: 'تأیید تراکنش از سوی بانک انجام نشد. در صورت کسر وجه، مبلغ ظرف ۷۲ ساعت به حساب شما بازمی‌گردد.',
  duplicate: 'این رسید بانکی قبلاً برای سفارش دیگری ثبت شده است.',
  amount_mismatch: 'مبلغ تراکنش با مبلغ سفارش مطابقت نداشت و درخواست برگشت وجه به بانک ارسال شد.',
  not_found: 'اطلاعات تراکنش برای بررسی یافت نشد.',
};

function PaymentResultInner() {
  const params = useSearchParams();
  // Support both ?order= (new canonical Sepehr redirect) and ?orderNumber= (legacy links).
  const orderNumber = (params.get('order') || params.get('orderNumber') || '').trim();
  const reasonCode = (params.get('reason') || '').trim();
  const isPendingHint = params.get('pending') === '1';
  const { token, isLoading: authLoading } = useAuth();
  const { removeOrderedItems, refreshCart, setAppliedCoupon } = useCart();
  const clearedRef = useRef(false);

  const [state, setState] = useState<'loading' | 'paid' | 'pending' | 'failed' | 'unknown' | 'login_required'>('loading');
  const [order, setOrder] = useState<ServerOrder | null>(null);

  useEffect(() => {
    if (!orderNumber) {
      setState(reasonCode ? 'failed' : 'unknown');
      return;
    }
    if (authLoading) return;
    if (!token) {
      setState('login_required');
      return;
    }

    const controller = new AbortController();
    setState('loading');

    fetch(`${clientApiUrl}/orders/${encodeURIComponent(orderNumber)}`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: controller.signal,
      cache: 'no-store',
    })
      .then(async (res) => {
        if (!res.ok) {
          if (res.status === 401 || res.status === 403) {
            setState('login_required');
            return;
          }
          setState('unknown');
          return;
        }
        const data: ServerOrder = await res.json();
        if (controller.signal.aborted) return;
        setOrder(data);

        if (PAID_STATUSES.includes(data.status)) {
          setState('paid');
          // Deduct ONLY the purchased snapshot items once server confirms PAID.
          if (!clearedRef.current) {
            clearedRef.current = true;
            if (data.cartSettled) {
              setAppliedCoupon(null);
              void refreshCart();
            }
            try {
              const key = 'payment:' + data.orderNumber;
              const rawSnap = sessionStorage.getItem(key);
              if (rawSnap) {
                const parsed = JSON.parse(rawSnap);
                if (!data.cartSettled && Array.isArray(parsed)) {
                  removeOrderedItems(parsed);
                }
                sessionStorage.removeItem(key);
              }
            } catch {
              // ignore storage errors
            }
          }
          return;
        }

        const hasPendingVerify = Array.isArray(data.payments)
          && data.payments.some((p) => p.status === 'PENDING_VERIFY');
        if (isPendingHint || hasPendingVerify) {
          setState('pending');
          return;
        }

        if (data.status === 'PENDING_PAYMENT' || data.status === 'CANCELLED' || reasonCode) {
          setState('failed');
          return;
        }

        setState('unknown');
      })
      .catch(() => {
        if (!controller.signal.aborted) setState('unknown');
      });

    return () => controller.abort();
  }, [orderNumber, token, authLoading, isPendingHint, reasonCode, removeOrderedItems, refreshCart, setAppliedCoupon]);

  const isSandbox =
    order?.paymentGateway === 'sandbox' ||
    Boolean(order?.payments?.some((p) => p.gateway === 'sandbox' && p.status === 'VERIFIED'));
  const walletUsed = Number(order?.walletUsed || 0);
  const paidAmount = Number(order?.totalAmount || 0) + walletUsed;
  const trackingRef = order?.paymentTraceNumber || order?.paymentRefId || null;

  return (
    <div className="flex min-h-[70vh] items-center justify-center bg-[#FAFAF9] px-4 py-16">
      <div className="w-full max-w-lg rounded-3xl border border-stone-200/80 bg-white p-8 text-center shadow-xl">
        {isSandbox && (
          <p className="mb-4 rounded-xl bg-amber-50 p-3 text-sm font-bold text-amber-900">
            پرداخت آزمایشی · وجهی کسر نشد
          </p>
        )}

        {state === 'loading' && (
          <>
            <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-4 border-pink-100 border-t-[var(--brand-primary)]" />
            <h1 className="text-xl font-black text-stone-900">در حال بررسی پرداخت...</h1>
            <p className="mt-2 text-xs leading-6 text-stone-500">
              لطفاً چند لحظه صبر کنید تا وضعیت واقعی سفارش از سرور استعلام شود.
            </p>
          </>
        )}

        {state === 'paid' && order && (
          <>
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-9 w-9" />
            </div>
            <h1 className="text-2xl font-black text-stone-900">پرداخت شما با موفقیت انجام شد!</h1>
            <p className="mt-2 text-xs leading-6 text-stone-500">
              {isSandbox
                ? 'نتیجهٔ موفق در سفارش آزمایشی ثبت شد.'
                : 'سفارش شما تأیید شده و وارد مرحله آماده‌سازی گردید.'}
            </p>

            <div className="mt-6 space-y-2.5 rounded-2xl bg-stone-50 p-5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-stone-500">شماره سفارش:</span>
                <span className="font-mono font-black text-stone-900">{order.orderNumber}</span>
              </div>
              {order.paidFullyByWallet ? (
                <div className="flex items-center justify-between">
                  <span className="text-stone-500">روش پرداخت:</span>
                  <span className="font-black text-emerald-700">کیف پول چارقد</span>
                </div>
              ) : (
                trackingRef && (
                  <div className="flex items-center justify-between">
                    <span className="text-stone-500">
                      {isSandbox ? 'کد پیگیری تست:' : 'کد رهگیری بانکی:'}
                    </span>
                    <span className="font-mono font-black text-emerald-700">{trackingRef}</span>
                  </div>
                )
              )}
              {walletUsed > 0 && !order.paidFullyByWallet && (
                <div className="flex items-center justify-between">
                  <span className="text-stone-500">پرداخت از کیف پول:</span>
                  <span className="font-bold text-stone-800">{formatToman(walletUsed)} تومان</span>
                </div>
              )}
              {paidAmount > 0 && (
                <div className="flex items-center justify-between border-t border-stone-200/70 pt-2.5">
                  <span className="text-stone-500">مبلغ پرداخت‌شده:</span>
                  <span className="font-black text-[var(--brand-primary)]">{formatToman(paidAmount)} تومان</span>
                </div>
              )}
            </div>

            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                href="/my-account?tab=orders"
                className="inline-flex items-center gap-1.5 rounded-2xl bg-[#1C1917] px-6 py-3 text-xs font-bold text-white transition hover:bg-[var(--brand-primary)]"
              >
                مشاهده سفارش در حساب کاربری
                <ChevronLeft className="h-4 w-4" />
              </Link>
              <Link
                href="/shop"
                className="inline-flex items-center gap-1.5 rounded-2xl border border-stone-200 px-6 py-3 text-xs font-bold text-stone-700 hover:bg-stone-50"
              >
                <ShoppingBag className="h-4 w-4" />
                ادامه خرید
              </Link>
            </div>
          </>
        )}

        {(state === 'pending' || state === 'unknown') && (
          <>
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
              <Clock className="h-9 w-9" />
            </div>
            <h1 className="text-2xl font-black text-stone-900">
              {state === 'pending' ? 'پرداخت در حال بررسی بانکی است' : 'وضعیت پرداخت هنوز نامشخص است'}
            </h1>
            <p className="mt-2 text-xs leading-6 text-stone-500">
              {state === 'pending'
                ? 'ارتباط با شاپرک موقتاً با تأخیر مواجه شد. سفارش شما لغو نشده است و تراکنش توسط سیستم یا پشتیبانی استعلام خواهد شد. لطفاً فعلاً پرداخت مجدد انجام ندهید.'
                : 'نتیجه قطعی پرداخت از سرور دریافت نشد. لطفاً وضعیت سفارش را در حساب کاربری بررسی کنید.'}
            </p>
            {order?.orderNumber && (
              <div className="mt-5 rounded-2xl bg-stone-50 p-4 text-xs">
                شماره سفارش: <b className="font-mono">{order.orderNumber}</b>
              </div>
            )}
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                href="/my-account?tab=orders"
                className="rounded-2xl bg-[#1C1917] px-6 py-3 text-xs font-bold text-white hover:bg-[var(--brand-primary)]"
              >
                بررسی در حساب کاربری
              </Link>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="cursor-pointer rounded-2xl border border-stone-200 px-6 py-3 text-xs font-bold text-stone-700 hover:bg-stone-50"
              >
                استعلام مجدد
              </button>
            </div>
          </>
        )}

        {state === 'login_required' && (
          <>
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-stone-100 text-stone-600">
              <Clock className="h-9 w-9" />
            </div>
            <h1 className="text-xl font-black text-stone-900">برای مشاهده نتیجه وارد شوید</h1>
            <p className="mt-2 text-xs leading-6 text-stone-500">
              برای حفظ امنیت سفارش، نتیجه واقعی پرداخت پس از ورود مالک سفارش نمایش داده می‌شود.
            </p>
            <Link
              href="/my-account?tab=orders"
              className="mt-6 inline-block rounded-2xl bg-[var(--brand-primary)] px-6 py-3 text-xs font-bold text-white"
            >
              ورود و مشاهده سفارش
            </Link>
          </>
        )}

        {state === 'failed' && (
          <>
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
              <XCircle className="h-9 w-9" />
            </div>
            <h1 className="text-2xl font-black text-stone-900">پرداخت ناموفق بود</h1>
            <p className="mt-2 text-xs leading-6 text-stone-500">
              {REASON_LABELS[reasonCode] || 'عملیات پرداخت لغو شد یا با خطا مواجه گردید. در صورت کسر وجه، مبلغ ظرف ۷۲ ساعت به حساب شما بازمی‌گردد.'}
            </p>
            {orderNumber && (
              <div className="mt-4 rounded-2xl bg-stone-50 p-3 text-xs">
                شماره سفارش: <b className="font-mono">{orderNumber}</b>
              </div>
            )}
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              {order?.status === 'PENDING_PAYMENT' && (
                <Link
                  href={`/retry?order=${encodeURIComponent(order.orderNumber)}`}
                  className="rounded-2xl bg-[var(--brand-primary)] px-6 py-3 text-xs font-bold text-white hover:bg-[var(--brand-primary-hover)]"
                >
                  تلاش مجدد برای پرداخت
                </Link>
              )}
              <Link
                href="/my-account?tab=orders"
                className="rounded-2xl border border-stone-200 px-6 py-3 text-xs font-bold text-stone-700 hover:bg-stone-50"
              >
                مشاهده سفارش‌ها
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default function PaymentResultPage() {
  return (
    <Suspense fallback={<div className="py-20 text-center text-xs text-stone-400">در حال بررسی پرداخت...</div>}>
      <PaymentResultInner />
    </Suspense>
  );
}

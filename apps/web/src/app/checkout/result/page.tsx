'use client';

import React, { Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { CheckCircle2, ChevronLeft, ShoppingBag, XCircle } from 'lucide-react';
import { formatToman } from '@/lib/catalog';

function PaymentResultInner() {
  const params = useSearchParams();
  const isSuccess = params.get('status') === 'success';
  const orderNumber = params.get('orderNumber');
  const refId = params.get('refId');
  const amount = Number(params.get('amount') || 0);
  const reason = params.get('reason');

  return (
    <div className="flex min-h-[70vh] items-center justify-center bg-[#FAFAF9] px-4 py-16">
      <div className="w-full max-w-lg rounded-3xl border border-stone-200/80 bg-white p-8 text-center shadow-xl">
        {isSuccess ? (
          <>
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-9 w-9" />
            </div>
            <h1 className="text-2xl font-black text-stone-900">پرداخت شما با موفقیت انجام شد!</h1>
            <p className="mt-2 text-xs leading-6 text-stone-500">
              سفارش شما در حجاب‌سرای چارقد ثبت و وارد مرحله آماده‌سازی شد. پیامک تایید برای شما ارسال گردید.
            </p>

            <div className="mt-6 space-y-2.5 rounded-2xl bg-stone-50 p-5 text-xs">
              {orderNumber && (
                <div className="flex items-center justify-between">
                  <span className="text-stone-500">شماره سفارش:</span>
                  <span className="font-mono font-black text-stone-900">{orderNumber}</span>
                </div>
              )}
              {refId && (
                <div className="flex items-center justify-between">
                  <span className="text-stone-500">کد رهگیری بانکی:</span>
                  <span className="font-mono font-black text-emerald-700">{refId}</span>
                </div>
              )}
              {amount > 0 && (
                <div className="flex items-center justify-between border-t border-stone-200/70 pt-2.5">
                  <span className="text-stone-500">مبلغ پرداخت‌شده:</span>
                  <span className="font-black text-[#e4097f]">{formatToman(amount)} تومان</span>
                </div>
              )}
            </div>

            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                href="/my-account"
                className="inline-flex items-center gap-1.5 rounded-2xl bg-[#1C1917] px-6 py-3 text-xs font-bold text-white transition hover:bg-[#e4097f]"
              >
                پیگیری سفارش در حساب کاربری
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
        ) : (
          <>
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
              <XCircle className="h-9 w-9" />
            </div>
            <h1 className="text-2xl font-black text-stone-900">پرداخت ناموفق بود</h1>
            <p className="mt-2 text-xs leading-6 text-stone-500">
              {reason || 'عملیات پرداخت لغو شد یا با خطا مواجه گردید. در صورت کسر وجه، مبلغ ظرف ۷۲ ساعت به حساب شما بازمی‌گردد.'}
            </p>
            <div className="mt-6 flex justify-center gap-3">
              <Link
                href="/checkout"
                className="rounded-2xl bg-[#e4097f] px-6 py-3 text-xs font-bold text-white hover:bg-[#c5076d]"
              >
                تلاش مجدد برای پرداخت
              </Link>
              <Link
                href="/my-account"
                className="rounded-2xl border border-stone-200 px-6 py-3 text-xs font-bold text-stone-700 hover:bg-stone-50"
              >
                حساب کاربری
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
    <Suspense fallback={<div className="py-20 text-center text-xs text-stone-400">در حال بررسی نتیجه پرداخت...</div>}>
      <PaymentResultInner />
    </Suspense>
  );
}

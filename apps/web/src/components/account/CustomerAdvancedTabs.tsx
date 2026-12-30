'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { recommendChadorSize } from '@charghad/shared';
import { CustomSelect } from '@/components/admin/CustomSelect';
import {
  ArrowRightLeft,
  Bell,
  Crown,
  Gift,
  MessageSquare,
  Ruler,
  Send,
  Sparkles,
  Star,
  Trash2,
  Wallet,
} from 'lucide-react';
import { toast } from 'sonner';
import { formatToman as formatPrice } from '@/lib/catalog';
import { AuthUser } from '@/context/AuthContext';

export interface WalletTx {
  id: string;
  amount: number;
  type: string;
  description: string;
  createdAt: string;
}

export interface CustomerReturn {
  id: string;
  type: 'EXCHANGE_SIZE' | 'RETURN_REFUND';
  reason: string;
  requestedSize?: string | null;
  status: string;
  adminNote?: string | null;
  createdAt: string;
  orderNumber?: string | null;
  order?: { id: string; orderNumber: string; totalAmount: number } | null;
}

export interface CustomerStockAlert {
  id: string;
  variantLabel?: string | null;
  phone: string;
  createdAt: string;
  productTitle?: string | null;
  productSlug?: string | null;
  product?: {
    id: string;
    title: string;
    slug: string;
    basePrice: number;
    images?: Array<{ url: string }>;
  } | null;
}

export interface CustomerTicket {
  id: string;
  subject: string;
  category: string;
  status: string;
  updatedAt: string;
  order?: { orderNumber: string } | null;
  messages: Array<{ id: string; senderRole: string; senderName: string; body: string; createdAt: string }>;
}

export interface CustomerReview {
  id: string;
  rating: number;
  title?: string | null;
  body: string;
  status: string;
  storeReply?: string | null;
  createdAt: string;
  product: { title: string; slug: string };
}

export function SmartSizeProfileTab({
  user,
  onSave,
}: {
  user: AuthUser;
  onSave: (data: { heightCm: number; fitPreference: string; preferredStyle: string }) => Promise<string | null>;
}) {
  const [heightCm, setHeightCm] = useState(user.heightCm || 163);
  const [fitPreference, setFitPreference] = useState(user.fitPreference || 'STANDARD');
  const [preferredStyle, setPreferredStyle] = useState(user.preferredStyle || 'BOTH');
  const [saving, setSaving] = useState(false);

  const previewSize = recommendChadorSize(heightCm, fitPreference);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    await onSave({ heightCm, fitPreference, preferredStyle });
    setSaving(false);
  };

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-l from-[#1C1917] via-[#28221f] to-[#1C1917] p-4 text-white shadow-xl sm:p-6">
        <div className="pointer-events-none absolute -left-16 -top-16 h-48 w-48 rounded-full bg-[var(--brand-primary)]/25 blur-3xl" />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-3 py-1 text-[11px] font-bold text-amber-300">
              <Sparkles className="h-3.5 w-3.5" />
              دستیار هوشمند سایز اختصاصی چارقد
            </div>
            <h2 className="mt-2 text-xl font-black">
              قد پیشنهادی اختصاصی شما: <span className="text-[#ff5ca8]">قد {previewSize}</span>
            </h2>
            <p className="mt-1 max-w-lg text-xs leading-6 text-stone-300">
              با ذخیره این پروفایل، هنگام مشاهده هر چادر و عبا در فروشگاه، سایز دقیق مناسب قد شما به‌صورت خودکار هایلایت می‌شود.
            </p>
          </div>
          <div className="rounded-2xl border border-white/15 bg-white/10 px-7 py-4 text-center backdrop-blur-md">
            <div className="text-[11px] text-stone-300">قد استاندارد پیشنهادی</div>
            <div className="mt-0.5 text-4xl font-black text-white">{previewSize}</div>
            <div className="text-[10px] text-amber-300">بر اساس قد {heightCm} سانتی‌متر</div>
          </div>
        </div>
      </div>

      <form
        noValidate
        onSubmit={handleSubmit}
        className="space-y-6 rounded-3xl border border-stone-200/80 bg-white p-4 shadow-2xs sm:p-6"
      >
        {/* Interactive Height Slider */}
        <div>
          <div className="mb-2 flex items-center justify-between">
            <label className="text-xs font-extrabold text-stone-800">قد شما (سانتی‌متر)</label>
            <span className="rounded-xl bg-pink-50 px-3 py-1 text-sm font-black text-[var(--brand-primary)]">
              {heightCm} سانتی‌متر
            </span>
          </div>
          <input
            type="range"
            min={140}
            max={185}
            value={heightCm}
            onChange={(e) => setHeightCm(Number(e.target.value))}
            className="h-7 w-full cursor-pointer appearance-none rounded-lg bg-transparent accent-[var(--brand-primary)] [&::-webkit-slider-runnable-track]:h-2 [&::-webkit-slider-runnable-track]:rounded-full [&::-webkit-slider-runnable-track]:bg-stone-200 [&::-webkit-slider-thumb]:-mt-2 [&::-webkit-slider-thumb]:h-6 [&::-webkit-slider-thumb]:w-6 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-[var(--brand-primary)] [&::-webkit-slider-thumb]:shadow-md [&::-moz-range-track]:h-2 [&::-moz-range-track]:rounded-full [&::-moz-range-track]:bg-stone-200 [&::-moz-range-thumb]:h-6 [&::-moz-range-thumb]:w-6 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-[var(--brand-primary)]"
          />
          <div className="mt-1.5 flex justify-between text-[10px] font-bold text-stone-400">
            <span>۱۴۰ سانت</span>
            <span>۱۵۵ سانت</span>
            <span>۱۶۵ سانت</span>
            <span>۱۷۵ سانت</span>
            <span>۱۸۵ سانت</span>
          </div>
        </div>

        {/* Fit Preference Cards */}
        <div>
          <label className="mb-2 block text-xs font-extrabold text-stone-800">ترجیح تن‌خور و نوع کفش</label>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {[
              { id: 'STANDARD', title: 'استاندارد روزمره', desc: 'مناسب کفش تخت و استایل معمول' },
              { id: 'LOOSE', title: 'آزادتر و کمی بلندتر', desc: 'ایستایی ریزش‌دار (+۳ سانت)' },
              { id: 'TALL_HEELS', title: 'همراه کفش پاشنه‌دار', desc: 'مناسب مجالس و کفش پاشنه‌بلند (+۵ سانت)' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFitPreference(opt.id)}
                className={`rounded-2xl border p-3.5 text-right transition ${
                  fitPreference === opt.id
                    ? 'border-[var(--brand-primary)] bg-pink-50/60 ring-2 ring-[var(--brand-primary)]/20'
                    : 'border-stone-200 hover:border-stone-300'
                }`}
              >
                <div className="text-xs font-extrabold text-stone-900">{opt.title}</div>
                <div className="mt-1 text-[11px] text-stone-500">{opt.desc}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Style Preference */}
        <div>
          <label className="mb-2 block text-xs font-extrabold text-stone-800">استایل مورد علاقه شما</label>
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'BOTH', label: 'چادر و مانتو عبایی' },
              { id: 'CHADOR', label: 'چادر مشکی' },
              { id: 'ABAYA', label: 'عبا و مانتو عبایی' },
            ].map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setPreferredStyle(st.id)}
                className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                  preferredStyle === st.id
                    ? 'bg-[#1C1917] text-white'
                    : 'border border-stone-200 bg-stone-50 text-stone-600 hover:bg-stone-100'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-l from-[var(--brand-primary)] to-[var(--brand-primary-hover)] px-7 py-3 text-xs font-bold text-white shadow-lg shadow-pink-500/20 transition hover:brightness-110 disabled:opacity-50"
        >
          <Ruler className="h-4 w-4" />
          {saving ? 'در حال ذخیره...' : 'ذخیره پروفایل سایز اختصاصی'}
        </button>
      </form>
    </div>
  );
}

export function WalletAndLoyaltyTab({
  balance,
  points,
  transactions,
  apiBase,
  token,
  onRefresh,
}: {
  balance: number;
  points: number;
  transactions: WalletTx[];
  apiBase: string;
  token: string | null;
  onRefresh: () => void;
}) {
  const handleRedeem = async () => {
    if (!token) return;
    if (points < 100) {
      toast.error('برای تبدیل امتیاز حداقل ۱۰۰ امتیاز نیاز است.');
      return;
    }
    const res = await fetch(`${apiBase}/account/loyalty/redeem`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ points: 100 }),
    });
    if (res.ok) {
      toast.success('۱۰۰ امتیاز به ۱۰۰,۰۰۰ تومان اعتبار کیف پول تبدیل شد.');
      onRefresh();
    } else {
      toast.error('خطا در تبدیل امتیاز.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        {/* Luxury Credit-Card Style Wallet */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-bl from-[#1C1917] via-[#2b2523] to-[#11100f] p-4 text-white shadow-xl sm:p-6">
          <div className="pointer-events-none absolute -left-10 -top-10 h-36 w-36 rounded-full bg-emerald-400/20 blur-2xl" />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs font-bold text-emerald-300">
              <Wallet className="h-4 w-4 shrink-0" /> کیف پول چارقد
            </span>
            <span className="rounded-lg bg-white/10 px-2.5 py-0.5 text-[10px] font-bold text-stone-300">
              CHARGHAD PAY
            </span>
          </div>
          <div className="mt-6 text-2xl font-black tracking-tight tabular-nums md:text-3xl">
            {formatPrice(balance)} <span className="text-xs font-normal text-stone-300">تومان</span>
          </div>
          <p className="mt-2 text-[11px] text-stone-400">
            قابل استفاده در تسویه حساب سفارش‌های بعدی و بازگشت وجه آنی
          </p>
        </div>

        {/* Luxury Gold Loyalty Club Card */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-bl from-amber-600 via-amber-500 to-yellow-600 p-4 text-white shadow-xl sm:p-6">
          <div className="pointer-events-none absolute -bottom-12 -left-12 h-40 w-40 rounded-full bg-white/20 blur-2xl" />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs font-bold text-amber-100">
              <Crown className="h-4 w-4 shrink-0" /> باشگاه مشتریان VIP چارقد
            </span>
            <Gift className="h-5 w-5 shrink-0 text-amber-100" />
          </div>
          <div className="mt-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <div className="text-2xl font-black tabular-nums md:text-3xl">{points}</div>
              <div className="text-[11px] text-amber-100">امتیاز قابل تبدیل</div>
            </div>
            <button
              type="button"
              onClick={handleRedeem}
              className="min-h-10 shrink-0 whitespace-nowrap rounded-xl bg-white px-4 py-2.5 text-xs font-black text-amber-800 shadow-md transition hover:bg-amber-50"
            >
              تبدیل ۱۰۰ امتیاز
            </button>
          </div>
        </div>
      </div>

      <div className="rounded-3xl border border-stone-200/80 bg-white p-4 shadow-2xs sm:p-6">
        <h3 className="mb-4 text-sm font-black text-stone-900">تاریخچه تراکنش‌های کیف پول</h3>
        {transactions.length === 0 ? (
          <div className="rounded-2xl bg-stone-50 p-8 text-center text-xs text-stone-400">
            هنوز تراکنشی در کیف پول شما ثبت نشده است.
          </div>
        ) : (
          <div className="space-y-2.5">
            {transactions.map((tx) => (
              <div key={tx.id} className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-stone-100 bg-stone-50/50 px-3.5 py-3 text-xs sm:flex-nowrap sm:px-4">
                <div className="min-w-0 flex-1">
                  <div className="break-words font-bold text-stone-900">{tx.description}</div>
                  <div className="mt-0.5 text-[10px] text-stone-400">
                    {new Date(tx.createdAt).toLocaleString('fa-IR')}
                  </div>
                </div>
                <span className={`shrink-0 whitespace-nowrap rounded-xl px-3 py-1 font-black tabular-nums ${tx.amount >= 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                  <bdi dir="ltr">{tx.amount >= 0 ? '+' : '-'}{formatPrice(Math.abs(tx.amount))}</bdi> تومان
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function ReturnsAndAlertsTab({
  returns,
  alerts,
  orders,
  apiBase,
  token,
  onRefresh,
}: {
  returns: CustomerReturn[];
  alerts: CustomerStockAlert[];
  orders: Array<{ id: string; orderNumber: string }>;
  apiBase: string;
  token: string | null;
  onRefresh: () => void;
}) {
  const [orderId, setOrderId] = useState(orders[0]?.id || '');
  const [type, setType] = useState<'EXCHANGE_SIZE' | 'RETURN_REFUND'>('EXCHANGE_SIZE');
  const [requestedSize, setRequestedSize] = useState('165');
  const [reason, setReason] = useState('');

  useEffect(() => {
    if (!orderId && orders.length > 0 && orders[0]?.id) {
      setOrderId(orders[0].id);
    }
  }, [orders, orderId]);

  const handleSubmitReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !orderId) {
      toast.error('لطفاً یک سفارش را انتخاب کنید.');
      return;
    }
    if (!reason.trim()) {
      toast.error('علت تعویض یا مرجوعی را بنویسید.');
      return;
    }
    const res = await fetch(`${apiBase}/account/returns`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        orderId,
        type,
        reason: reason.trim(),
        requestedSize: type === 'EXCHANGE_SIZE' ? requestedSize : undefined,
      }),
    });
    if (res.ok) {
      toast.success('درخواست تعویض/مرجوعی با موفقیت ثبت شد.');
      setReason('');
      onRefresh();
    } else {
      const data = await res.json().catch(() => ({}));
      toast.error(typeof data.message === 'string' && data.message.trim() ? data.message : 'خطا در ثبت درخواست.');
    }
  };

  const removeAlert = async (id: string) => {
    if (!token) return;
    try {
      const res = await fetch(`${apiBase}/account/stock-alerts/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        toast.error('حذف اطلاع‌رسانی موجودی انجام نشد.');
        return;
      }
      toast.info('اطلاع‌رسانی موجودی حذف شد.');
      onRefresh();
    } catch {
      toast.error('خطا در ارتباط با سرور.');
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <div className="space-y-4 rounded-3xl border border-stone-200/80 bg-white p-4 shadow-2xs sm:p-6">
        <h3 className="flex items-center gap-2 text-sm font-black text-stone-900">
          <ArrowRightLeft className="h-4 w-4 shrink-0 text-[var(--brand-primary)]" />
          درخواست آنلاین تعویض سایز / مرجوعی
        </h3>
        <form noValidate onSubmit={handleSubmitReturn} className="space-y-3">
          <CustomSelect
            value={orderId}
            onChange={setOrderId}
            placeholder="انتخاب سفارش..."
            aria-label="انتخاب سفارش"
            options={[
              { value: '', label: 'انتخاب سفارش...' },
              ...orders.map((o) => ({ value: o.id, label: `سفارش ${o.orderNumber}` })),
            ]}
            buttonClassName="!rounded-xl !bg-stone-50 !px-3.5 !py-2.5 !text-xs !font-bold"
          />
          <div className={`grid grid-cols-1 gap-2.5 ${type === 'EXCHANGE_SIZE' ? 'sm:grid-cols-2' : ''}`}>
            <CustomSelect
              value={type}
              onChange={(val) => setType(val as 'EXCHANGE_SIZE' | 'RETURN_REFUND')}
              aria-label="نوع درخواست"
              options={[
                { value: 'EXCHANGE_SIZE', label: 'تعویض سایز / قد' },
                { value: 'RETURN_REFUND', label: 'مرجوعی و بازگشت وجه' },
              ]}
              buttonClassName="!rounded-xl !bg-stone-50 !px-3 !py-2.5 !text-xs !font-bold"
            />
            {type === 'EXCHANGE_SIZE' && (
              <CustomSelect
                value={requestedSize}
                onChange={setRequestedSize}
                aria-label="سایز جایگزین"
                options={['150', '155', '160', '165', '170'].map((s) => ({
                  value: s,
                  label: `سایز جایگزین: قد ${s}`,
                }))}
                buttonClassName="!rounded-xl !bg-stone-50 !px-3 !py-2.5 !text-xs !font-bold"
              />
            )}
          </div>
          <textarea
            rows={2}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="توضیح کوتاه (مثلاً قد ۱۶۰ کمی کوتاه بود و قصد تعویض با ۱۶۵ دارم)..."
            className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-base outline-none focus:border-[var(--brand-primary)] focus:bg-white sm:text-xs"
          />
          <button
            type="submit"
            className="min-h-11 w-full rounded-xl bg-gradient-to-l from-[var(--brand-primary)] to-[var(--brand-primary-hover)] py-2.5 text-xs font-bold text-white shadow-sm hover:brightness-110"
          >
            ارسال درخواست تعویض / مرجوعی
          </button>
        </form>

        <div className="space-y-2 border-t border-stone-100 pt-3">
          {(Array.isArray(returns) ? returns : []).map((r) => (
            <div key={r.id} className="rounded-2xl bg-stone-50 p-3.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 font-bold">
                <span className="min-w-0 break-words">
                  <bdi dir="ltr">{r.order?.orderNumber || r.orderNumber || 'سفارش'}</bdi> — {r.type === 'EXCHANGE_SIZE' ? `تعویض به قد ${r.requestedSize || '—'}` : 'مرجوعی'}
                </span>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                    r.status === 'APPROVED'
                      ? 'bg-emerald-100 text-emerald-700'
                      : r.status === 'COMPLETED'
                        ? 'bg-stone-900 text-white'
                        : r.status === 'REJECTED'
                          ? 'bg-rose-100 text-rose-700'
                          : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {r.status === 'APPROVED'
                    ? 'تأیید شده'
                    : r.status === 'COMPLETED'
                      ? 'تکمیل شده'
                      : r.status === 'REJECTED'
                        ? 'رد شده'
                        : r.status === 'PENDING'
                          ? 'در انتظار بررسی'
                          : r.status}
                </span>
              </div>
              <p className="mt-1 text-stone-600">{r.reason}</p>
              {r.adminNote && <p className="mt-1 font-bold text-emerald-700">پاسخ فروشگاه: {r.adminNote}</p>}
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-4 rounded-3xl border border-stone-200/80 bg-white p-4 shadow-2xs sm:p-6">
        <h3 className="flex items-center gap-2 text-sm font-black text-stone-900">
          <Bell className="h-4 w-4 shrink-0 text-amber-500" />
          لیست خبرم‌کن موجودی سایزها
        </h3>
        {!Array.isArray(alerts) || alerts.length === 0 ? (
          <div className="rounded-2xl bg-stone-50 p-8 text-center text-xs leading-6 text-stone-400">
            هر زمان در صفحه محصول روی «موجود شد خبرم کن» کلیک کنید، در اینجا لیست می‌شود و به محض شارژ موجودی به شما اطلاع می‌دهیم.
          </div>
        ) : (
          <div className="space-y-2.5">
            {alerts.map((a) => {
              const slug = a.product?.slug || a.productSlug || '';
              const title = a.product?.title || a.productTitle || 'محصول';
              const imgUrl = a.product?.images?.[0]?.url || '/images/products/laya-2.webp';
              return (
              <div key={a.id} className="flex items-center justify-between gap-2.5 rounded-2xl border border-stone-100 p-3 text-xs transition hover:border-pink-200">
                <Link href={slug ? `/product/${slug}` : '/shop'} className="flex min-w-0 flex-1 items-center gap-3">
                  <img
                    src={imgUrl}
                    alt={title}
                    className="h-14 w-10 shrink-0 rounded-xl object-cover"
                  />
                  <div className="min-w-0">
                    <div className="truncate font-extrabold text-stone-900">{title}</div>
                    <div className="mt-0.5 text-[11px] font-bold text-[var(--brand-primary)]">
                      سایز درخواستی: {a.variantLabel || 'همه سایزها'}
                    </div>
                  </div>
                </Link>
                <button type="button" aria-label="حذف اطلاع‌رسانی" onClick={() => removeAlert(a.id)} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-500 hover:bg-rose-100">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export function TicketsAndReviewsTab({
  tickets,
  reviews,
  orders,
  apiBase,
  token,
  onRefresh,
}: {
  tickets: CustomerTicket[];
  reviews: CustomerReview[];
  orders: Array<{ id: string; orderNumber: string }>;
  apiBase: string;
  token: string | null;
  onRefresh: () => void;
}) {
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState('پیگیری سفارش');
  const [orderId, setOrderId] = useState('');
  const [body, setBody] = useState('');
  const [replyText, setReplyText] = useState<Record<string, string>>({});

  const createTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !subject.trim() || !body.trim()) {
      toast.error('موضوع و متن پیام تیکت را وارد کنید.');
      return;
    }
    const res = await fetch(`${apiBase}/account/tickets`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ subject, category, orderId: orderId || undefined, body }),
    });
    if (res.ok) {
      toast.success('تیکت پشتیبانی با موفقیت ثبت شد.');
      setSubject('');
      setBody('');
      onRefresh();
    }
  };

  const replyTicket = async (id: string) => {
    const text = (replyText[id] || '').trim();
    if (!token || !text) return;
    const res = await fetch(`${apiBase}/account/tickets/${id}/reply`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ body: text }),
    });
    if (res.ok) {
      toast.success('پاسخ شما ارسال شد.');
      setReplyText((p) => ({ ...p, [id]: '' }));
      onRefresh();
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <div className="space-y-4 rounded-3xl border border-stone-200/80 bg-white p-4 shadow-2xs sm:p-6">
        <h3 className="flex items-center gap-2 text-sm font-black text-stone-900">
          <MessageSquare className="h-4 w-4 shrink-0 text-[var(--brand-primary)]" />
          پشتیبانی اختصاصی و تیکت‌ها
        </h3>
        <form noValidate onSubmit={createTicket} className="space-y-2.5">
          <input
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="موضوع تیکت (مثلاً مشاوره سایز عبا لعیا)"
            className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-base outline-none focus:border-[var(--brand-primary)] focus:bg-white sm:text-xs"
          />
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <CustomSelect
              value={category}
              onChange={setCategory}
              aria-label="دسته‌بندی تیکت"
              options={[
                { value: 'پیگیری سفارش', label: 'پیگیری سفارش' },
                { value: 'مشاوره سایز و پارچه', label: 'مشاوره سایز و پارچه' },
                { value: 'امور مالی و کیف پول', label: 'امور مالی و کیف پول' },
              ]}
              buttonClassName="!rounded-xl !bg-stone-50 !px-3 !py-2 !text-xs !font-bold"
            />
            <CustomSelect
              value={orderId}
              onChange={setOrderId}
              placeholder="بدون ارتباط با سفارش"
              aria-label="سفارش مرتبط"
              options={[
                { value: '', label: 'بدون ارتباط با سفارش' },
                ...orders.map((o) => ({ value: o.id, label: `سفارش ${o.orderNumber}` })),
              ]}
              buttonClassName="!rounded-xl !bg-stone-50 !px-3 !py-2 !text-xs !font-medium"
            />
          </div>
          <textarea
            rows={2}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="پیام خود را بنویسید..."
            className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-base outline-none focus:border-[var(--brand-primary)] focus:bg-white sm:text-xs"
          />
          <button
            type="submit"
            className="min-h-11 w-full rounded-xl bg-[#1C1917] py-2.5 text-xs font-bold text-white transition hover:bg-[var(--brand-primary)]"
          >
            ارسال تیکت به پشتیبانی
          </button>
        </form>

        <div className="space-y-3 border-t border-stone-100 pt-3">
          {tickets.map((t) => (
            <div key={t.id} className="rounded-2xl border border-stone-100 p-3.5 text-xs">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2 font-extrabold">
                <span className="min-w-0 break-words">{t.subject}</span>
                <span className="shrink-0 rounded-full bg-pink-50 px-2.5 py-0.5 text-[10px] text-[var(--brand-primary)]">{t.status}</span>
              </div>
              <div className="mb-2 max-h-36 space-y-1.5 overflow-y-auto">
                {(Array.isArray(t.messages) ? t.messages : []).map((m) => (
                  <div
                    key={m.id}
                    className={`break-words rounded-xl p-2.5 ${
                      m.senderRole === 'ADMIN' ? 'bg-emerald-50 text-emerald-900' : 'bg-stone-50 text-stone-800'
                    }`}
                  >
                    <div className="text-[10px] font-bold opacity-70">{m.senderName}</div>
                    {m.body}
                  </div>
                ))}
              </div>
              {t.status !== 'CLOSED' && (
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={replyText[t.id] || ''}
                    onChange={(e) => setReplyText((p) => ({ ...p, [t.id]: e.target.value }))}
                    placeholder="ارسال پاسخ..."
                    className="min-h-10 min-w-0 flex-1 rounded-xl border border-stone-200 px-3 py-1.5 text-base outline-none focus:border-[var(--brand-primary)] sm:text-xs"
                  />
                  <button type="button" aria-label="ارسال پاسخ" onClick={() => replyTicket(t.id)} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--brand-primary)] text-white">
                    <Send className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-3 rounded-3xl border border-stone-200/80 bg-white p-4 shadow-2xs sm:p-6">
        <h3 className="flex items-center gap-2 text-sm font-black text-stone-900">
          <Star className="h-4 w-4 shrink-0 text-amber-500" />
          تاریخچه نظرات ثبت‌شده من
        </h3>
        {reviews.length === 0 ? (
          <div className="rounded-2xl bg-stone-50 p-8 text-center text-xs text-stone-400">
            هنوز دیدگاهی برای محصولات ثبت نکرده‌اید.
          </div>
        ) : (
          (Array.isArray(reviews) ? reviews : []).map((r) => (
            <div key={r.id} className="rounded-2xl border border-stone-100 p-4 text-xs">
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                {r.product?.slug ? (
                  <Link href={`/product/${r.product.slug}`} className="min-w-0 break-words font-extrabold text-stone-900 hover:text-[var(--brand-primary)]">
                    {r.product?.title || 'محصول'}
                  </Link>
                ) : (
                  <span className="min-w-0 break-words font-extrabold text-stone-900">{r.product?.title || 'محصول حذف‌شده'}</span>
                )}
                <span className="shrink-0 rounded-lg bg-amber-50 px-2 py-0.5 font-black text-amber-600">★ {r.rating}</span>
              </div>
              <p className="break-words leading-6 text-stone-600">{r.body}</p>
              {r.storeReply && (
                <div className="mt-2.5 rounded-xl bg-pink-50 p-2.5 text-[11px] font-bold text-[var(--brand-primary)]">
                  پاسخ حجاب‌سرای چارقد: {r.storeReply}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ArrowRightLeft,
  Bell,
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
  order: { id: string; orderNumber: string; totalAmount: number };
}

export interface CustomerStockAlert {
  id: string;
  variantLabel?: string | null;
  phone: string;
  createdAt: string;
  product: {
    id: string;
    title: string;
    slug: string;
    basePrice: number;
    images?: Array<{ url: string }>;
  };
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
  const [heightCm, setHeightCm] = useState(String(user.heightCm || 163));
  const [fitPreference, setFitPreference] = useState(user.fitPreference || 'STANDARD');
  const [preferredStyle, setPreferredStyle] = useState(user.preferredStyle || 'BOTH');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const h = Number(heightCm);
    if (!h || h < 130 || h > 200) {
      toast.error('لطفاً قد معتبر بین ۱۳۰ تا ۲۰۰ سانتی‌متر وارد کنید.');
      return;
    }
    setSaving(true);
    await onSave({ heightCm: h, fitPreference, preferredStyle });
    setSaving(false);
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-gradient-to-l from-[#1C1917] to-[#2e2623] p-6 text-white">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
              <Sparkles className="h-4 w-4" />
              پروفایل هوشمند سایز و قد چارقد
            </div>
            <h2 className="mt-1 text-lg font-black">
              {user.recommendedSize
                ? `سایز پیشنهادی اختصاصی شما: قد ${user.recommendedSize}`
                : 'قد خود را ثبت کنید تا در تمام محصولات سایز دقیق به شما پیشنهاد شود'}
            </h2>
            <p className="mt-1 text-xs text-stone-300">
              با ذخیره این پروفایل، در صفحه هر چادر و عبا به‌صورت خودکار قد مناسب شما هایلایت می‌شود.
            </p>
          </div>
          {user.recommendedSize && (
            <div className="rounded-2xl bg-white/10 px-6 py-3 text-center backdrop-blur-xs">
              <div className="text-[11px] text-stone-300">قد پیشنهادی</div>
              <div className="text-3xl font-black text-[#ff4da6]">{user.recommendedSize}</div>
            </div>
          )}
        </div>
      </div>

      <form
        noValidate
        onSubmit={handleSubmit}
        className="grid grid-cols-1 gap-4 rounded-2xl border border-gray-200 bg-white p-6 sm:grid-cols-3"
      >
        <div>
          <label className="mb-1.5 block text-xs font-bold text-gray-700">قد شما (سانتی‌متر)</label>
          <input
            type="number"
            min={130}
            max={200}
            value={heightCm}
            onChange={(e) => setHeightCm(e.target.value)}
            className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm font-bold outline-none focus:border-[#e4097f]"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-bold text-gray-700">ترجیح تن‌خور / کفش</label>
          <select
            value={fitPreference}
            onChange={(e) => setFitPreference(e.target.value)}
            className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-xs font-bold outline-none focus:border-[#e4097f]"
          >
            <option value="STANDARD">استاندارد (کفش تخت / روزمره)</option>
            <option value="LOOSE">آزادتر و کمی بلندتر</option>
            <option value="TALL_HEELS">همراه با کفش پاشنه‌دار (+۵ سانت)</option>
          </select>
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-bold text-gray-700">استایل مورد علاقه</label>
          <select
            value={preferredStyle}
            onChange={(e) => setPreferredStyle(e.target.value)}
            className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-xs font-bold outline-none focus:border-[#e4097f]"
          >
            <option value="BOTH">چادر و مانتو عبایی</option>
            <option value="CHADOR">چادر مشکی</option>
            <option value="ABAYA">عبا و مانتو عبایی</option>
          </select>
        </div>
        <div className="sm:col-span-3">
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 rounded-xl bg-[#e4097f] px-6 py-2.5 text-xs font-bold text-white hover:bg-[#c5076d] disabled:opacity-50"
          >
            <Ruler className="h-4 w-4" />
            {saving ? 'در حال محاسبه...' : 'ذخیره و محاسبه سایز هوشمند'}
          </button>
        </div>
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
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-6">
          <div className="flex items-center gap-2 text-xs font-bold text-emerald-700">
            <Wallet className="h-4 w-4" /> موجودی کیف پول چارقد
          </div>
          <div className="mt-2 text-2xl font-black text-emerald-900">
            {formatPrice(balance)} <span className="text-xs font-normal">تومان</span>
          </div>
          <p className="mt-1 text-[11px] text-emerald-700">قابل استفاده در خرید بعدی و بازگشت وجه آنی</p>
        </div>

        <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-6">
          <div className="flex items-center gap-2 text-xs font-bold text-amber-800">
            <Gift className="h-4 w-4" /> باشگاه مشتریان چارقد
          </div>
          <div className="mt-2 flex items-center justify-between">
            <div className="text-2xl font-black text-amber-900">
              {points} <span className="text-xs font-normal">امتیاز</span>
            </div>
            <button
              type="button"
              onClick={handleRedeem}
              className="rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-amber-700"
            >
              تبدیل ۱۰۰ امتیاز = ۱۰۰ هزار تومان
            </button>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-gray-200 bg-white p-5">
        <h3 className="mb-3 text-sm font-extrabold text-gray-900">تاریخچه تراکنش‌های کیف پول</h3>
        {transactions.length === 0 ? (
          <p className="text-xs text-gray-400">هنوز تراکنشی در کیف پول شما ثبت نشده است.</p>
        ) : (
          <div className="space-y-2">
            {transactions.map((tx) => (
              <div key={tx.id} className="flex items-center justify-between rounded-xl border border-gray-100 px-3 py-2.5 text-xs">
                <div>
                  <div className="font-bold text-gray-900">{tx.description}</div>
                  <div className="text-[10px] text-gray-400">
                    {new Date(tx.createdAt).toLocaleString('fa-IR')}
                  </div>
                </div>
                <span className={`font-black ${tx.amount >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                  {tx.amount >= 0 ? '+' : ''}
                  {formatPrice(tx.amount)} تومان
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
      toast.error('خطا در ثبت درخواست.');
    }
  };

  const removeAlert = async (id: string) => {
    if (!token) return;
    await fetch(`${apiBase}/account/stock-alerts/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    toast.info('اطلاع‌رسانی موجودی حذف شد.');
    onRefresh();
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {/* RMA / Size Exchange */}
      <div className="space-y-4 rounded-2xl border border-gray-200 bg-white p-5">
        <h3 className="flex items-center gap-2 text-sm font-extrabold text-gray-900">
          <ArrowRightLeft className="h-4 w-4 text-[#e4097f]" />
          ثبت درخواست تعویض سایز / مرجوعی
        </h3>
        <form noValidate onSubmit={handleSubmitReturn} className="space-y-3">
          <select
            value={orderId}
            onChange={(e) => setOrderId(e.target.value)}
            className="w-full rounded-xl border border-gray-200 px-3 py-2 text-xs font-bold"
          >
            <option value="">انتخاب سفارش...</option>
            {orders.map((o) => (
              <option key={o.id} value={o.id}>
                سفارش {o.orderNumber}
              </option>
            ))}
          </select>
          <div className="grid grid-cols-2 gap-2">
            <select
              value={type}
              onChange={(e) => setType(e.target.value as 'EXCHANGE_SIZE' | 'RETURN_REFUND')}
              className="rounded-xl border border-gray-200 px-3 py-2 text-xs font-bold"
            >
              <option value="EXCHANGE_SIZE">تعویض سایز / قد</option>
              <option value="RETURN_REFUND">مرجوعی و بازگشت وجه</option>
            </select>
            {type === 'EXCHANGE_SIZE' && (
              <select
                value={requestedSize}
                onChange={(e) => setRequestedSize(e.target.value)}
                className="rounded-xl border border-gray-200 px-3 py-2 text-xs font-bold"
              >
                {['150', '155', '160', '165', '170'].map((s) => (
                  <option key={s} value={s}>
                    سایز جایگزین: قد {s}
                  </option>
                ))}
              </select>
            )}
          </div>
          <textarea
            rows={2}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="توضیح کوتاه (مثلاً قد ۱۶۰ کمی کوتاه بود و قصد تعویض با ۱۶۵ دارم)..."
            className="w-full rounded-xl border border-gray-200 px-3 py-2 text-xs outline-none focus:border-[#e4097f]"
          />
          <button
            type="submit"
            className="w-full rounded-xl bg-[#e4097f] py-2 text-xs font-bold text-white hover:bg-[#c5076d]"
          >
            ارسال درخواست
          </button>
        </form>

        <div className="space-y-2 border-t border-gray-100 pt-3">
          {returns.map((r) => (
            <div key={r.id} className="rounded-xl bg-gray-50 p-3 text-xs">
              <div className="flex items-center justify-between font-bold">
                <span>
                  {r.order.orderNumber} — {r.type === 'EXCHANGE_SIZE' ? `تعویض به قد ${r.requestedSize}` : 'مرجوعی'}
                </span>
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] text-amber-800">{r.status}</span>
              </div>
              <p className="mt-1 text-gray-600">{r.reason}</p>
              {r.adminNote && <p className="mt-1 font-bold text-emerald-700">پاسخ فروشگاه: {r.adminNote}</p>}
            </div>
          ))}
        </div>
      </div>

      {/* Back-in-Stock Alerts */}
      <div className="space-y-4 rounded-2xl border border-gray-200 bg-white p-5">
        <h3 className="flex items-center gap-2 text-sm font-extrabold text-gray-900">
          <Bell className="h-4 w-4 text-[#e4097f]" />
          لیست خبرم‌کن موجودی سایزها
        </h3>
        {alerts.length === 0 ? (
          <p className="text-xs text-gray-400">
            هر زمان در صفحه محصول روی «موجود شد خبرم کن» کلیک کنید، در اینجا لیست می‌شود.
          </p>
        ) : (
          <div className="space-y-2">
            {alerts.map((a) => (
              <div key={a.id} className="flex items-center justify-between rounded-xl border border-gray-100 p-3 text-xs">
                <Link href={`/product/${a.product.slug}`} className="flex items-center gap-2.5">
                  <img
                    src={a.product.images?.[0]?.url || '/images/products/laya-2.webp'}
                    alt={a.product.title}
                    className="h-12 w-9 rounded-lg object-cover"
                  />
                  <div>
                    <div className="font-bold text-gray-900">{a.product.title}</div>
                    <div className="text-[11px] text-[#e4097f]">سایز درخواستی: {a.variantLabel || 'همه سایزها'}</div>
                  </div>
                </Link>
                <button type="button" onClick={() => removeAlert(a.id)} className="text-rose-500 hover:text-rose-700">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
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
      {/* Support Tickets */}
      <div className="space-y-4 rounded-2xl border border-gray-200 bg-white p-5">
        <h3 className="flex items-center gap-2 text-sm font-extrabold text-gray-900">
          <MessageSquare className="h-4 w-4 text-[#e4097f]" />
          پشتیبانی و تیکت‌ها
        </h3>
        <form noValidate onSubmit={createTicket} className="space-y-2.5">
          <input
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="موضوع تیکت (مثلاً سوال درباره سایز عبا لعیا)"
            className="w-full rounded-xl border border-gray-200 px-3 py-2 text-xs outline-none focus:border-[#e4097f]"
          />
          <div className="grid grid-cols-2 gap-2">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="rounded-xl border border-gray-200 px-3 py-2 text-xs font-bold"
            >
              <option value="پیگیری سفارش">پیگیری سفارش</option>
              <option value="مشاوره سایز و پارچه">مشاوره سایز و پارچه</option>
              <option value="امور مالی و کیف پول">امور مالی و کیف پول</option>
            </select>
            <select
              value={orderId}
              onChange={(e) => setOrderId(e.target.value)}
              className="rounded-xl border border-gray-200 px-3 py-2 text-xs"
            >
              <option value="">بدون ارتباط با سفارش</option>
              {orders.map((o) => (
                <option key={o.id} value={o.id}>
                  سفارش {o.orderNumber}
                </option>
              ))}
            </select>
          </div>
          <textarea
            rows={2}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="پیام خود را بنویسید..."
            className="w-full rounded-xl border border-gray-200 px-3 py-2 text-xs outline-none focus:border-[#e4097f]"
          />
          <button
            type="submit"
            className="w-full rounded-xl bg-[#1C1917] py-2 text-xs font-bold text-white hover:bg-gray-800"
          >
            ارسال تیکت به پشتیبانی
          </button>
        </form>

        <div className="space-y-3 border-t border-gray-100 pt-3">
          {tickets.map((t) => (
            <div key={t.id} className="rounded-xl border border-gray-100 p-3 text-xs">
              <div className="mb-2 flex items-center justify-between font-bold">
                <span>{t.subject}</span>
                <span className="rounded-full bg-pink-50 px-2 py-0.5 text-[10px] text-[#e4097f]">{t.status}</span>
              </div>
              <div className="mb-2 max-h-32 space-y-1.5 overflow-y-auto">
                {t.messages.map((m) => (
                  <div
                    key={m.id}
                    className={`rounded-lg p-2 ${
                      m.senderRole === 'ADMIN' ? 'bg-emerald-50 text-emerald-900' : 'bg-gray-50 text-gray-800'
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
                    className="flex-1 rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => replyTicket(t.id)}
                    className="rounded-lg bg-[#e4097f] px-3 text-white"
                  >
                    <Send className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* My Reviews History */}
      <div className="space-y-3 rounded-2xl border border-gray-200 bg-white p-5">
        <h3 className="flex items-center gap-2 text-sm font-extrabold text-gray-900">
          <Star className="h-4 w-4 text-amber-500" />
          تاریخچه نظرات ثبت‌شده من
        </h3>
        {reviews.length === 0 ? (
          <p className="text-xs text-gray-400">هنوز نظری برای محصولات ثبت نکرده‌اید.</p>
        ) : (
          reviews.map((r) => (
            <div key={r.id} className="rounded-xl border border-gray-100 p-3 text-xs">
              <div className="mb-1 flex items-center justify-between">
                <Link href={`/product/${r.product.slug}`} className="font-bold text-gray-900 hover:text-[#e4097f]">
                  {r.product.title}
                </Link>
                <span className="text-amber-500">★ {r.rating}</span>
              </div>
              <p className="text-gray-600">{r.body}</p>
              {r.storeReply && (
                <div className="mt-2 rounded-lg bg-pink-50 p-2 text-[11px] font-bold text-[#e4097f]">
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

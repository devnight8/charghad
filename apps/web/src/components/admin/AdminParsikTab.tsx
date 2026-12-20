'use client';

import { useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Link2,
  RefreshCw,
  Save,
  ShieldCheck,
  Wifi,
} from 'lucide-react';
import { toast } from 'sonner';
import { CustomSelect } from '@/components/admin/CustomSelect';

interface ParsikSyncSummary {
  totalFetched?: number;
  matchedProducts?: number;
  matchedVariants?: number;
  updatedPrices?: number;
  updatedStocks?: number;
  unmatched?: number;
  lastSyncAt?: string;
}

interface ParsikSettingsValue {
  enabled: boolean;
  baseUrl: string;
  token: string;
  priceUnit: 'rial' | 'toman';
  syncPrice: boolean;
  syncStock: boolean;
  autoPushOrder: boolean;
  defaultCustomerCode: string;
  bankAccount: string;
  settlementType: number;
  lastSyncAt?: string;
  lastSyncSummary?: ParsikSyncSummary;
}

export function AdminParsikTab({
  settings,
  apiBase,
  token,
  isAdmin,
  onRefresh,
}: {
  settings: Record<string, unknown>;
  apiBase: string;
  token: string;
  isAdmin: boolean;
  onRefresh: () => Promise<void> | void;
}) {
  const initial = (settings.parsik ?? {}) as Partial<ParsikSettingsValue>;
  const [form, setForm] = useState<ParsikSettingsValue>({
    enabled: Boolean(initial.enabled),
    baseUrl: initial.baseUrl || 'http://shop.zomorodonline.ir/api/',
    token: initial.token || '',
    priceUnit: initial.priceUnit === 'toman' ? 'toman' : 'rial',
    syncPrice: initial.syncPrice !== false,
    syncStock: initial.syncStock !== false,
    autoPushOrder: initial.autoPushOrder !== false,
    defaultCustomerCode: initial.defaultCustomerCode || '',
    bankAccount: initial.bankAccount || '',
    settlementType: typeof initial.settlementType === 'number' ? initial.settlementType : 0,
    lastSyncAt: initial.lastSyncAt,
    lastSyncSummary: initial.lastSyncSummary,
  });

  const [showToken, setShowToken] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [syncing, setSyncing] = useState(false);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;
    setSaving(true);
    try {
      const res = await fetch(`${apiBase}/admin/settings`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          key: 'parsik',
          value: {
            ...form,
            baseUrl: form.baseUrl.trim(),
            token: form.token.trim(),
            defaultCustomerCode: form.defaultCustomerCode.trim(),
            bankAccount: form.bankAccount.trim(),
          },
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(typeof data.message === 'string' ? data.message : 'ذخیره تنظیمات پارسیک انجام نشد.');
        return;
      }
      toast.success('تنظیمات اتصال پارسیک با موفقیت ذخیره شد.');
      await onRefresh();
    } catch {
      toast.error('ارتباط با سرور برای ذخیره تنظیمات برقرار نشد.');
    } finally {
      setSaving(false);
    }
  };

  const handleTest = async () => {
    setTesting(true);
    try {
      const res = await fetch(`${apiBase}/admin/parsik/test`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.status) {
        toast.success(data.message || 'اتصال به وب‌سرویس پارسیک برقرار است.');
      } else {
        toast.error(data.message || 'اتصال به وب‌سرویس پارسیک برقرار نشد.');
      }
    } catch {
      toast.error('خطا در تست اتصال پارسیک.');
    } finally {
      setTesting(false);
    }
  };

  const handleSync = async () => {
    setSyncing(true);
    try {
      const res = await fetch(`${apiBase}/admin/parsik/sync`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.status) {
        toast.success(
          `همگام‌سازی کامل شد: ${data.updatedPrices ?? 0} قیمت و ${data.updatedStocks ?? 0} موجودی به‌روز شد.`,
        );
        await onRefresh();
      } else {
        toast.error(data.message || 'همگام‌سازی با پارسیک ناموفق بود.');
      }
    } catch {
      toast.error('خطا در اجرای همگام‌سازی پارسیک.');
    } finally {
      setSyncing(false);
    }
  };

  if (!isAdmin) {
    return (
      <div className="rounded-3xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-800">
        مدیریت اتصال نرم‌افزار حسابداری پارسیک (توکن API) فقط برای حساب مدیر اصلی (<b>ADMIN</b>) مجاز است.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-pink-50 text-[#e4097f]">
              <Link2 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-stone-900">اتصال نرم‌افزار حسابداری پارسیک</h2>
              <p className="text-xs text-stone-500">
                همگام‌سازی قیمت و موجودی از پارسیک (مطابقت با کد کالا / SKU) و ارسال خودکار فاکتور سفارش‌های پرداخت‌شده.
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-700">
            <ShieldCheck className="h-3.5 w-3.5" />
            محفوظ برای ADMIN
          </span>
        </div>

        <form onSubmit={handleSave} className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ['enabled', 'فعال بودن اتصال پارسیک'],
              ['syncPrice', 'دریافت خودکار قیمت'],
              ['syncStock', 'دریافت خودکار موجودی'],
              ['autoPushOrder', 'ارسال سفارش پرداخت‌شده'],
            ].map(([key, label]) => (
              <label
                key={key}
                className="flex cursor-pointer items-center justify-between gap-2 rounded-2xl border border-stone-200 bg-stone-50/70 px-3.5 py-3 text-xs font-bold text-stone-800 transition hover:border-pink-200"
              >
                <span>{label}</span>
                <input
                  type="checkbox"
                  checked={Boolean(form[key as keyof ParsikSettingsValue])}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, [key]: e.target.checked }))
                  }
                  className="h-4 w-4 accent-[#e4097f]"
                />
              </label>
            ))}
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="parsik-url" className="mb-1.5 block text-xs font-bold text-stone-700">
                آدرس Base URL وب‌سرویس پارسیک
              </label>
              <input
                id="parsik-url"
                type="url"
                dir="ltr"
                value={form.baseUrl}
                onChange={(e) => setForm((prev) => ({ ...prev, baseUrl: e.target.value }))}
                className="w-full rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3 font-mono text-xs outline-none transition focus:border-[#e4097f] focus:bg-white"
              />
            </div>

            <div>
              <label htmlFor="parsik-token" className="mb-1.5 block text-xs font-bold text-stone-700">
                توکن وب‌سرویس پارسیک (Token)
              </label>
              <div className="relative">
                <input
                  id="parsik-token"
                  type={showToken ? 'text' : 'password'}
                  dir="ltr"
                  placeholder="توکن را اینجا وارد کنید"
                  value={form.token}
                  onChange={(e) => setForm((prev) => ({ ...prev, token: e.target.value }))}
                  className="w-full rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3 pl-11 font-mono text-xs outline-none transition focus:border-[#e4097f] focus:bg-white"
                />
                <button
                  type="button"
                  onClick={() => setShowToken((v) => !v)}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700"
                >
                  {showToken ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-stone-700">
                واحد قیمت در پارسیک
              </label>
              <CustomSelect
                value={form.priceUnit}
                onChange={(val) =>
                  setForm((prev) => ({ ...prev, priceUnit: val === 'toman' ? 'toman' : 'rial' }))
                }
                options={[
                  { value: 'rial', label: 'ریال (تبدیل خودکار ÷ ۱۰ به تومان)' },
                  { value: 'toman', label: 'تومان (بدون تبدیل)' },
                ]}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-stone-700">
                نحوه تسویه فاکتور (fldNahveTasvie)
              </label>
              <CustomSelect
                value={String(form.settlementType)}
                onChange={(val) => setForm((prev) => ({ ...prev, settlementType: Number(val) }))}
                options={[
                  { value: '0', label: 'پیش‌فرض سیستم (0)' },
                  { value: '1', label: 'نقدی / پرداخت آنلاین (1)' },
                  { value: '2', label: 'نسیه / اعتباری (2)' },
                ]}
              />
            </div>

            <div>
              <label htmlFor="parsik-customer" className="mb-1.5 block text-xs font-bold text-stone-700">
                کد طرف‌حساب مشتری پیش‌فرض (fldCodeTafsili)
              </label>
              <input
                id="parsik-customer"
                type="text"
                dir="ltr"
                placeholder="مثال: 1001"
                value={form.defaultCustomerCode}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, defaultCustomerCode: e.target.value }))
                }
                className="w-full rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3 font-mono text-xs outline-none transition focus:border-[#e4097f] focus:bg-white"
              />
            </div>

            <div>
              <label htmlFor="parsik-bank" className="mb-1.5 block text-xs font-bold text-stone-700">
                شماره حساب بانکی متصل (fldShomareHesab)
              </label>
              <input
                id="parsik-bank"
                type="text"
                dir="ltr"
                placeholder="اختیاری"
                value={form.bankAccount}
                onChange={(e) => setForm((prev) => ({ ...prev, bankAccount: e.target.value }))}
                className="w-full rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3 font-mono text-xs outline-none transition focus:border-[#e4097f] focus:bg-white"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 pt-4">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={testing}
                onClick={handleTest}
                className="inline-flex cursor-pointer items-center gap-2 rounded-2xl border border-stone-200 bg-white px-4 py-2.5 text-xs font-bold text-stone-800 transition hover:border-[#e4097f] hover:text-[#e4097f] disabled:opacity-60"
              >
                <Wifi className="h-4 w-4" />
                {testing ? 'در حال تست…' : 'تست اتصال'}
              </button>
              <button
                type="button"
                disabled={syncing}
                onClick={handleSync}
                className="inline-flex cursor-pointer items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-60"
              >
                <RefreshCw className={`h-4 w-4 ${syncing ? 'animate-spin' : ''}`} />
                {syncing ? 'در حال همگام‌سازی…' : 'همگام‌سازی فوری قیمت و موجودی'}
              </button>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-gradient-to-l from-[#e4097f] to-[#c5076d] px-6 py-3 text-sm font-bold text-white shadow-lg shadow-pink-500/20 transition hover:brightness-110 disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              {saving ? 'در حال ذخیره…' : 'ذخیره تنظیمات پارسیک'}
            </button>
          </div>
        </form>

        {form.lastSyncSummary && (
          <div className="mt-5 rounded-2xl border border-emerald-100 bg-emerald-50/60 p-4 text-xs text-emerald-900">
            <div className="mb-1 flex items-center gap-1.5 font-black">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              آخرین همگام‌سازی موفق
            </div>
            <p className="leading-6 text-emerald-800">
              دریافت‌شده: <b>{form.lastSyncSummary.totalFetched ?? 0}</b> کالا ·
              تنوع تطبیق‌داده‌شده: <b>{form.lastSyncSummary.matchedVariants ?? 0}</b> ·
              محصول ساده: <b>{form.lastSyncSummary.matchedProducts ?? 0}</b> ·
              قیمت به‌روزشده: <b>{form.lastSyncSummary.updatedPrices ?? 0}</b> ·
              موجودی به‌روزشده: <b>{form.lastSyncSummary.updatedStocks ?? 0}</b>
            </p>
          </div>
        )}
      </div>

      <div className="rounded-3xl border border-stone-200 bg-stone-50/80 p-5 text-xs leading-7 text-stone-600">
        <div className="mb-1 font-black text-stone-900">دستور Cron Job برای همگام‌سازی خودکار در cPanel:</div>
        <code className="block overflow-x-auto rounded-xl bg-stone-900 p-3 font-mono text-[11px] text-emerald-300" dir="ltr">
          /opt/alt/php83/usr/bin/php /home/charghad/api-v2.charghadhejab.com/artisan charghad:parsik-sync &gt;&gt; /home/charghad/api-v2.charghadhejab.com/storage/logs/parsik.log 2&gt;&amp;1
        </code>
      </div>
    </div>
  );
}

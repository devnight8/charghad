'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Construction,
  Copy,
  Eye,
  KeyRound,
  Monitor,
  RefreshCw,
  Save,
  Smartphone,
} from 'lucide-react';
import { toast } from 'sonner';
import { CustomSelect } from '@/components/admin/CustomSelect';
import {
  DEFAULT_MAINTENANCE_SETTINGS,
  renderMaintenanceHtml,
  resolveMaintenanceSettings,
  sha256Hex,
  type MaintenanceSettings,
} from '@/lib/maintenance';

function generateRandomKey(): string {
  const bytes = new Uint8Array(12);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function AdminMaintenanceTab({
  settings,
  apiBase,
  token,
  onSaved,
}: {
  settings: Record<string, Record<string, unknown>>;
  apiBase: string;
  token: string;
  onSaved: (key: string, value: Record<string, unknown>) => void;
}) {
  const [form, setForm] = useState<MaintenanceSettings>(() =>
    resolveMaintenanceSettings(settings.storefrontUx?.maintenance),
  );
  const [previewKey, setPreviewKey] = useState<string>(() =>
    typeof settings.maintenancePrivate?.previewKey === 'string'
      ? settings.maintenancePrivate.previewKey
      : '',
  );
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('desktop');

  useEffect(() => {
    if (settings.storefrontUx?.maintenance !== undefined) {
      setForm(resolveMaintenanceSettings(settings.storefrontUx.maintenance));
    }
  }, [settings.storefrontUx]);

  useEffect(() => {
    if (typeof settings.maintenancePrivate?.previewKey === 'string') {
      setPreviewKey(settings.maintenancePrivate.previewKey);
    }
  }, [settings.maintenancePrivate]);

  const update = (patch: Partial<MaintenanceSettings>) => setForm((prev) => ({ ...prev, ...patch }));

  const general = (settings.general || {}) as Record<string, unknown>;
  const footer = (settings.footer || {}) as Record<string, unknown>;
  const brandName = typeof general.brandName === 'string' && general.brandName.trim() ? general.brandName : 'حجاب‌سرای چارقد';
  const phone = typeof general.phonePrimary === 'string' ? general.phonePrimary : '';

  const socials = useMemo(() => {
    const raw = footer.socialLinks;
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((item): item is { name?: string; url?: string; isActive?: boolean } =>
        Boolean(item && typeof item === 'object' && (item as { isActive?: boolean }).isActive !== false && (item as { url?: string }).url),
      )
      .map((item) => ({ label: item.name || 'شبکه اجتماعی', href: String(item.url || '') }));
  }, [footer.socialLinks]);

  const previewHtml = useMemo(
    () => renderMaintenanceHtml({ settings: form, brandName, phone, socials, apiBase, isPreview: true }),
    [form, brandName, phone, socials, apiBase],
  );

  const previewUrl = previewKey
    ? `https://charghadhejab.com/?preview=${encodeURIComponent(previewKey)}`
    : '';

  const handleSave = async () => {
    setSaving(true);
    try {
      let nextHash = form.previewKeyHash;
      let nextKey = previewKey;
      if (nextKey.trim()) {
        nextHash = await sha256Hex(nextKey.trim());
      } else {
        nextHash = '';
      }

      const nextMaint: MaintenanceSettings = { ...form, previewKeyHash: nextHash };
      const nextUx: Record<string, unknown> = {
        ...(settings.storefrontUx || {}),
        maintenance: nextMaint,
      };
      const resUx = await fetch(`${apiBase}/admin/settings`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ key: 'storefrontUx', value: nextUx }),
      });
      if (!resUx.ok) throw new Error('ux');

      const nextPrivate = { previewKey: nextKey.trim() };
      const resPriv = await fetch(`${apiBase}/admin/settings`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ key: 'maintenancePrivate', value: nextPrivate }),
      });
      if (!resPriv.ok) throw new Error('priv');

      setForm(nextMaint);
      onSaved('storefrontUx', nextUx);
      onSaved('maintenancePrivate', nextPrivate);
      void fetch('/api/revalidate', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {});
      void fetch('/api/admin-preview-cookie', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {});
      window.dispatchEvent(new Event('site-config:refresh'));
      toast.success(
        nextMaint.enabled
          ? 'حالت تعمیر/راه‌اندازی فعال شد (فقط مدیران واردشده صفحات را می‌بینند).'
          : 'تنظیمات ذخیره شد — سایت برای عموم باز است.',
      );
    } catch {
      toast.error('خطا در ذخیره تنظیمات حالت تعمیر.');
    } finally {
      setSaving(false);
    }
  };

  const handleCopyPreviewUrl = async () => {
    if (!previewUrl) return;
    try {
      await navigator.clipboard.writeText(previewUrl);
      setCopied(true);
      toast.success('لینک پیش‌نمایش موقت کپی شد.');
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error('کپی نشد.');
    }
  };

  return (
    <div className="space-y-6">
      <section className="space-y-5 rounded-3xl border border-stone-200/90 bg-white p-6 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-4">
          <div>
            <h2 className="flex items-center gap-2 text-base font-black text-stone-900">
              <Construction className="h-5 w-5 text-[var(--brand-primary)]" />
              حالت تعمیر و به‌روزرسانی / صفحه به‌زودی
            </h2>
            <p className="mt-0.5 text-xs text-stone-500">
              وقتی فعال باشد، هیچ کاربری به صفحات فروشگاه دسترسی ندارد و فقط مدیر واردشده (یا دارنده لینک پیش‌نمایش) سایت را می‌بیند.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setForm(DEFAULT_MAINTENANCE_SETTINGS)}
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 text-xs font-bold text-stone-600 hover:bg-stone-50"
            >
              بازنشانی متن
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSave()}
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl bg-[#1C1917] px-5 text-xs font-bold text-white transition hover:bg-[var(--brand-primary)] disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              <span>{saving ? 'در حال ذخیره...' : 'ذخیره تنظیمات'}</span>
            </button>
          </div>
        </div>

        {/* Big On/Off Switch */}
        <label
          className={`flex cursor-pointer items-center justify-between gap-4 rounded-2xl border p-4 transition ${
            form.enabled ? 'border-rose-300 bg-rose-50/70' : 'border-emerald-200 bg-emerald-50/60'
          }`}
        >
          <span className="flex items-center gap-3">
            <input
              type="checkbox"
              checked={form.enabled}
              onChange={(e) => update({ enabled: e.target.checked })}
              className="h-5 w-5 accent-rose-600"
            />
            <span>
              <b className="block text-sm text-stone-900">
                {form.enabled ? 'سایت برای کاربران عمومی بسته است (حالت تعمیر فعال)' : 'سایت برای همه کاربران باز است'}
              </b>
              <span className="mt-0.5 block text-[11px] text-stone-600">
                پنل مدیریت (/admin) و صفحه ورود همیشه باز می‌مانند تا هیچ‌وقت قفل نشوید.
              </span>
            </span>
          </span>
          <span
            className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-black ${
              form.enabled ? 'bg-rose-600 text-white' : 'bg-emerald-600 text-white'
            }`}
          >
            {form.enabled ? 'بسته' : 'باز'}
          </span>
        </label>

        {/* Mode & Theme & Retry-After */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div>
            <span className="mb-1.5 block text-xs font-bold text-stone-800">نوع پاسخ و وضعیت سئو</span>
            <CustomSelect
              aria-label="نوع حالت"
              value={form.mode}
              onChange={(val) => update({ mode: val === 'coming_soon' ? 'coming_soon' : 'maintenance' })}
              options={[
                { value: 'maintenance', label: 'در حال تعمیر (HTTP 503 — حفظ رتبه گوگل)' },
                { value: 'coming_soon', label: 'به‌زودی / راه‌اندازی (HTTP 200 + noindex)' },
              ]}
            />
          </div>

          <div>
            <span className="mb-1.5 block text-xs font-bold text-stone-800">تم ظاهری صفحه</span>
            <CustomSelect
              aria-label="تم صفحه"
              value={form.theme}
              onChange={(val) => update({ theme: val === 'light' ? 'light' : 'dark' })}
              options={[
                { value: 'dark', label: 'تیره لوکس (مشکی + سرخابی)' },
                { value: 'light', label: 'روشن مینیمال (سفید + سرخابی)' },
              ]}
            />
          </div>

          <div>
            <span className="mb-1.5 block text-xs font-bold text-stone-800">زمان پیشنهادی بازگشت گوگل (Retry-After)</span>
            <CustomSelect
              aria-label="زمان Retry-After"
              value={String(form.retryAfterSeconds)}
              onChange={(val) => update({ retryAfterSeconds: Number(val) || 3600 })}
              options={[
                { value: '900', label: '۱۵ دقیقه' },
                { value: '3600', label: '۱ ساعت' },
                { value: '14400', label: '۴ ساعت' },
                { value: '43200', label: '۱۲ ساعت' },
                { value: '86400', label: '۲۴ ساعت' },
              ]}
            />
          </div>
        </div>

        {/* Title / Message / Launch Time */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-bold text-stone-800">تیتر اصلی صفحه</label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => update({ title: e.target.value })}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-stone-800">تاریخ و ساعت بازگشایی (برای تایمر معکوس)</label>
            <input
              type="datetime-local"
              dir="ltr"
              value={form.launchAt}
              onChange={(e) => update({ launchAt: e.target.value })}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 font-mono text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white"
            />
          </div>

          <div className="md:col-span-2">
            <label className="mb-1.5 block text-xs font-bold text-stone-800">متن توضیحات</label>
            <textarea
              rows={2}
              value={form.message}
              onChange={(e) => update({ message: e.target.value })}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs leading-6 outline-none focus:border-[var(--brand-primary)] focus:bg-white"
            />
          </div>
        </div>

        {/* Feature toggles */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { key: 'showTimer' as const, label: 'نمایش شمارش معکوس' },
            { key: 'showSocial' as const, label: 'دکمه‌های تماس و شبکه‌ها' },
            { key: 'showNewsletter' as const, label: 'کادر «خبرم کن» هنگام بازگشایی' },
            { key: 'allowTrackOrder' as const, label: 'باز ماندن پیگیری سفارش و درگاه' },
          ].map((item) => (
            <label
              key={item.key}
              className="flex cursor-pointer items-center gap-2 rounded-xl border border-stone-200 bg-stone-50/70 px-3 py-2.5 text-xs font-bold text-stone-800"
            >
              <input
                type="checkbox"
                checked={form[item.key]}
                onChange={(e) => update({ [item.key]: e.target.checked })}
                className="h-4 w-4 accent-[var(--brand-primary)]"
              />
              <span>{item.label}</span>
            </label>
          ))}
        </div>

        {/* Secret Preview Link */}
        <div className="space-y-2 rounded-2xl border border-stone-200 bg-stone-50/70 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs font-black text-stone-900">
              <KeyRound className="h-4 w-4 text-[var(--brand-primary)]" />
              لینک پیش‌نمایش موقت (برای همکار یا طراح بدون رمز ادمین)
            </span>
            <button
              type="button"
              onClick={() => setPreviewKey(generateRandomKey())}
              className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-[11px] font-bold text-stone-700 hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]"
            >
              <RefreshCw className="h-3 w-3" />
              <span>{previewKey ? 'ساخت کد جدید' : 'ساخت لینک پیش‌نمایش'}</span>
            </button>
          </div>
          {previewKey ? (
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                readOnly
                dir="ltr"
                value={previewUrl}
                className="h-9 min-w-0 flex-1 rounded-xl border border-stone-200 bg-white px-3 font-mono text-[11px] text-stone-700"
              />
              <button
                type="button"
                onClick={() => void handleCopyPreviewUrl()}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--brand-primary)] px-3.5 text-xs font-bold text-white hover:bg-[var(--brand-primary-hover)]"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copied ? 'کپی شد' : 'کپی لینک'}</span>
              </button>
            </div>
          ) : (
            <p className="text-[11px] text-stone-500">
              با کلیک روی «ساخت لینک پیش‌نمایش» یک لینک اختصاصی ساخته می‌شود (بعد از ساخت، حتماً «ذخیره تنظیمات» را بزنید).
            </p>
          )}
        </div>
      </section>

      {/* Live Preview */}
      <section className="space-y-3 rounded-3xl border border-stone-200/90 bg-white p-5 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 text-sm font-black text-stone-900">
            <Eye className="h-4 w-4 text-[var(--brand-primary)]" />
            پیش‌نمایش زنده صفحه (همان چیزی که کاربران می‌بینند)
          </span>
          <div className="inline-flex rounded-xl bg-stone-100 p-1 text-xs font-bold">
            <button
              type="button"
              onClick={() => setPreviewDevice('desktop')}
              className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 ${
                previewDevice === 'desktop' ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-500'
              }`}
            >
              <Monitor className="h-3.5 w-3.5" /> دسکتاپ
            </button>
            <button
              type="button"
              onClick={() => setPreviewDevice('mobile')}
              className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 ${
                previewDevice === 'mobile' ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-500'
              }`}
            >
              <Smartphone className="h-3.5 w-3.5" /> موبایل
            </button>
          </div>
        </div>
        <div className="flex justify-center overflow-hidden rounded-2xl border border-stone-200 bg-stone-100 p-2">
          <iframe
            title="پیش‌نمایش صفحه تعمیر"
            srcDoc={previewHtml}
            sandbox="allow-scripts"
            className={`h-[520px] rounded-xl border border-stone-200 bg-white transition-all ${
              previewDevice === 'mobile' ? 'w-[375px] max-w-full' : 'w-full'
            }`}
          />
        </div>
      </section>
    </div>
  );
}

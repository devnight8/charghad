'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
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
import { AdminStickySaveBar } from '@/components/admin/AdminStickySaveBar';
import {
  DEFAULT_MAINTENANCE_SETTINGS,
  renderMaintenanceHtml,
  resolveMaintenanceSettings,
  sha256Hex,
  type MaintenanceSettings,
} from '@/lib/maintenance';
import {
  formatJalaliDisplay,
  gregorianToJalali,
  isoToJalaliDateTime,
  JALALI_MONTHS,
  jalaliDateTimeToIso,
  jalaliMonthLength,
} from '@/lib/jalali';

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
  settingsStatus = 'ready',
  apiBase,
  token,
  onSaved,
}: {
  settings: Record<string, Record<string, unknown>>;
  settingsStatus?: 'loading' | 'ready' | 'error';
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
  const [assetBase, setAssetBase] = useState('https://charghadhejab.com');

  useEffect(() => {
    if (typeof window !== 'undefined' && window.location?.origin) {
      setAssetBase(window.location.origin);
    }
  }, []);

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
  const brandName =
    typeof general.brandName === 'string' && general.brandName.trim()
      ? general.brandName
      : 'حجاب‌سرای چارقد';
  const phone = typeof general.phonePrimary === 'string' ? general.phonePrimary : '';

  const socials = useMemo(() => {
    const raw = footer.socialLinks;
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((item): item is { name?: string; url?: string; isActive?: boolean } =>
        Boolean(
          item &&
            typeof item === 'object' &&
            (item as { isActive?: boolean }).isActive !== false &&
            (item as { url?: string }).url,
        ),
      )
      .map((item) => ({ label: item.name || 'شبکه اجتماعی', href: String(item.url || '') }));
  }, [footer.socialLinks]);

  const toggleSocialVisibility = (label: string) => {
    const key = label.trim().toLowerCase();
    const exists = form.hiddenSocialNames.some((n) => n.trim().toLowerCase() === key);
    update({
      hiddenSocialNames: exists
        ? form.hiddenSocialNames.filter((n) => n.trim().toLowerCase() !== key)
        : [...form.hiddenSocialNames, label],
    });
  };

  // Jalali Date & Time state derived from form.launchAt
  const jalaliDt = useMemo(() => isoToJalaliDateTime(form.launchAt), [form.launchAt]);
  const [currentJY] = useMemo(() => {
    const now = new Date();
    return gregorianToJalali(now.getFullYear(), now.getMonth() + 1, now.getDate());
  }, []);
  const yearOptions = useMemo(
    () =>
      [currentJY, currentJY + 1, currentJY + 2, currentJY + 3].map((y) => ({
        value: String(y),
        label: String(y).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]),
      })),
    [currentJY],
  );
  const monthOptions = useMemo(
    () => JALALI_MONTHS.map((name, idx) => ({ value: String(idx + 1), label: name })),
    [],
  );
  const dayOptions = useMemo(() => {
    const len = jalaliMonthLength(jalaliDt.jy, jalaliDt.jm);
    return Array.from({ length: len }, (_, i) => ({
      value: String(i + 1),
      label: (i + 1).toLocaleString('fa-IR'),
    }));
  }, [jalaliDt.jy, jalaliDt.jm]);
  const hourOptions = useMemo(
    () =>
      Array.from({ length: 24 }, (_, i) => ({
        value: String(i),
        label: String(i).padStart(2, '0').replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]),
      })),
    [],
  );
  const minuteOptions = useMemo(
    () =>
      Array.from({ length: 12 }, (_, i) => i * 5).map((m) => ({
        value: String(m),
        label: String(m).padStart(2, '0').replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]),
      })),
    [],
  );

  const setJalaliPart = (patch: Partial<typeof jalaliDt>) => {
    const next = { ...jalaliDt, ...patch };
    update({ launchAt: jalaliDateTimeToIso(next), showTimer: true });
  };

  const setRelativeLaunch = (hoursAhead: number, morning?: boolean) => {
    const d = new Date(Date.now() + hoursAhead * 3600 * 1000);
    if (morning) {
      d.setHours(9, 0, 0, 0);
    }
    const pad = (n: number) => String(n).padStart(2, '0');
    update({
      launchAt: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`,
      showTimer: true,
    });
  };

  const previewHtml = useMemo(
    () =>
      renderMaintenanceHtml({
        settings: form,
        brandName,
        phone,
        socials,
        apiBase,
        assetBase,
        isPreview: true,
      }),
    [form, brandName, phone, socials, apiBase, assetBase],
  );

  const previewUrl = previewKey
    ? `${assetBase.replace(/\/+$/, '')}/?preview=${encodeURIComponent(previewKey)}`
    : '';

  const handleSave = async () => {
    if (settingsStatus !== 'ready') {
      toast.error('تنظیمات هنوز از سرور بارگذاری نشده است؛ برای جلوگیری از بازنویسی اطلاعات صبر کنید.');
      return;
    }
    setSaving(true);
    try {
      let nextHash = form.previewKeyHash;
      const nextKey = previewKey.trim();
      nextHash = nextKey ? await sha256Hex(nextKey) : '';

      const nextMaint: MaintenanceSettings = { ...form, previewKeyHash: nextHash, previewRevision: crypto.randomUUID() };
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

      const nextPrivate = { previewKey: nextKey };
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
      <section className="space-y-5 rounded-3xl border border-stone-200/90 bg-white p-4 shadow-2xs sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-4">
          <div className="min-w-0">
            <h2 className="flex items-center gap-2 text-base font-black text-stone-900">
              <Construction className="h-5 w-5 shrink-0 text-[var(--brand-primary)]" />
              حالت تعمیر و به‌روزرسانی / صفحه به‌زودی
            </h2>
            <p className="mt-0.5 text-xs text-stone-500">
              وقتی فعال باشد، هیچ کاربری به صفحات فروشگاه دسترسی ندارد و فقط مدیر واردشده (یا دارنده لینک پیش‌نمایش) سایت را می‌بیند.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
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

        {/* Clear Animated Toggle Switch */}
        <div
          className={`flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-4 transition ${
            form.enabled ? 'border-rose-300 bg-rose-50/70' : 'border-emerald-200 bg-emerald-50/60'
          }`}
        >
          <div className="flex items-center gap-3.5">
            <button
              type="button"
              role="switch"
              aria-checked={form.enabled}
              aria-label="تغییر وضعیت بستن سایت برای کاربران عمومی"
              onClick={() => update({ enabled: !form.enabled })}
              className={`relative inline-flex h-7 w-13 shrink-0 cursor-pointer items-center rounded-full p-0.5 transition-colors ${
                form.enabled ? 'bg-rose-600' : 'bg-stone-300'
              }`}
            >
              <span
                className={`inline-block h-6 w-6 rounded-full bg-white shadow-sm transition-transform ${
                  form.enabled ? '-translate-x-6' : 'translate-x-0'
                }`}
              />
            </button>
            <div>
              <b className="block text-sm text-stone-900">
                {form.enabled
                  ? 'سایت برای کاربران عمومی بسته است (حالت تعمیر فعال)'
                  : 'سایت برای همه کاربران باز است'}
              </b>
              <span className="mt-0.5 block text-[11px] text-stone-600">
                {form.enabled
                  ? 'برای بازگشایی سایت کلید را خاموش و ذخیره کنید.'
                  : 'با روشن کردن این کلید و ذخیره، فقط مدیران واردشده صفحات سایت را می‌بینند.'}
              </span>
            </div>
          </div>
          <span
            className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-black ${
              form.enabled ? 'bg-rose-600 text-white' : 'bg-emerald-600 text-white'
            }`}
          >
            {form.enabled ? 'بسته (تعمیر)' : 'باز برای عموم'}
          </span>
        </div>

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
            <span className="mb-1.5 block text-xs font-bold text-stone-800">زمان بازگشت گوگل (Retry-After)</span>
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

        {/* Badge / Title / Message */}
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
            <label className="mb-1.5 block text-xs font-bold text-stone-800">متن نشان بالای تیتر (اختیاری)</label>
            <input
              type="text"
              value={form.badgeText}
              onChange={(e) => update({ badgeText: e.target.value })}
              placeholder={form.mode === 'coming_soon' ? 'به‌زودی رونمایی می‌شود' : 'در حال تعمیر و به‌روزرسانی'}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white"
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

        {/* Jalali Countdown Date/Time Picker */}
        <div className="space-y-3 rounded-2xl border border-stone-200 bg-stone-50/70 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="flex cursor-pointer items-center gap-2 text-xs font-black text-stone-900">
              <input
                type="checkbox"
                checked={form.showTimer}
                onChange={(e) => update({ showTimer: e.target.checked })}
                className="h-4 w-4 accent-[var(--brand-primary)]"
              />
              <Calendar className="h-4 w-4 text-[var(--brand-primary)]" />
              <span>نمایش شمارش معکوس (تاریخ شمسی)</span>
            </label>
            <div className="flex flex-wrap gap-1.5 text-[11px]">
              <button type="button" onClick={() => setRelativeLaunch(1)} className="cursor-pointer rounded-lg border border-stone-200 bg-white px-2.5 py-1 font-bold text-stone-700 hover:border-[var(--brand-primary)]">+۱ ساعت</button>
              <button type="button" onClick={() => setRelativeLaunch(6)} className="cursor-pointer rounded-lg border border-stone-200 bg-white px-2.5 py-1 font-bold text-stone-700 hover:border-[var(--brand-primary)]">+۶ ساعت</button>
              <button type="button" onClick={() => setRelativeLaunch(24, true)} className="cursor-pointer rounded-lg border border-stone-200 bg-white px-2.5 py-1 font-bold text-stone-700 hover:border-[var(--brand-primary)]">فردا صبح</button>
              <button type="button" onClick={() => setRelativeLaunch(72, true)} className="cursor-pointer rounded-lg border border-stone-200 bg-white px-2.5 py-1 font-bold text-stone-700 hover:border-[var(--brand-primary)]">+۳ روز</button>
              {form.launchAt && (
                <button type="button" onClick={() => update({ launchAt: '' })} className="cursor-pointer rounded-lg border border-rose-200 bg-white px-2.5 py-1 font-bold text-rose-600 hover:bg-rose-50">پاک کردن</button>
              )}
            </div>
          </div>

          {form.showTimer && (
            <div className="space-y-3 pt-1">
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:grid-cols-5">
                <div>
                  <span className="mb-1 block text-[11px] font-bold text-stone-600">روز</span>
                  <CustomSelect aria-label="روز شمسی" value={String(jalaliDt.jd)} onChange={(v) => setJalaliPart({ jd: Number(v) })} options={dayOptions} />
                </div>
                <div>
                  <span className="mb-1 block text-[11px] font-bold text-stone-600">ماه</span>
                  <CustomSelect aria-label="ماه شمسی" value={String(jalaliDt.jm)} onChange={(v) => setJalaliPart({ jm: Number(v) })} options={monthOptions} />
                </div>
                <div>
                  <span className="mb-1 block text-[11px] font-bold text-stone-600">سال</span>
                  <CustomSelect aria-label="سال شمسی" value={String(jalaliDt.jy)} onChange={(v) => setJalaliPart({ jy: Number(v) })} options={yearOptions} />
                </div>
                <div>
                  <span className="mb-1 block text-[11px] font-bold text-stone-600">ساعت</span>
                  <CustomSelect aria-label="ساعت" value={String(jalaliDt.hour)} onChange={(v) => setJalaliPart({ hour: Number(v) })} options={hourOptions} />
                </div>
                <div>
                  <span className="mb-1 block text-[11px] font-bold text-stone-600">دقیقه</span>
                  <CustomSelect aria-label="دقیقه" value={String(Math.floor(jalaliDt.minute / 5) * 5)} onChange={(v) => setJalaliPart({ minute: Number(v) })} options={minuteOptions} />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-stone-600">عنوان بالای شمارش معکوس</label>
                  <input
                    type="text"
                    value={form.timerHeading}
                    onChange={(e) => update({ timerHeading: e.target.value })}
                    className="h-9 w-full rounded-xl border border-stone-200 bg-white px-3 text-xs outline-none focus:border-[var(--brand-primary)]"
                  />
                </div>
                <div className="flex items-end">
                  <div className="w-full rounded-xl border border-pink-100 bg-pink-50/60 px-3 py-2 text-[11px] font-bold text-stone-800">
                    {form.launchAt ? `زمان انتخاب‌شده: ${formatJalaliDisplay(form.launchAt)}` : 'تاریخی انتخاب نشده — برای نمایش در پیش‌نمایش از دکمه‌های بالا استفاده کنید.'}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Contact & Social Buttons Customization */}
        <div className="space-y-3 rounded-2xl border border-stone-200 bg-stone-50/70 p-4">
          <div className="flex flex-wrap items-center gap-4">
            <label className="flex cursor-pointer items-center gap-2 text-xs font-black text-stone-900">
              <input
                type="checkbox"
                checked={form.showSocial}
                onChange={(e) => update({ showSocial: e.target.checked })}
                className="h-4 w-4 accent-[var(--brand-primary)]"
              />
              <span>نمایش دکمه‌های شبکه‌های اجتماعی</span>
            </label>
            <label className="flex cursor-pointer items-center gap-2 text-xs font-black text-stone-900">
              <input
                type="checkbox"
                checked={form.showPhone}
                onChange={(e) => update({ showPhone: e.target.checked })}
                className="h-4 w-4 accent-[var(--brand-primary)]"
              />
              <span>نمایش دکمه تماس تلفنی</span>
            </label>
          </div>
          {form.showSocial && socials.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {socials.map((s) => {
                const hidden = form.hiddenSocialNames.some(
                  (n) => n.trim().toLowerCase() === s.label.trim().toLowerCase(),
                );
                return (
                  <button
                    key={s.label}
                    type="button"
                    onClick={() => toggleSocialVisibility(s.label)}
                    className={`cursor-pointer rounded-xl border px-3 py-1.5 text-[11px] font-bold transition ${
                      hidden
                        ? 'border-stone-200 bg-white text-stone-400 line-through'
                        : 'border-pink-200 bg-pink-50 text-[var(--brand-primary)]'
                    }`}
                  >
                    {hidden ? 'مخفی: ' : '✓ '}
                    {s.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Newsletter / Notify-Me Box Customization */}
        <div className="space-y-3 rounded-2xl border border-stone-200 bg-stone-50/70 p-4">
          <label className="flex cursor-pointer items-center gap-2 text-xs font-black text-stone-900">
            <input
              type="checkbox"
              checked={form.showNewsletter}
              onChange={(e) => update({ showNewsletter: e.target.checked })}
              className="h-4 w-4 accent-[var(--brand-primary)]"
            />
            <span>نمایش کادر «خبرم کن» هنگام بازگشایی</span>
          </label>
          {form.showNewsletter && (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              <div>
                <label className="mb-1 block text-[11px] font-bold text-stone-600">متن راهنمای کادر</label>
                <input
                  type="text"
                  value={form.newsletterPlaceholder}
                  onChange={(e) => update({ newsletterPlaceholder: e.target.value })}
                  className="h-9 w-full rounded-xl border border-stone-200 bg-white px-3 text-xs outline-none focus:border-[var(--brand-primary)]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-stone-600">متن دکمه</label>
                <input
                  type="text"
                  value={form.newsletterButtonText}
                  onChange={(e) => update({ newsletterButtonText: e.target.value })}
                  className="h-9 w-full rounded-xl border border-stone-200 bg-white px-3 text-xs outline-none focus:border-[var(--brand-primary)]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-stone-600">پیام موفقیت پس از ثبت</label>
                <input
                  type="text"
                  value={form.newsletterSuccessText}
                  onChange={(e) => update({ newsletterSuccessText: e.target.value })}
                  className="h-9 w-full rounded-xl border border-stone-200 bg-white px-3 text-xs outline-none focus:border-[var(--brand-primary)]"
                />
              </div>
            </div>
          )}
        </div>

        {/* Footer Access Links Customization */}
        <div className="grid grid-cols-1 gap-3 rounded-2xl border border-stone-200 bg-stone-50/70 p-4 md:grid-cols-3">
          <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-stone-800">
            <input
              type="checkbox"
              checked={form.allowTrackOrder}
              onChange={(e) => update({ allowTrackOrder: e.target.checked })}
              className="h-4 w-4 accent-[var(--brand-primary)]"
            />
            <span>باز ماندن پیگیری سفارش و درگاه</span>
          </label>
          {form.allowTrackOrder ? (
            <div>
              <input
                type="text"
                value={form.trackOrderLabel}
                onChange={(e) => update({ trackOrderLabel: e.target.value })}
                placeholder="عنوان لینک پیگیری سفارش"
                className="h-9 w-full rounded-xl border border-stone-200 bg-white px-3 text-xs outline-none focus:border-[var(--brand-primary)]"
              />
            </div>
          ) : null}
          <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-stone-800">
            <input
              type="checkbox"
              checked={form.showAdminLink}
              onChange={(e) => update({ showAdminLink: e.target.checked })}
              className="h-4 w-4 accent-[var(--brand-primary)]"
            />
            <span>نمایش لینک «ورود مدیر فروشگاه»</span>
          </label>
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
            className={`h-[640px] rounded-xl border border-stone-200 bg-white transition-all ${
              previewDevice === 'mobile' ? 'w-[375px] max-w-full' : 'w-full'
            }`}
          />
        </div>
      </section>

      <AdminStickySaveBar
        saving={saving}
        label="ذخیره تنظیمات حالت تعمیر"
        onSave={() => void handleSave()}
      />
    </div>
  );
}

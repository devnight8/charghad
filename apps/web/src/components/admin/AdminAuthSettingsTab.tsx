'use client';

import { useEffect, useState } from 'react';
import { AdminStickySaveBar } from '@/components/admin/AdminStickySaveBar';
import {
  AlertTriangle,
  ArrowRightLeft,
  Crown,
  KeyRound,
  Loader2,
  MessageSquare,
  Monitor,
  RotateCcw,
  Ruler,
  Save,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  AuthSettings,
  DEFAULT_AUTH_SETTINGS,
  DefaultAuthMethod,
  resolveAuthSettings,
} from '@/lib/auth-settings';

interface Props {
  settings: Record<string, unknown>;
  apiBase: string;
  token: string;
  isAdmin?: boolean;
  onRefresh: () => void;
  onOpenUxSettings?: () => void;
  onOpenSmsSettings?: () => void;
}

function ToggleRow({
  checked,
  onChange,
  label,
  hint,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  hint?: string;
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl border border-stone-200/80 bg-stone-50/60 px-4 py-3 transition hover:border-stone-300">
      <div className="space-y-0.5">
        <div className="text-xs font-bold text-stone-900">{label}</div>
        {hint && <div className="text-[11px] leading-5 text-stone-500">{hint}</div>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors ${
          checked ? 'bg-[var(--brand-primary)]' : 'bg-stone-300'
        }`}
      >
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${
            checked ? 'right-0.5' : 'left-0.5'
          }`}
        />
      </button>
    </label>
  );
}

export function AdminAuthSettingsTab({
  settings,
  settingsStatus = 'ready',
  apiBase,
  token,
  isAdmin = true,
  onRefresh,
  onOpenUxSettings,
  onOpenSmsSettings,
}: Props & { settingsStatus?: 'loading' | 'ready' | 'error' }) {
  const [form, setForm] = useState<AuthSettings>(() => resolveAuthSettings(settings?.authSettings));
  const [presetsText, setPresetsText] = useState(() =>
    resolveAuthSettings(settings?.authSettings).welcomeHeightPresets.join(', '),
  );
  const [previewMode, setPreviewMode] = useState<'desktop' | 'mobile' | 'welcome'>('desktop');
  const [saving, setSaving] = useState(false);

  // Always sync async-loaded settings so ?tab=auth-settings reloads never render blanks or wipe saved values
  useEffect(() => {
    const resolved = resolveAuthSettings(settings?.authSettings);
    setForm(resolved);
    setPresetsText(resolved.welcomeHeightPresets.join(', '));
  }, [settings?.authSettings]);

  const smsRaw =
    settings?.sms && typeof settings.sms === 'object' && !Array.isArray(settings.sms)
      ? (settings.sms as Record<string, unknown>)
      : null;
  const smsLikelyOffline = smsRaw ? smsRaw.enabled === false : false;

  const setMethodToggle = (key: 'otpEnabled' | 'passwordEnabled', next: boolean) => {
    const otherKey = key === 'otpEnabled' ? 'passwordEnabled' : 'otpEnabled';
    if (!next && !form[otherKey]) {
      toast.error('حداقل یکی از روش‌های ورود (کد پیامکی یا رمز عبور) باید فعال بماند تا حساب‌ها قفل نشوند.');
      return;
    }
    setForm((prev) => {
      const updated = { ...prev, [key]: next };
      if (!updated.otpEnabled && updated.defaultMethod === 'otp') {
        updated.defaultMethod = 'password';
      }
      if (!updated.passwordEnabled && updated.defaultMethod === 'password') {
        updated.defaultMethod = 'otp';
      }
      return updated;
    });
  };

  const resetSection = (section: 'methods' | 'security' | 'copy' | 'welcome') => {
    const d = DEFAULT_AUTH_SETTINGS;
    if (section === 'methods') {
      setForm((prev) => ({
        ...prev,
        otpEnabled: d.otpEnabled,
        passwordEnabled: d.passwordEnabled,
        defaultMethod: d.defaultMethod,
        showForgotPasswordLink: d.showForgotPasswordLink,
      }));
    } else if (section === 'security') {
      setForm((prev) => ({
        ...prev,
        otpResendSeconds: d.otpResendSeconds,
        otpExpiresSeconds: d.otpExpiresSeconds,
        webOtpEnabled: d.webOtpEnabled,
        minPasswordLength: d.minPasswordLength,
        showPasswordStrength: d.showPasswordStrength,
      }));
    } else if (section === 'copy') {
      setForm((prev) => ({
        ...prev,
        formTitle: d.formTitle,
        formSubtitle: d.formSubtitle,
        phonePlaceholder: d.phonePlaceholder,
        trustNote: d.trustNote,
        termsLabel: d.termsLabel,
        termsHref: d.termsHref,
        showBrandPanelOnMobile: d.showBrandPanelOnMobile,
        brandBadge: d.brandBadge,
        brandTitle: d.brandTitle,
        brandDescription: d.brandDescription,
        brandBullet1: d.brandBullet1,
        brandBullet2: d.brandBullet2,
      }));
    } else {
      setForm((prev) => ({
        ...prev,
        welcomeCardEnabled: d.welcomeCardEnabled,
        welcomeAskName: d.welcomeAskName,
        welcomeAskHeight: d.welcomeAskHeight,
        welcomeTitle: d.welcomeTitle,
        welcomeDescription: d.welcomeDescription,
        welcomeHeightPresets: d.welcomeHeightPresets,
      }));
      setPresetsText(d.welcomeHeightPresets.join(', '));
    }
    toast.success('این بخش به مقدار پیش‌فرض برگشت. برای ثبت نهایی، دکمه ذخیره را بزنید.');
  };

  const parsePresets = (text: string): number[] => {
    const nums = text
      .replace(/[۰-۹٠-٩]/g, (d) => String(d.charCodeAt(0) % 16))
      .split(/[,،\s]+/)
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isFinite(n) && n >= 135 && n <= 205)
      .map((n) => Math.round(n));
    const unique = Array.from(new Set(nums)).sort((a, b) => a - b).slice(0, 6);
    return unique.length > 0 ? unique : DEFAULT_AUTH_SETTINGS.welcomeHeightPresets;
  };

  const handleSave = async () => {
    if (!isAdmin) {
      toast.error('فقط مدیر اصلی می‌تواند تنظیمات ورود و ثبت‌نام را تغییر دهد.');
      return;
    }
    if (settingsStatus !== 'ready') {
      toast.error('تنظیمات ورود هنوز از سرور بارگذاری نشده است؛ لطفاً چند لحظه صبر کنید.');
      return;
    }
    const payload = resolveAuthSettings({
      ...form,
      welcomeHeightPresets: parsePresets(presetsText),
    });
    setSaving(true);
    try {
      const res = await fetch(`${apiBase}/admin/settings`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ key: 'authSettings', value: payload }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.message || 'ذخیره تنظیمات ورود انجام نشد.');
        return;
      }
      setForm(payload);
      setPresetsText(payload.welcomeHeightPresets.join(', '));
      toast.success('تنظیمات ورود و ثبت‌نام ذخیره و در کل سایت اعمال شد.');
      window.dispatchEvent(new Event('site-config:refresh'));
      onRefresh();
    } catch {
      toast.error('خطا در ارتباط با سرور.');
    } finally {
      setSaving(false);
    }
  };

  const parsedPresets = parsePresets(presetsText);

  return (
    <div className="space-y-6">
      {/* Header Save Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs">
        <div>
          <h2 className="text-base font-black text-stone-900">تنظیمات ورود، ثبت‌نام و خوشامدگویی</h2>
          <p className="mt-0.5 text-xs text-stone-500">
            تمام روش‌ها، تایمرها، قوانین و متن‌های صفحه ورود بدون نیاز به تغییر کد از اینجا کنترل می‌شوند.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {onOpenUxSettings && (
            <button
              type="button"
              onClick={onOpenUxSettings}
              className="cursor-pointer rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs font-bold text-stone-700 transition hover:border-stone-300 hover:bg-stone-100"
            >
              حالت ورود در تسویه‌حساب (UX)
            </button>
          )}
          <button
            type="button"
            disabled={saving || !isAdmin}
            onClick={() => void handleSave()}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-gradient-to-l from-[var(--brand-primary)] to-[var(--brand-primary-hover)] px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            <span>{saving ? 'در حال ذخیره…' : 'ذخیره تنظیمات'}</span>
          </button>
        </div>
      </div>

      {/* SMS warning when OTP enabled but SMS disabled */}
      {form.otpEnabled && smsLikelyOffline && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
          <div className="flex items-center gap-2 font-bold">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>ورود با کد پیامکی فعال است، ولی پنل پیامک در تنظیمات غیرفعال به‌نظر می‌رسد!</span>
          </div>
          {onOpenSmsSettings && (
            <button
              type="button"
              onClick={onOpenSmsSettings}
              className="cursor-pointer rounded-lg bg-white px-3 py-1.5 font-bold text-amber-900 shadow-2xs ring-1 ring-amber-200 hover:bg-amber-100"
            >
              بررسی پنل پیامک
            </button>
          )}
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
        {/* Form Sections */}
        <div className="space-y-5">
          {/* 1. Methods & Default */}
          <section className="space-y-4 rounded-2xl border border-stone-200 bg-white p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-pink-50 text-[var(--brand-primary)]">
                  <KeyRound className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="text-sm font-black text-stone-900">۱. روش‌های ورود و حالت پیش‌فرض</h3>
                  <p className="text-[11px] text-stone-500">قفل ایمنی فعال است تا هر دو روش هم‌زمان خاموش نشوند.</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => resetSection('methods')}
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold text-stone-500 hover:bg-stone-100 hover:text-stone-800"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>پیش‌فرض</span>
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <ToggleRow
                checked={form.otpEnabled}
                onChange={(v) => setMethodToggle('otpEnabled', v)}
                label="ورود با کد پیامکی (OTP)"
                hint="سریع‌ترین روش برای مشتری‌های موبایل"
              />
              <ToggleRow
                checked={form.passwordEnabled}
                onChange={(v) => setMethodToggle('passwordEnabled', v)}
                label="ورود و ثبت‌نام با رمز عبور"
                hint="همراه پشتیبان برای ورود بدون پیامک"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-bold text-stone-700">روش پیش‌فرض هنگام بازشدن فرم</label>
                <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-stone-100 p-1">
                  {(
                    [
                      { id: 'otp', label: 'کد پیامکی', disabled: !form.otpEnabled },
                      { id: 'password', label: 'رمز عبور', disabled: !form.passwordEnabled },
                    ] as Array<{ id: DefaultAuthMethod; label: string; disabled: boolean }>
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={opt.disabled}
                      onClick={() => setForm((prev) => ({ ...prev, defaultMethod: opt.id }))}
                      className={`cursor-pointer rounded-lg py-2 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-40 ${
                        form.defaultMethod === opt.id
                          ? 'bg-white text-stone-900 shadow-xs'
                          : 'text-stone-500 hover:text-stone-800'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-end">
                <div className="w-full">
                  <ToggleRow
                    checked={form.showForgotPasswordLink}
                    onChange={(v) => setForm((prev) => ({ ...prev, showForgotPasswordLink: v }))}
                    label="لینک «فراموشی رمز / ورود با کد پیامکی»"
                    hint="فقط زمانی که هر دو روش فعال باشند نمایش داده می‌شود"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* 2. Security & OTP */}
          <section className="space-y-4 rounded-2xl border border-stone-200 bg-white p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  <ShieldCheck className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="text-sm font-black text-stone-900">۲. امنیت، تایمر OTP و رمز عبور</h3>
                  <p className="text-[11px] text-stone-500">در سرور (`v2.3.2`) هم دقیقاً همین مقادیر اعمال می‌شوند.</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => resetSection('security')}
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold text-stone-500 hover:bg-stone-100 hover:text-stone-800"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>پیش‌فرض</span>
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label htmlFor="auth-resend" className="mb-1.5 block text-xs font-bold text-stone-700">
                  تایمر ارسال مجدد (ثانیه)
                </label>
                <input
                  id="auth-resend"
                  type="number"
                  min={30}
                  max={180}
                  value={form.otpResendSeconds}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      otpResendSeconds: Math.min(180, Math.max(30, Number(e.target.value) || 60)),
                    }))
                  }
                  className="h-10 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 text-center text-sm font-bold text-stone-900 outline-none focus:border-[var(--brand-primary)] focus:bg-white"
                />
                <span className="mt-1 block text-[10px] text-stone-400">بازه مجاز: ۳۰ تا ۱۸۰</span>
              </div>

              <div>
                <label htmlFor="auth-expires" className="mb-1.5 block text-xs font-bold text-stone-700">
                  اعتبار کد OTP (ثانیه)
                </label>
                <input
                  id="auth-expires"
                  type="number"
                  min={60}
                  max={600}
                  value={form.otpExpiresSeconds}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      otpExpiresSeconds: Math.min(600, Math.max(60, Number(e.target.value) || 120)),
                    }))
                  }
                  className="h-10 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 text-center text-sm font-bold text-stone-900 outline-none focus:border-[var(--brand-primary)] focus:bg-white"
                />
                <span className="mt-1 block text-[10px] text-stone-400">بازه مجاز: ۶۰ تا ۶۰۰</span>
              </div>

              <div>
                <label htmlFor="auth-minpwd" className="mb-1.5 block text-xs font-bold text-stone-700">
                  حداقل طول رمز عبور
                </label>
                <input
                  id="auth-minpwd"
                  type="number"
                  min={6}
                  max={16}
                  value={form.minPasswordLength}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      minPasswordLength: Math.min(16, Math.max(6, Number(e.target.value) || 8)),
                    }))
                  }
                  className="h-10 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 text-center text-sm font-bold text-stone-900 outline-none focus:border-[var(--brand-primary)] focus:bg-white"
                />
                <span className="mt-1 block text-[10px] text-stone-400">بازه مجاز: ۶ تا ۱۶ کاراکتر</span>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <ToggleRow
                checked={form.webOtpEnabled}
                onChange={(v) => setForm((prev) => ({ ...prev, webOtpEnabled: v }))}
                label="خواندن خودکار پیامک (WebOTP)"
                hint="تکمیل خودکار کد ۶ رقمی در مرورگر کروم اندروید"
              />
              <ToggleRow
                checked={form.showPasswordStrength}
                onChange={(v) => setForm((prev) => ({ ...prev, showPasswordStrength: v }))}
                label="نمایش نوار قدرت رمز عبور"
                hint="نمایش وضعیت ضعیف / متوسط / قوی حین ثبت‌نام"
              />
            </div>
          </section>

          {/* 3. Copy, Branding & Legal */}
          <section className="space-y-4 rounded-2xl border border-stone-200 bg-white p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                  <Sparkles className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="text-sm font-black text-stone-900">۳. متن‌ها، ظاهر کادر باشگاه و قوانین</h3>
                  <p className="text-[11px] text-stone-500">تغییرات همان لحظه در پیش‌نمایش سمت چپ دیده می‌شوند.</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => resetSection('copy')}
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold text-stone-500 hover:bg-stone-100 hover:text-stone-800"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>پیش‌فرض</span>
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-stone-700">عنوان فرم ورود</label>
                <input
                  type="text"
                  value={form.formTitle}
                  onChange={(e) => setForm((prev) => ({ ...prev, formTitle: e.target.value }))}
                  className="h-10 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 text-xs text-stone-900 outline-none focus:border-[var(--brand-primary)] focus:bg-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-stone-700">نمونه شماره موبایل (Placeholder)</label>
                <input
                  type="text"
                  dir="ltr"
                  value={form.phonePlaceholder}
                  onChange={(e) => setForm((prev) => ({ ...prev, phonePlaceholder: e.target.value }))}
                  className="h-10 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 text-center text-xs font-bold tracking-wider text-stone-900 outline-none focus:border-[var(--brand-primary)] focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-stone-700">توضیح کوتاه زیر عنوان</label>
              <input
                type="text"
                value={form.formSubtitle}
                onChange={(e) => setForm((prev) => ({ ...prev, formSubtitle: e.target.value }))}
                className="h-10 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 text-xs text-stone-900 outline-none focus:border-[var(--brand-primary)] focus:bg-white"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="sm:col-span-3">
                <label className="mb-1 block text-xs font-bold text-stone-700">متن اعتماد زیر فرم (قبل از لینک قوانین)</label>
                <input
                  type="text"
                  value={form.trustNote}
                  onChange={(e) => setForm((prev) => ({ ...prev, trustNote: e.target.value }))}
                  className="h-10 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 text-xs text-stone-900 outline-none focus:border-[var(--brand-primary)] focus:bg-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-stone-700">عنوان لینک قوانین</label>
                <input
                  type="text"
                  value={form.termsLabel}
                  onChange={(e) => setForm((prev) => ({ ...prev, termsLabel: e.target.value }))}
                  className="h-10 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 text-xs text-stone-900 outline-none focus:border-[var(--brand-primary)] focus:bg-white"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold text-stone-700">آدرس صفحه قوانین</label>
                <input
                  type="text"
                  dir="ltr"
                  placeholder="/refund-returns"
                  value={form.termsHref}
                  onChange={(e) => setForm((prev) => ({ ...prev, termsHref: e.target.value }))}
                  className="h-10 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 text-xs text-stone-900 outline-none focus:border-[var(--brand-primary)] focus:bg-white"
                />
              </div>
            </div>

            <div className="border-t border-stone-100 pt-4 space-y-3">
              <ToggleRow
                checked={form.showBrandPanelOnMobile}
                onChange={(v) => setForm((prev) => ({ ...prev, showBrandPanelOnMobile: v }))}
                label="نمایش کادر مشکی باشگاه مشتریان روی موبایل"
                hint="در صورت خاموش بودن، روی موبایل فقط فرم سریع ورود نمایش داده می‌شود"
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-stone-700">برچسب بالای کادر مشکی</label>
                  <input
                    type="text"
                    value={form.brandBadge}
                    onChange={(e) => setForm((prev) => ({ ...prev, brandBadge: e.target.value }))}
                    className="h-10 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 text-xs text-stone-900 outline-none focus:border-[var(--brand-primary)] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-stone-700">عنوان کادر مشکی</label>
                  <input
                    type="text"
                    value={form.brandTitle}
                    onChange={(e) => setForm((prev) => ({ ...prev, brandTitle: e.target.value }))}
                    className="h-10 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 text-xs text-stone-900 outline-none focus:border-[var(--brand-primary)] focus:bg-white"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-stone-700">توضیح کادر مشکی</label>
                <textarea
                  rows={2}
                  value={form.brandDescription}
                  onChange={(e) => setForm((prev) => ({ ...prev, brandDescription: e.target.value }))}
                  className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs text-stone-900 outline-none focus:border-[var(--brand-primary)] focus:bg-white"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-stone-700">مزیت اول</label>
                  <input
                    type="text"
                    value={form.brandBullet1}
                    onChange={(e) => setForm((prev) => ({ ...prev, brandBullet1: e.target.value }))}
                    className="h-10 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 text-xs text-stone-900 outline-none focus:border-[var(--brand-primary)] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-stone-700">مزیت دوم</label>
                  <input
                    type="text"
                    value={form.brandBullet2}
                    onChange={(e) => setForm((prev) => ({ ...prev, brandBullet2: e.target.value }))}
                    className="h-10 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 text-xs text-stone-900 outline-none focus:border-[var(--brand-primary)] focus:bg-white"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* 4. First-Login Welcome Card */}
          <section className="space-y-4 rounded-2xl border border-stone-200 bg-white p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-purple-50 text-purple-600">
                  <Ruler className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="text-sm font-black text-stone-900">۴. کارت خوشامدگویی اولین ورود</h3>
                  <p className="text-[11px] text-stone-500">اگر نام یا قد مشتری خالی باشد، بالای حساب کاربری نمایش داده می‌شود.</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => resetSection('welcome')}
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold text-stone-500 hover:bg-stone-100 hover:text-stone-800"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>پیش‌فرض</span>
              </button>
            </div>

            <ToggleRow
              checked={form.welcomeCardEnabled}
              onChange={(v) => setForm((prev) => ({ ...prev, welcomeCardEnabled: v }))}
              label="نمایش کارت خوشامدگویی پس از اولین ورود"
              hint="قابل رد کردن توسط کاربر (ذخیره در مرورگر)"
            />

            <div className="grid gap-3 sm:grid-cols-2">
              <ToggleRow
                checked={form.welcomeAskName}
                onChange={(v) => setForm((prev) => ({ ...prev, welcomeAskName: v }))}
                label="درخواست نام کاربر"
              />
              <ToggleRow
                checked={form.welcomeAskHeight}
                onChange={(v) => setForm((prev) => ({ ...prev, welcomeAskHeight: v }))}
                label="درخواست قد و پیشنهاد سایز"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-stone-700">عنوان کارت</label>
                <input
                  type="text"
                  value={form.welcomeTitle}
                  onChange={(e) => setForm((prev) => ({ ...prev, welcomeTitle: e.target.value }))}
                  className="h-10 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 text-xs text-stone-900 outline-none focus:border-[var(--brand-primary)] focus:bg-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-stone-700">دکمه‌های سریع قد (با ویرگول)</label>
                <input
                  type="text"
                  dir="ltr"
                  placeholder="155, 160, 165, 170"
                  value={presetsText}
                  onChange={(e) => setPresetsText(e.target.value)}
                  className="h-10 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 text-center text-xs font-bold text-stone-900 outline-none focus:border-[var(--brand-primary)] focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-stone-700">توضیح کارت خوشامدگویی</label>
              <input
                type="text"
                value={form.welcomeDescription}
                onChange={(e) => setForm((prev) => ({ ...prev, welcomeDescription: e.target.value }))}
                className="h-10 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 text-xs text-stone-900 outline-none focus:border-[var(--brand-primary)] focus:bg-white"
              />
            </div>
          </section>
        </div>

        {/* Sticky Live Preview */}
        <aside className="xl:sticky xl:top-24 xl:self-start">
          <div className="space-y-3 rounded-2xl border border-stone-200 bg-stone-50 p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-black text-stone-800">پیش‌نمایش زنده</span>
              <div className="flex items-center gap-1 rounded-xl bg-white p-1 ring-1 ring-stone-200">
                <button
                  type="button"
                  onClick={() => setPreviewMode('desktop')}
                  className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-bold ${
                    previewMode === 'desktop' ? 'bg-[#1C1917] text-white' : 'text-stone-500'
                  }`}
                >
                  <Monitor className="h-3 w-3" /> فرم
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMode('mobile')}
                  className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-bold ${
                    previewMode === 'mobile' ? 'bg-[#1C1917] text-white' : 'text-stone-500'
                  }`}
                >
                  <Smartphone className="h-3 w-3" /> موبایل
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMode('welcome')}
                  className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-bold ${
                    previewMode === 'welcome' ? 'bg-[#1C1917] text-white' : 'text-stone-500'
                  }`}
                >
                  <Sparkles className="h-3 w-3" /> کارت
                </button>
              </div>
            </div>

            {previewMode === 'welcome' ? (
              <div className="rounded-2xl border border-pink-200/80 bg-gradient-to-l from-pink-50 via-white to-amber-50/70 p-4">
                {!form.welcomeCardEnabled ? (
                  <p className="py-8 text-center text-xs font-bold text-stone-400">کارت خوشامدگویی غیرفعال است.</p>
                ) : (
                  <div className="space-y-3">
                    <span className="inline-flex items-center gap-1 rounded-full bg-[var(--brand-primary)]/10 px-2.5 py-0.5 text-[10px] font-bold text-[var(--brand-primary)]">
                      <Sparkles className="h-3 w-3" /> خوش آمدید به حجاب‌سرای چارقد
                    </span>
                    <div className="text-sm font-black text-stone-900">{form.welcomeTitle}</div>
                    <p className="text-[11px] leading-5 text-stone-600">{form.welcomeDescription}</p>
                    <div className="space-y-2 pt-1">
                      {form.welcomeAskName && (
                        <div className="h-9 rounded-lg border border-stone-200 bg-white px-3 text-[11px] leading-9 text-stone-400">
                          نام شما (اختیاری)
                        </div>
                      )}
                      {form.welcomeAskHeight && (
                        <div className="space-y-1.5">
                          <div className="flex h-9 items-center justify-center rounded-lg border border-stone-200 bg-white text-xs font-bold text-stone-400">
                            قد شما (سانتی‌متر)
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {parsedPresets.map((h) => (
                              <span
                                key={h}
                                className="rounded-md bg-white px-2 py-0.5 text-[10px] font-bold text-stone-600 ring-1 ring-stone-200"
                              >
                                {h.toLocaleString('fa-IR')}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div
                className={`overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm ${
                  previewMode === 'mobile' ? 'mx-auto max-w-[300px]' : ''
                }`}
              >
                {/* Form preview */}
                <div className="space-y-3 p-4">
                  <div>
                    <div className="text-sm font-black text-stone-900">{form.formTitle}</div>
                    <div className="mt-0.5 text-[10px] leading-4 text-stone-500">{form.formSubtitle}</div>
                  </div>

                  {form.otpEnabled && form.passwordEnabled && (
                    <div className="grid grid-cols-2 gap-1 rounded-xl bg-stone-100 p-0.5 text-[10px] font-bold">
                      <div
                        className={`flex items-center justify-center gap-1 rounded-lg py-1.5 ${
                          form.defaultMethod === 'otp' ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-400'
                        }`}
                      >
                        <MessageSquare className="h-3 w-3" /> کد پیامکی
                      </div>
                      <div
                        className={`flex items-center justify-center gap-1 rounded-lg py-1.5 ${
                          form.defaultMethod === 'password' ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-400'
                        }`}
                      >
                        <KeyRound className="h-3 w-3" /> رمز عبور
                      </div>
                    </div>
                  )}

                  <div className="space-y-1">
                    <div className="text-[10px] font-bold text-stone-700">شماره موبایل</div>
                    <div
                      dir="ltr"
                      className="rounded-xl border border-stone-200 bg-stone-50 py-2 text-center text-xs font-black tracking-widest text-stone-400"
                    >
                      {form.phonePlaceholder}
                    </div>
                  </div>

                  {form.defaultMethod === 'password' && form.passwordEnabled && (
                    <div className="space-y-1">
                      <div className="text-[10px] font-bold text-stone-700">رمز عبور</div>
                      <div className="rounded-xl border border-stone-200 bg-stone-50 py-2 text-center text-xs text-stone-300">
                        ••••••••
                      </div>
                      {form.showForgotPasswordLink && form.otpEnabled && (
                        <div className="pt-0.5 text-center text-[10px] font-bold text-stone-400">
                          رمز را فراموش کرده‌ام · ورود با کد پیامکی
                        </div>
                      )}
                    </div>
                  )}

                  <div className="rounded-xl bg-gradient-to-l from-[var(--brand-primary)] to-[var(--brand-primary-hover)] py-2 text-center text-[11px] font-bold text-white">
                    {form.defaultMethod === 'password' ? 'ورود با رمز عبور' : 'دریافت کد تایید پیامکی'}
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-1 text-[9px] text-stone-400">
                    <span>ارسال مجدد: {form.otpResendSeconds.toLocaleString('fa-IR')}ث</span>
                    <span>·</span>
                    <span>اعتبار کد: {form.otpExpiresSeconds.toLocaleString('fa-IR')}ث</span>
                    <span>·</span>
                    <span>حداقل رمز: {form.minPasswordLength.toLocaleString('fa-IR')}</span>
                  </div>

                  {(form.trustNote || form.termsLabel) && (
                    <p className="border-t border-stone-100 pt-2.5 text-center text-[9px] leading-4 text-stone-400">
                      {form.trustNote}{' '}
                      {form.termsLabel && <span className="font-bold text-stone-600 underline">{form.termsLabel}</span>}
                    </p>
                  )}
                </div>

                {/* Brand panel preview */}
                {(previewMode === 'desktop' || form.showBrandPanelOnMobile) && (
                  <div className="space-y-2 bg-gradient-to-br from-[#1C1917] via-[#27201d] to-[#141210] p-4 text-white">
                    {form.brandBadge && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[9px] font-bold text-amber-300">
                        <Crown className="h-2.5 w-2.5" /> {form.brandBadge}
                      </span>
                    )}
                    <div className="text-xs font-black">{form.brandTitle}</div>
                    {form.brandDescription && (
                      <p className="text-[9px] leading-4 text-stone-300">{form.brandDescription}</p>
                    )}
                    <div className="space-y-1 pt-1 text-[9px] text-stone-200">
                      {form.brandBullet1 && (
                        <div className="flex items-center gap-1.5 rounded-lg bg-white/5 px-2.5 py-1.5">
                          <Sparkles className="h-3 w-3 shrink-0 text-[#ff5ca8]" />
                          <span>{form.brandBullet1}</span>
                        </div>
                      )}
                      {form.brandBullet2 && (
                        <div className="flex items-center gap-1.5 rounded-lg bg-white/5 px-2.5 py-1.5">
                          <ArrowRightLeft className="h-3 w-3 shrink-0 text-amber-300" />
                          <span>{form.brandBullet2}</span>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </aside>
      </div>

      <AdminStickySaveBar
        saving={saving}
        disabled={!isAdmin}
        label="ذخیره تنظیمات ورود و ثبت‌نام"
        onSave={() => void handleSave()}
      />
    </div>
  );
}

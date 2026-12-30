'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Check, Palette, RotateCcw, Save, Type } from 'lucide-react';
import { toast } from 'sonner';
import {
  applyThemeCssVars,
  DEFAULT_THEME_SETTINGS,
  resolveFontStack,
  type SiteFontFamily,
  type ThemeSettings,
} from '@/context/SiteConfigContext';

const FONT_OPTIONS: Array<{
  id: SiteFontFamily;
  label: string;
  subtitle: string;
  sampleFont: string;
}> = [
  { id: 'iransansx', label: 'IRANSansX (اعداد فارسی)', subtitle: 'لوکال و سریع — پیش‌فرض چارقد', sampleFont: "'IRANSansX', Tahoma, sans-serif" },
  { id: 'vazirmatn', label: 'وزیرمتن (Vazirmatn)', subtitle: 'استاندارد وب فارسی (گوگل‌فونت)', sampleFont: "'Vazirmatn', 'IRANSansX', Tahoma, sans-serif" },
  { id: 'noto', label: 'Noto Sans Arabic', subtitle: 'خوانا و مینیمال (گوگل‌فونت)', sampleFont: "'Noto Sans Arabic', 'IRANSansX', Tahoma, sans-serif" },
  { id: 'readex', label: 'Readex Pro', subtitle: 'مدرن و هندسی (گوگل‌فونت)', sampleFont: "'Readex Pro', 'IRANSansX', Tahoma, sans-serif" },
  { id: 'tahoma', label: 'Tahoma / سیستمی', subtitle: 'بدون دانلود فونت اضافی', sampleFont: 'Tahoma, Arial, sans-serif' },
  { id: 'custom', label: 'فونت دلخواه (.woff2)', subtitle: 'آدرس فونت مثل پیدا، یکان‌بخ یا دانا', sampleFont: "'IRANSansX', Tahoma, sans-serif" },
];

const FONT_SIZE_FIELDS: Array<{
  key: 'fontSizeBody' | 'fontSizeH1' | 'fontSizeH2' | 'fontSizeMenu' | 'fontSizeButton' | 'fontSizeProductTitle' | 'fontSizePrice' | 'fontSizeFooter';
  label: string;
  min: number;
  max: number;
}> = [
  { key: 'fontSizeBody', label: 'متن اصلی و توضیحات', min: 11, max: 20 },
  { key: 'fontSizeH1', label: 'تیتر اصلی (H1)', min: 18, max: 44 },
  { key: 'fontSizeH2', label: 'تیتر بخش‌ها (H2/H3)', min: 15, max: 34 },
  { key: 'fontSizeMenu', label: 'منو و سربرگ', min: 11, max: 18 },
  { key: 'fontSizeButton', label: 'دکمه‌ها', min: 11, max: 18 },
  { key: 'fontSizeProductTitle', label: 'عنوان محصول', min: 11, max: 20 },
  { key: 'fontSizePrice', label: 'قیمت محصول', min: 12, max: 24 },
  { key: 'fontSizeFooter', label: 'فوتر', min: 10, max: 18 },
];

interface ThemePreset {
  id: string;
  name: string;
  description: string;
  colors: Pick<ThemeSettings, 'primary' | 'primaryHover' | 'secondary' | 'surface'>;
}

const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'charghad-pink',
    name: 'صورتی چارقد (پیش‌فرض)',
    description: 'رنگ اصلی و شناخته‌شده برند چارقد',
    colors: {
      primary: '#e4097f',
      primaryHover: '#c5076d',
      secondary: '#1c1917',
      surface: '#f7f7f7',
    },
  },
  {
    id: 'luxury-burgundy',
    name: 'زرشکی لوکس',
    description: 'موقر و شیک برای کالکشن مجلسی',
    colors: {
      primary: '#9f1239',
      primaryHover: '#881337',
      secondary: '#1c1917',
      surface: '#fafaf9',
    },
  },
  {
    id: 'emerald-modest',
    name: 'سبز زمردی',
    description: 'آرام، اصیل و چشم‌نواز',
    colors: {
      primary: '#047857',
      primaryHover: '#065f46',
      secondary: '#0f172a',
      surface: '#f8fafc',
    },
  },
  {
    id: 'royal-navy',
    name: 'سرمه‌ای کلاسیک',
    description: 'حرفه‌ای و رسمی با کنتراست بالا',
    colors: {
      primary: '#1d4ed8',
      primaryHover: '#1e40af',
      secondary: '#0f172a',
      surface: '#f8fafc',
    },
  },
  {
    id: 'imperial-plum',
    name: 'بنفش سلطنتی',
    description: 'ترکیب ظریف و مدرن زنانه',
    colors: {
      primary: '#7e22ce',
      primaryHover: '#6b21a8',
      secondary: '#1f1630',
      surface: '#faf5ff',
    },
  },
  {
    id: 'obsidian-gold',
    name: 'طلایی / مشکی',
    description: 'سبک بوتیک لوکس و مینیمال',
    colors: {
      primary: '#b45309',
      primaryHover: '#92400e',
      secondary: '#111827',
      surface: '#fafaf9',
    },
  },
];

function getRelativeLuminance(hex: string): number {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return 0;
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const toLinear = (c: number) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

function contrastWithWhite(hex: string): number {
  const l = getRelativeLuminance(hex);
  return (1.05) / (l + 0.05);
}

function buildThemeForm(raw?: Partial<ThemeSettings> | null): ThemeSettings {
  const num = (v: unknown, min: number, max: number, fallback: number) =>
    typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback;
  const ff: SiteFontFamily =
    raw?.fontFamily === 'vazirmatn' ||
    raw?.fontFamily === 'noto' ||
    raw?.fontFamily === 'readex' ||
    raw?.fontFamily === 'tahoma' ||
    raw?.fontFamily === 'custom'
      ? raw.fontFamily
      : 'iransansx';
  return {
    primary: raw?.primary && /^#[0-9a-fA-F]{6}$/.test(raw.primary) ? raw.primary : DEFAULT_THEME_SETTINGS.primary,
    primaryHover: raw?.primaryHover && /^#[0-9a-fA-F]{6}$/.test(raw.primaryHover) ? raw.primaryHover : DEFAULT_THEME_SETTINGS.primaryHover,
    secondary: raw?.secondary && /^#[0-9a-fA-F]{6}$/.test(raw.secondary) ? raw.secondary : DEFAULT_THEME_SETTINGS.secondary,
    surface: raw?.surface && /^#[0-9a-fA-F]{6}$/.test(raw.surface) ? raw.surface : DEFAULT_THEME_SETTINGS.surface,
    applyToAdmin: raw?.applyToAdmin !== false,
    fontFamily: ff,
    customFontName: typeof raw?.customFontName === 'string' ? raw.customFontName : '',
    customFontUrl: typeof raw?.customFontUrl === 'string' ? raw.customFontUrl : '',
    fontScale: num(raw?.fontScale, 85, 120, DEFAULT_THEME_SETTINGS.fontScale),
    lineHeight: num(raw?.lineHeight, 1.4, 2.2, DEFAULT_THEME_SETTINGS.lineHeight),
    fontSizeBody: num(raw?.fontSizeBody, 11, 20, DEFAULT_THEME_SETTINGS.fontSizeBody),
    fontSizeH1: num(raw?.fontSizeH1, 18, 44, DEFAULT_THEME_SETTINGS.fontSizeH1),
    fontSizeH2: num(raw?.fontSizeH2, 15, 34, DEFAULT_THEME_SETTINGS.fontSizeH2),
    fontSizeMenu: num(raw?.fontSizeMenu, 11, 18, DEFAULT_THEME_SETTINGS.fontSizeMenu),
    fontSizeButton: num(raw?.fontSizeButton, 11, 18, DEFAULT_THEME_SETTINGS.fontSizeButton),
    fontSizeProductTitle: num(raw?.fontSizeProductTitle, 11, 20, DEFAULT_THEME_SETTINGS.fontSizeProductTitle),
    fontSizePrice: num(raw?.fontSizePrice, 12, 24, DEFAULT_THEME_SETTINGS.fontSizePrice),
    fontSizeFooter: num(raw?.fontSizeFooter, 10, 18, DEFAULT_THEME_SETTINGS.fontSizeFooter),
  };
}

interface AdminThemeTabProps {
  settings: Record<string, unknown>;
  settingsStatus?: 'loading' | 'ready' | 'error';
  apiBase: string;
  token: string;
  isAdmin: boolean;
  onRefresh: () => Promise<void> | void;
}

export function AdminThemeTab({ settings, settingsStatus = 'ready', apiBase, token, isAdmin, onRefresh }: AdminThemeTabProps) {
  const themeJson = JSON.stringify(settings.theme ?? null);
  const [form, setForm] = useState<ThemeSettings>(() =>
    buildThemeForm(settings.theme as Partial<ThemeSettings> | undefined),
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const raw = settings.theme as Partial<ThemeSettings> | undefined;
    if (raw && typeof raw === 'object') {
      const next = buildThemeForm(raw);
      setForm(next);
      applyThemeCssVars(next);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [themeJson]);

  const updateField = <K extends keyof ThemeSettings>(key: K, value: ThemeSettings[K]) => {
    setForm((prev) => {
      const next = { ...prev, [key]: value };
      applyThemeCssVars(next);
      return next;
    });
  };

  const applyPreset = (preset: ThemePreset) => {
    setForm((prev) => {
      const next: ThemeSettings = {
        ...prev,
        ...preset.colors,
      };
      applyThemeCssVars(next);
      return next;
    });
    toast.info(`پالت «${preset.name}» به‌صورت پیش‌نمایش زنده اعمال شد. برای ثبت دائمی روی ذخیره کلیک کنید.`);
  };

  const handleReset = () => {
    const next: ThemeSettings = { ...DEFAULT_THEME_SETTINGS };
    setForm(next);
    applyThemeCssVars(next);
  };

  const handleSave = async () => {
    if (!isAdmin) {
      toast.error('فقط مدیر اصلی (ADMIN) مجاز به تغییر رنگ‌بندی سراسری است.');
      return;
    }
    if (settingsStatus !== 'ready') {
      toast.error('تنظیمات رنگ‌بندی هنوز از سرور بارگذاری نشده است؛ لطفاً چند لحظه صبر کنید.');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`${apiBase}/admin/settings`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ key: 'theme', value: form }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        toast.error(data.message || 'ذخیره تنظیمات رنگ‌بندی انجام نشد.');
        return;
      }
      applyThemeCssVars(form);
      try {
        localStorage.setItem('charghad_theme', JSON.stringify(form));
      } catch {
        // Ignore storage errors
      }
      window.dispatchEvent(new Event('site-config:refresh'));
      toast.success('رنگ‌بندی سراسری ذخیره شد و روی کل سایت اعمال گردید.');
      await onRefresh();
    } catch {
      toast.error('ارتباط با سرور برای ذخیره رنگ‌بندی برقرار نشد.');
    } finally {
      setSaving(false);
    }
  };

  const primaryContrast = useMemo(() => contrastWithWhite(form.primary), [form.primary]);
  const lowContrast = primaryContrast < 3.6;

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-stone-100 text-[var(--brand-primary)]">
              <Palette className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-stone-900">رنگ‌بندی سراسری سایت (Tailwind Theme)</h2>
              <p className="text-xs text-stone-500">
                تغییر رنگ <code>Primary</code>، <code>Secondary</code> و پس‌زمینه به‌صورت زنده در کل وب‌سایت اعمال می‌شود.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs font-bold text-stone-700 transition hover:bg-stone-50"
            >
              <RotateCcw className="h-3.5 w-3.5" /> بازگشت به پیش‌فرض
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSave()}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--brand-primary)] px-5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[var(--brand-primary-hover)] disabled:opacity-60"
            >
              <Save className="h-3.5 w-3.5" />
              {saving ? 'در حال ذخیره...' : 'ذخیره و اعمال سراسری'}
            </button>
          </div>
        </div>

        {/* Presets */}
        <div className="mb-6">
          <h3 className="mb-3 text-xs font-extrabold text-stone-700">پالت‌های آماده یک‌کلیک</h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {THEME_PRESETS.map((preset) => {
              const isSelected =
                form.primary.toLowerCase() === preset.colors.primary.toLowerCase() &&
                form.secondary.toLowerCase() === preset.colors.secondary.toLowerCase();
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className={`flex min-h-12 cursor-pointer items-center justify-between gap-2 rounded-2xl border p-3.5 text-right transition ${
                    isSelected
                      ? 'border-[var(--brand-primary)] bg-stone-50 ring-2 ring-[var(--brand-primary)]/15'
                      : 'border-stone-200 bg-white hover:border-stone-300 hover:bg-stone-50/70'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-extrabold text-stone-900">
                      {preset.name}
                      {isSelected && <Check className="h-3.5 w-3.5 text-[var(--brand-primary)]" />}
                    </div>
                    <div className="mt-0.5 text-[10px] text-stone-500">{preset.description}</div>
                  </div>
                  <div className="flex shrink-0 items-center -space-x-1 space-x-reverse">
                    <span
                      className="h-6 w-6 rounded-full border-2 border-white shadow-xs"
                      style={{ backgroundColor: preset.colors.primary }}
                    />
                    <span
                      className="h-6 w-6 rounded-full border-2 border-white shadow-xs"
                      style={{ backgroundColor: preset.colors.secondary }}
                    />
                    <span
                      className="h-6 w-6 rounded-full border-2 border-white shadow-xs"
                      style={{ backgroundColor: preset.colors.surface }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Custom Color Pickers */}
        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { key: 'primary' as const, label: 'رنگ اصلی (Primary)', hint: 'دکمه‌ها، قیمت‌ها و لینک‌های فعال' },
            { key: 'primaryHover' as const, label: 'هاور رنگ اصلی (Hover)', hint: 'حالت هاور و گرادینت دکمه اصلی' },
            { key: 'secondary' as const, label: 'رنگ مکمل (Secondary)', hint: 'دکمه‌های تیره و تأکیدهای ثانویه' },
            { key: 'surface' as const, label: 'پس‌زمینه سطوح (Surface)', hint: 'کادرها و پس‌زمینه‌های ملایم' },
          ].map((field) => (
            <div key={field.key} className="rounded-2xl border border-stone-200 bg-stone-50/60 p-3.5">
              <div className="mb-1 text-xs font-extrabold text-stone-800">{field.label}</div>
              <div className="mb-2.5 text-[10px] text-stone-500">{field.hint}</div>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={form[field.key]}
                  onChange={(e) => updateField(field.key, e.target.value)}
                  className="h-10 w-12 shrink-0 cursor-pointer rounded-xl border border-stone-200 bg-white p-1"
                  aria-label={field.label}
                />
                <input
                  type="text"
                  dir="ltr"
                  value={form[field.key]}
                  onChange={(e) => {
                    const val = e.target.value.trim();
                    if (/^#[0-9a-fA-F]{0,6}$/.test(val)) {
                      setForm((prev) => ({ ...prev, [field.key]: val }));
                      if (/^#[0-9a-fA-F]{6}$/.test(val)) {
                        applyThemeCssVars({ ...form, [field.key]: val });
                      }
                    }
                  }}
                  className="h-10 min-w-0 w-full rounded-xl border border-stone-200 bg-white px-3 py-2 font-mono text-base font-bold uppercase text-stone-800 outline-none focus:border-[var(--brand-primary)] sm:text-xs"
                />
              </div>
            </div>
          ))}
        </div>

        {/* Contrast Warning */}
        {lowContrast && (
          <div className="mb-6 flex items-center gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-800">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
            <span>
              کنتراست رنگ اصلی انتخاب‌شده روی متن سفید پایین است ({primaryContrast.toFixed(1)}:1). برای خوانایی بهتر پیشنهاد می‌شود رنگ تیره‌تری انتخاب کنید.
            </span>
          </div>
        )}

        {/* Scope Toggle */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-stone-50/70 p-4">
          <div>
            <div className="text-xs font-extrabold text-stone-900">دامنه اعمال رنگ‌بندی</div>
            <p className="mt-0.5 text-[11px] text-stone-500">
              تعیین کنید رنگ‌های جدید فقط روی ویترین فروشگاه اعمال شوند یا روی پنل مدیریت هم تغییر کنند.
            </p>
          </div>
          <div className="flex flex-wrap gap-1 rounded-xl border border-stone-200 bg-white p-1">
            <button
              type="button"
              onClick={() => updateField('applyToAdmin', true)}
              className={`min-h-9 cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                form.applyToAdmin
                  ? 'bg-[var(--brand-primary)] text-white'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              ویترین + پنل مدیریت
            </button>
            <button
              type="button"
              onClick={() => updateField('applyToAdmin', false)}
              className={`min-h-9 cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                !form.applyToAdmin
                  ? 'bg-stone-900 text-white'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              فقط ویترین فروشگاه
            </button>
          </div>
        </div>

        {/* Typography & Font Settings */}
        <div className="mb-6 space-y-5 rounded-3xl border border-stone-200 bg-stone-50/50 p-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-[var(--brand-primary)] ring-1 ring-stone-200">
              <Type className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-black text-stone-900">فونت و سایز نوشته‌های سایت (Typography)</h3>
              <p className="text-[11px] text-stone-500">
                فونت کلی وب‌سایت و مقیاس سایز همه بخش‌ها را به‌صورت زنده تغییر دهید.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {FONT_OPTIONS.map((opt) => {
              const selected = form.fontFamily === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => updateField('fontFamily', opt.id)}
                  className={`cursor-pointer rounded-2xl border p-3 text-right transition ${
                    selected
                      ? 'border-[var(--brand-primary)] bg-white ring-2 ring-[var(--brand-primary)]/15'
                      : 'border-stone-200 bg-white/80 hover:border-stone-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-stone-900">{opt.label}</span>
                    {selected && <Check className="h-3.5 w-3.5 text-[var(--brand-primary)]" />}
                  </div>
                  <div className="mt-0.5 text-[10px] text-stone-500">{opt.subtitle}</div>
                </button>
              );
            })}
          </div>

          {form.fontFamily === 'custom' && (
            <div className="grid gap-3 rounded-2xl border border-dashed border-stone-300 bg-white p-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-bold text-stone-700">نام فونت (دلخواه)</label>
                <input
                  type="text"
                  dir="ltr"
                  placeholder="Peyda / YekanBakh / Dana"
                  value={form.customFontName}
                  onChange={(e) => updateField('customFontName', e.target.value)}
                  className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 font-mono text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-stone-700">لینک فایل فونت (.woff2 / .ttf)</label>
                <input
                  type="text"
                  dir="ltr"
                  placeholder="https://.../Peyda-Regular.woff2"
                  value={form.customFontUrl}
                  onChange={(e) => updateField('customFontUrl', e.target.value)}
                  className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 font-mono text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white"
                />
              </div>
            </div>
          )}

          {/* Global Scale & Line Height */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-stone-200 bg-white p-3.5">
              <div className="mb-1.5 flex items-center justify-between text-xs font-bold text-stone-700">
                <span>مقیاس کلی فونت کل سایت</span>
                <span className="font-mono text-[var(--brand-primary)]">{form.fontScale}%</span>
              </div>
              <input
                type="range"
                min={85}
                max={120}
                step={1}
                value={form.fontScale}
                onChange={(e) => updateField('fontScale', Number(e.target.value))}
                className="w-full accent-[var(--brand-primary)]"
              />
              <div className="mt-1 flex justify-between text-[10px] text-stone-400">
                <span>کوچک‌تر (۸۵٪)</span>
                <span>استاندارد (۱۰۰٪)</span>
                <span>بزرگ‌تر (۱۲۰٪)</span>
              </div>
            </div>

            <div className="rounded-2xl border border-stone-200 bg-white p-3.5">
              <div className="mb-1.5 flex items-center justify-between text-xs font-bold text-stone-700">
                <span>فاصله بین خطوط متن (Line Height)</span>
                <span className="font-mono text-[var(--brand-primary)]">{form.lineHeight.toFixed(1)}</span>
              </div>
              <input
                type="range"
                min={1.4}
                max={2.2}
                step={0.1}
                value={form.lineHeight}
                onChange={(e) => updateField('lineHeight', Number(e.target.value))}
                className="w-full accent-[var(--brand-primary)]"
              />
              <div className="mt-1 flex justify-between text-[10px] text-stone-400">
                <span>فشرده (۱.۴)</span>
                <span>خوانا (۱.۸)</span>
                <span>باز (۲.۲)</span>
              </div>
            </div>
          </div>

          {/* Per-section Font Sizes */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {FONT_SIZE_FIELDS.map((field) => (
              <div key={field.key} className="rounded-2xl border border-stone-200 bg-white p-3">
                <div className="mb-1.5 flex items-center justify-between text-[11px] font-bold text-stone-700">
                  <span>{field.label}</span>
                  <span className="font-mono text-[var(--brand-primary)]">{form[field.key]}px</span>
                </div>
                <input
                  type="range"
                  min={field.min}
                  max={field.max}
                  step={1}
                  value={form[field.key]}
                  onChange={(e) => updateField(field.key, Number(e.target.value))}
                  className="w-full accent-[var(--brand-primary)]"
                />
              </div>
            ))}
          </div>
        </div>

        {/* Live Preview */}
        <div
          className="space-y-4 rounded-2xl border border-stone-200 p-5"
          style={{ backgroundColor: form.surface, fontFamily: resolveFontStack(form) }}
        >
          <div className="text-[11px] font-bold text-stone-500">پیش‌نمایش زنده رنگ و تایپوگرافی سایت</div>
          <div className="space-y-1">
            <div className="font-black text-stone-900" style={{ fontSize: `${form.fontSizeH1}px` }}>
              حجاب‌سرای چارقد — استایل شیک و مجلسی
            </div>
            <div className="font-bold text-stone-700" style={{ fontSize: `${form.fontSizeH2}px` }}>
              جدیدترین مدل‌های چادر و عبا
            </div>
            <p
              className="text-stone-600"
              style={{ fontSize: `${form.fontSizeBody}px`, lineHeight: form.lineHeight }}
            >
              دوخت مزونی، پارچه‌های درجه‌یک کره‌ای و ارسال سریع به سراسر کشور.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-bold text-stone-700" style={{ fontSize: `${form.fontSizeMenu}px` }}>
              فروشگاه · مجله · تماس با ما
            </span>
            <span className="font-bold text-stone-900" style={{ fontSize: `${form.fontSizeProductTitle}px` }}>
              عبا جده مدل لعیا
            </span>
            <span className="font-black" style={{ color: form.primary, fontSize: `${form.fontSizePrice}px` }}>
              ۱۱,۲۵۰,۰۰۰ تومان
            </span>
            <button
              type="button"
              className="rounded-xl px-5 py-2 font-bold text-white shadow-sm transition"
              style={{
                fontSize: `${form.fontSizeButton}px`,
                background: `linear-gradient(to left, ${form.primary}, ${form.primaryHover})`,
              }}
            >
              افزودن به سبد خرید
            </button>
            <button
              type="button"
              className="rounded-xl px-5 py-2 font-bold text-white shadow-sm transition"
              style={{ fontSize: `${form.fontSizeButton}px`, backgroundColor: form.secondary }}
            >
              دکمه مکمل
            </button>
          </div>
          <div className="border-t border-stone-200 pt-2 text-stone-500" style={{ fontSize: `${form.fontSizeFooter}px` }}>
            نمونه متن فوتر: تمامی حقوق برای حجاب‌سرای چارقد محفوظ است.
          </div>
        </div>
      </div>
    </div>
  );
}

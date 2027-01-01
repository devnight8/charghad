'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Clock,
  ExternalLink,
  Eye,
  EyeOff,
  Home,
  Image as ImageIcon,
  LayoutGrid,
  Layers,
  Palette,
  RotateCcw,
  Type,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  DEFAULT_HOME_BUILDER,
  EMPTY_SECTION_STYLE,
  getContrastRatio,
  HOME_SECTION_META,
  resolveHomeBuilder,
  type HomeBuilderConfig,
  type HomeBuilderTexts,
  type HomeSectionId,
  type HomeSectionStyle,
  type HomeSpacingMode,
} from '@/lib/home-builder';
import { AdminSubTabs, useAdminSubTab } from './AdminSubTabs';
import { AdminStickySaveBar } from './AdminStickySaveBar';
import { AdminHomeCategoriesTab } from './AdminHomeCategoriesTab';
import {
  AdminSystemTab,
  type AdminAuditRow,
  type AdminBannerRow,
  type AdminRedirectRow,
} from './AdminAdvancedTabs';

const HOME_BUILDER_TABS = [
  'sections',
  'texts',
  'styles',
  'banners',
  'categories',
  'products',
] as const;
type HomeBuilderTabId = (typeof HOME_BUILDER_TABS)[number];

interface Props {
  settings: Record<string, Record<string, unknown>>;
  settingsStatus?: 'loading' | 'ready' | 'error';
  apiBase: string;
  token: string;
  canDelete?: boolean;
  banners: AdminBannerRow[];
  redirects: AdminRedirectRow[];
  auditLogs: AdminAuditRow[];
  orders: Array<{
    id: string;
    orderNumber: string;
    totalAmount: number;
    subtotal?: number;
    shippingCost?: number;
    accountingSyncStatus?: string;
  }>;
  categories: Array<{ id: string; name: string; slug: string; parentId?: string | null }>;
  onRefresh: () => Promise<void> | void;
}

const TEXT_GROUPS: Array<{
  title: string;
  fields: Array<{ key: keyof HomeBuilderTexts; label: string; placeholder: string; multiline?: boolean }>;
}> = [
  {
    title: 'نوار ۴ کارت مزیت‌ها',
    fields: [
      { key: 'qualityTitle', label: 'تیتر کارت اول (اصالت/کیفیت)', placeholder: 'مثلاً: تضمین اصالت پارچه' },
      { key: 'qualityText', label: 'زیرمتن کارت اول', placeholder: 'مثلاً: انتخاب از برترین پارچه‌های کرپ و کن‌کن' },
      { key: 'shoppingTitle', label: 'تیتر کارت دوم (خرید آسان)', placeholder: 'مثلاً: خرید امن و سریع' },
      { key: 'shoppingText', label: 'زیرمتن کارت دوم', placeholder: 'مثلاً: پرداخت آنلاین و پشتیبانی واقعی' },
      { key: 'varietyTitle', label: 'تیتر کارت سوم (تنوع)', placeholder: 'مثلاً: تنوع مدل و قدبندی' },
      { key: 'varietyText', label: 'زیرمتن کارت سوم', placeholder: 'مثلاً: قدبندی دقیق از ۱۳۰ تا ۱۷۵' },
      { key: 'shippingTitle', label: 'تیتر کارت چهارم (ارسال)', placeholder: 'مثلاً: ارسال سریع سراسری' },
      { key: 'shippingText', label: 'زیرمتن کارت چهارم', placeholder: 'مثلاً: بسته‌بندی شیک به سراسر ایران' },
    ],
  },
  {
    title: 'بخش محصولات جدید و مجله',
    fields: [
      { key: 'productsTitle', label: 'تیتر بخش محصولات جدید', placeholder: 'مثلاً: محصولات جدید فروشگاه' },
      { key: 'magazineTitle', label: 'تیتر بخش مجله', placeholder: 'مثلاً: مجله و راهنمای خرید چارقد' },
      { key: 'magazineText', label: 'توضیح کوتاه بخش مجله', placeholder: 'متن کوتاه زیر تیتر مجله', multiline: true },
      { key: 'magazineLink', label: 'متن لینک مشاهده همه مقالات', placeholder: 'مثلاً: مشاهده همه مقالات' },
    ],
  },
  {
    title: 'باکس فروش ویژه و ۹۹٪ سالم',
    fields: [
      { key: 'offersLabel', label: 'بج بالای تیتر باکس ویژه', placeholder: 'مثلاً: پیشنهاد شگفت‌انگیز' },
      { key: 'offersTitle', label: 'تیتر اصلی باکس فروش ویژه', placeholder: 'مثلاً: تخفیف‌های ویژه فصل' },
      { key: 'offersLink', label: 'متن دکمه مشاهده همه', placeholder: 'مثلاً: مشاهده همه' },
      { key: 'offersSpecialTab', label: 'نام تب اول (فروش ویژه)', placeholder: 'محصولات ویژه' },
      { key: 'offersHealthy99Tab', label: 'نام تب دوم (۹۹٪ سالم)', placeholder: 'محصولات ۹۹ درصد سالم' },
    ],
  },
];

function ColorField({
  label,
  value,
  placeholder,
  onChange,
}: {
  label: string;
  value: string;
  placeholder?: string;
  onChange: (next: string) => void;
}) {
  return (
    <div className="space-y-1">
      <label className="block text-[11px] font-bold text-stone-600">{label}</label>
      <div className="flex items-center gap-1.5">
        <input
          type="color"
          value={value || '#e4097f'}
          onChange={(e) => onChange(e.target.value)}
          className="h-9 w-10 shrink-0 cursor-pointer rounded-lg border border-stone-200 bg-white p-0.5"
        />
        <input
          type="text"
          dir="ltr"
          value={value}
          placeholder={placeholder || 'پیش‌فرض'}
          onChange={(e) => {
            const v = e.target.value.trim();
            if (v === '' || /^#[0-9a-fA-F]{0,6}$/.test(v)) onChange(v);
          }}
          className="h-9 min-w-0 flex-1 rounded-lg border border-stone-200 bg-stone-50 px-2 font-mono text-[11px] outline-none focus:border-[var(--brand-primary)] focus:bg-white"
        />
        {value && (
          <button
            type="button"
            title="بازگشت به پیش‌فرض"
            onClick={() => onChange('')}
            className="flex h-9 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-stone-200 text-stone-500 hover:bg-stone-100"
          >
            <RotateCcw className="h-3 w-3" />
          </button>
        )}
      </div>
    </div>
  );
}

export function AdminHomeBuilderTab({
  settings,
  settingsStatus = 'ready',
  apiBase,
  token,
  canDelete = true,
  banners,
  redirects,
  auditLogs,
  orders,
  categories,
  onRefresh,
}: Props) {
  const { activeTab, setActiveTab } = useAdminSubTab<HomeBuilderTabId>(
    'hbTab',
    HOME_BUILDER_TABS,
    'sections',
  );

  const [draft, setDraft] = useState<HomeBuilderConfig>(() => {
    const uxObj = settings?.storefrontUx as Record<string, unknown> | undefined;
    return resolveHomeBuilder(uxObj?.homeBuilder);
  });
  const [savedSig, setSavedSig] = useState<string>(() => {
    const uxObj = settings?.storefrontUx as Record<string, unknown> | undefined;
    return JSON.stringify(resolveHomeBuilder(uxObj?.homeBuilder));
  });
  const [saving, setSaving] = useState(false);
  const lastRemoteSig = useRef<string>('');

  // Sync draft whenever storefrontUx loads asynchronously from API (prevents blanking on ?tab= reloads)
  useEffect(() => {
    const uxObj = settings?.storefrontUx as Record<string, unknown> | undefined;
    const rawSig = JSON.stringify(uxObj?.homeBuilder ?? null);
    if (rawSig === lastRemoteSig.current) return;
    lastRemoteSig.current = rawSig;
    const resolved = resolveHomeBuilder(uxObj?.homeBuilder);
    setDraft(resolved);
    setSavedSig(JSON.stringify(resolved));
  }, [settings?.storefrontUx]);

  const isDirty = useMemo(() => JSON.stringify(draft) !== savedSig, [draft, savedSig]);
  const disabledCount = useMemo(
    () => draft.order.filter((id) => !draft.enabled[id]).length,
    [draft.order, draft.enabled],
  );

  const moveSection = (index: number, delta: -1 | 1) => {
    const nextIdx = index + delta;
    if (nextIdx < 0 || nextIdx >= draft.order.length) return;
    setDraft((prev) => {
      const next = [...prev.order];
      const [moved] = next.splice(index, 1);
      next.splice(nextIdx, 0, moved);
      return { ...prev, order: next };
    });
  };

  const toggleSection = (id: HomeSectionId) => {
    setDraft((prev) => ({
      ...prev,
      enabled: { ...prev.enabled, [id]: !prev.enabled[id] },
    }));
  };

  const patchSectionStyle = (id: HomeSectionId, patch: Partial<HomeSectionStyle>) => {
    setDraft((prev) => ({
      ...prev,
      styles: {
        ...prev.styles,
        [id]: { ...prev.styles[id], ...patch },
      },
    }));
  };

  const resetAllStyles = () => {
    setDraft((prev) => ({
      ...prev,
      globalTitleColor: '',
      globalTextColor: '',
      globalTitleSizePx: null,
      styles: { ...DEFAULT_HOME_BUILDER.styles },
    }));
    toast.info('تمام رنگ‌ها و اندازه‌ها به پیش‌فرض قالب بازگردانده شدند (برای اعمال، ذخیره را بزنید).');
  };

  const handleSave = async () => {
    if (settingsStatus !== 'ready') {
      toast.error('تنظیمات هنوز از سرور بارگذاری نشده است؛ چند لحظه صبر کنید.');
      return;
    }
    setSaving(true);
    try {
      const nextUx = {
        ...(settings?.storefrontUx || {}),
        homeBuilder: draft,
      };
      const res = await fetch(`${apiBase}/admin/settings`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ key: 'storefrontUx', value: nextUx }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(typeof data?.message === 'string' ? data.message : 'ذخیره تنظیمات صفحه اول ناموفق بود.');
        return;
      }
      const nextSig = JSON.stringify(draft);
      setSavedSig(nextSig);
      lastRemoteSig.current = nextSig;
      window.dispatchEvent(new Event('site-config:refresh'));
      // Revalidate homepage ISR cache immediately (best-effort)
      void fetch('/api/revalidate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ paths: ['/'] }),
      }).catch(() => {});
      await onRefresh();
      toast.success('تنظیمات صفحه اول با موفقیت ذخیره و اعمال شد.');
    } catch {
      toast.error('خطا در ارتباط با سرور هنگام ذخیره تنظیمات صفحه اول.');
    } finally {
      setSaving(false);
    }
  };

  const showUnifiedSaveBar =
    activeTab === 'sections' ||
    activeTab === 'texts' ||
    activeTab === 'styles' ||
    activeTab === 'products';

  return (
    <div className="space-y-5 pb-20">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-stone-200 bg-white p-4 shadow-2xs sm:p-5">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-pink-50 text-[var(--brand-primary)]">
            <Home className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-base font-black text-stone-900">مدیریت کامل صفحه اول سایت</h2>
            <p className="text-xs text-stone-500">
              فعال/غیرفعال‌سازی و جابه‌جایی ۹ بخش، متن‌ها، رنگ‌ها، سایز تیترها، بنرها، دسته‌بندی‌ها و تایمر فروش ویژه
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {disabledCount > 0 && (
            <span className="rounded-xl bg-amber-50 px-3 py-1.5 text-[11px] font-bold text-amber-800 ring-1 ring-amber-200">
              {disabledCount.toLocaleString('fa-IR')} بخش غیرفعال
            </span>
          )}
          <a
            href="/"
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-3.5 text-xs font-bold text-stone-700 transition hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            مشاهده صفحه اول
          </a>
        </div>
      </div>

      {/* Sub-Tabs (Responsive horizontal scroll on mobile) */}
      <AdminSubTabs<HomeBuilderTabId>
        ariaLabel="بخش‌های تنظیمات صفحه اول"
        activeTab={activeTab}
        onChange={setActiveTab}
        tabs={[
          { id: 'sections', label: 'بخش‌ها و چیدمان', icon: Layers, badge: isDirty ? 1 : undefined },
          { id: 'texts', label: 'متن‌ها و تیترها', icon: Type },
          { id: 'styles', label: 'رنگ‌ها و سایز متن', icon: Palette },
          { id: 'banners', label: 'اسلایدر و بنرها', icon: ImageIcon, badge: banners.length || undefined },
          { id: 'categories', label: 'دسته‌بندی‌ها', icon: LayoutGrid },
          { id: 'products', label: 'محصولات و تایمر ویژه', icon: Clock },
        ]}
      />

      {/* TAB 1: Sections Toggle + Ordering + Spacing */}
      {activeTab === 'sections' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white p-4">
            <div>
              <h3 className="text-sm font-black text-stone-900">فاصله عمودی بین بخش‌ها</h3>
              <p className="text-[11px] text-stone-500">تراکم کلی صفحه اول روی دسکتاپ و موبایل</p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {([
                ['compact', 'فشرده'],
                ['normal', 'استاندارد'],
                ['relaxed', 'باز و لوکس'],
              ] as Array<[HomeSpacingMode, string]>).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setDraft((prev) => ({ ...prev, sectionSpacing: mode }))}
                  className={`cursor-pointer rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                    draft.sectionSpacing === mode
                      ? 'bg-[var(--brand-primary)] text-white shadow-sm'
                      : 'border border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {!draft.enabled.hero && (
            <div className="flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-bold text-amber-800">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                اسلایدر هیرو غیرفعال است؛ برای حفظ سئوی گوگل، یک تیتر اصلی <code dir="ltr">H1</code> نامرئی معنایی به‌طور خودکار در صفحه اول قرار می‌گیرد.
              </span>
            </div>
          )}

          <div className="space-y-2.5">
            {draft.order.map((secId, idx) => {
              const meta = HOME_SECTION_META[secId];
              const isOn = draft.enabled[secId];
              return (
                <div
                  key={secId}
                  className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-white px-4 py-3.5 transition ${
                    isOn ? 'border-stone-200 shadow-2xs' : 'border-stone-100 opacity-65'
                  }`}
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-stone-100 text-xs font-black tabular-nums text-stone-600">
                      {(idx + 1).toLocaleString('fa-IR')}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-black text-stone-900">{meta.label}</div>
                      <p className="text-[11px] text-stone-500">{meta.desc}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveSection(idx, -1)}
                      aria-label={`انتقال ${meta.label} به بالا`}
                      className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-stone-200 bg-stone-50 text-stone-700 transition hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-35"
                    >
                      <ArrowUp className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === draft.order.length - 1}
                      onClick={() => moveSection(idx, 1)}
                      aria-label={`انتقال ${meta.label} به پایین`}
                      className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-stone-200 bg-stone-50 text-stone-700 transition hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-35"
                    >
                      <ArrowDown className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleSection(secId)}
                      className={`inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition ${
                        isOn
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          : 'border-stone-300 bg-stone-100 text-stone-600 hover:bg-stone-200'
                      }`}
                    >
                      {isOn ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                      {isOn ? 'فعال' : 'غیرفعال'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: Texts & Headings */}
      {activeTab === 'texts' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-sky-200 bg-sky-50/70 px-4 py-2.5 text-xs font-semibold text-sky-900">
            هر فیلد را خالی بگذارید تا از متن پیش‌فرض صفحه اول (بخش «متن صفحات سایت») استفاده شود.
          </div>
          {TEXT_GROUPS.map((group) => (
            <section key={group.title} className="space-y-3 rounded-2xl border border-stone-200 bg-white p-4 sm:p-5">
              <h3 className="text-sm font-black text-stone-900">{group.title}</h3>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {group.fields.map((field) => (
                  <div key={field.key} className={field.multiline ? 'md:col-span-2' : ''}>
                    <label className="mb-1 block text-xs font-bold text-stone-700">{field.label}</label>
                    {field.multiline ? (
                      <textarea
                        rows={2}
                        value={draft.texts[field.key]}
                        placeholder={field.placeholder}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            texts: { ...prev.texts, [field.key]: e.target.value },
                          }))
                        }
                        className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white"
                      />
                    ) : (
                      <input
                        type="text"
                        value={draft.texts[field.key]}
                        placeholder={field.placeholder}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            texts: { ...prev.texts, [field.key]: e.target.value },
                          }))
                        }
                        className="h-10 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 text-base outline-none focus:border-[var(--brand-primary)] focus:bg-white sm:h-9 sm:text-xs"
                      />
                    )}
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* TAB 3: Colors & Font Sizes */}
      {activeTab === 'styles' && (
        <div className="space-y-4">
          <section className="space-y-3 rounded-2xl border border-stone-200 bg-white p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-black text-stone-900">رنگ‌ها و سایز متن سراسری صفحه اول</h3>
                <p className="text-[11px] text-stone-500">اگر برای بخشی رنگ/سایز اختصاصی ندهید، این مقدارها اعمال می‌شوند.</p>
              </div>
              <button
                type="button"
                onClick={resetAllStyles}
                className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-xl border border-stone-200 bg-stone-50 px-3 text-[11px] font-bold text-stone-700 hover:bg-stone-100"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                بازنشانی همه استایل‌ها
              </button>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <ColorField
                label="رنگ سراسری تیترها"
                value={draft.globalTitleColor}
                onChange={(v) => setDraft((prev) => ({ ...prev, globalTitleColor: v }))}
              />
              <ColorField
                label="رنگ سراسری متن‌ها"
                value={draft.globalTextColor}
                onChange={(v) => setDraft((prev) => ({ ...prev, globalTextColor: v }))}
              />
              <div className="space-y-1">
                <label className="block text-[11px] font-bold text-stone-600">سایز تیتر بخش‌ها (px)</label>
                <input
                  type="number"
                  min={14}
                  max={42}
                  value={draft.globalTitleSizePx ?? ''}
                  placeholder="پیش‌فرض"
                  onChange={(e) => {
                    const n = e.target.value === '' ? null : Math.min(42, Math.max(14, Number(e.target.value) || 20));
                    setDraft((prev) => ({ ...prev, globalTitleSizePx: n }));
                  }}
                  className="h-9 w-full rounded-lg border border-stone-200 bg-stone-50 px-3 text-xs font-bold outline-none focus:border-[var(--brand-primary)] focus:bg-white"
                />
              </div>
            </div>
          </section>

          <div className="space-y-3">
            {draft.order
              .filter((id) => id !== 'hero')
              .map((secId) => {
                const meta = HOME_SECTION_META[secId];
                const st = draft.styles[secId];
                const contrastTitle = st.titleColor || draft.globalTitleColor;
                const contrastBg = st.bgColor;
                const ratio = contrastTitle && contrastBg ? getContrastRatio(contrastTitle, contrastBg) : null;
                const lowContrast = ratio !== null && ratio < 3;
                return (
                  <section key={secId} className="space-y-3 rounded-2xl border border-stone-200 bg-white p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="text-xs font-black text-stone-900">{meta.label}</h4>
                        {lowContrast && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800 ring-1 ring-amber-200">
                            <AlertTriangle className="h-3 w-3" />
                            کنتراست کم ({ratio?.toFixed(1)}:۱)
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => patchSectionStyle(secId, { ...EMPTY_SECTION_STYLE })}
                        className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border border-stone-200 px-2.5 text-[10px] font-bold text-stone-600 hover:bg-stone-50"
                      >
                        <RotateCcw className="h-3 w-3" />
                        بازنشانی بخش
                      </button>
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                      <ColorField
                        label="پس‌زمینه بخش"
                        value={st.bgColor}
                        onChange={(v) => patchSectionStyle(secId, { bgColor: v })}
                      />
                      {meta.supportsGradient && (
                        <ColorField
                          label="پایان گرادیانت پس‌زمینه"
                          value={st.bgColorEnd}
                          onChange={(v) => patchSectionStyle(secId, { bgColorEnd: v })}
                        />
                      )}
                      <ColorField
                        label="رنگ تیتر"
                        value={st.titleColor}
                        onChange={(v) => patchSectionStyle(secId, { titleColor: v })}
                      />
                      <ColorField
                        label="رنگ متن / زیرعنوان"
                        value={st.textColor}
                        onChange={(v) => patchSectionStyle(secId, { textColor: v })}
                      />
                      <ColorField
                        label="رنگ تاکید / دکمه"
                        value={st.accentColor}
                        onChange={(v) => patchSectionStyle(secId, { accentColor: v })}
                      />
                      <div className="space-y-1">
                        <label className="block text-[11px] font-bold text-stone-600">سایز تیتر (px)</label>
                        <input
                          type="number"
                          min={12}
                          max={48}
                          value={st.titleSizePx ?? ''}
                          placeholder="پیش‌فرض"
                          onChange={(e) => {
                            const n = e.target.value === '' ? null : Math.min(48, Math.max(12, Number(e.target.value) || 20));
                            patchSectionStyle(secId, { titleSizePx: n });
                          }}
                          className="h-9 w-full rounded-lg border border-stone-200 bg-stone-50 px-3 text-xs font-bold outline-none focus:border-[var(--brand-primary)] focus:bg-white"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="block text-[11px] font-bold text-stone-600">سایز متن / زیرعنوان (px)</label>
                        <input
                          type="number"
                          min={10}
                          max={26}
                          value={st.subtitleSizePx ?? ''}
                          placeholder="پیش‌فرض"
                          onChange={(e) => {
                            const n = e.target.value === '' ? null : Math.min(26, Math.max(10, Number(e.target.value) || 12));
                            patchSectionStyle(secId, { subtitleSizePx: n });
                          }}
                          className="h-9 w-full rounded-lg border border-stone-200 bg-stone-50 px-3 text-xs font-bold outline-none focus:border-[var(--brand-primary)] focus:bg-white"
                        />
                      </div>
                    </div>
                  </section>
                );
              })}
          </div>
        </div>
      )}

      {/* TAB 4: Slider & Banners (reuses existing AdminSystemTab view="banners") */}
      {activeTab === 'banners' && (
        <AdminSystemTab
          canDelete={canDelete}
          banners={banners}
          redirects={redirects}
          auditLogs={auditLogs}
          orders={orders}
          apiBase={apiBase}
          token={token}
          onRefresh={onRefresh}
          view="banners"
        />
      )}

      {/* TAB 5: Homepage Categories (reuses existing AdminHomeCategoriesTab) */}
      {activeTab === 'categories' && (
        <AdminHomeCategoriesTab
          settings={settings}
          settingsStatus={settingsStatus}
          apiBase={apiBase}
          token={token}
          categories={categories}
          onRefresh={onRefresh}
        />
      )}

      {/* TAB 6: Products Limits, Healthy99 Tab & Real Countdown Timer */}
      {activeTab === 'products' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <section className="space-y-4 rounded-2xl border border-stone-200 bg-white p-5">
            <h3 className="text-sm font-black text-stone-900">تعداد نمایش محصولات و مقالات</h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-stone-700">تعداد محصولات جدید در هر تب</label>
                <input
                  type="number"
                  min={4}
                  max={12}
                  value={draft.productsLimit}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      productsLimit: Math.min(12, Math.max(4, Number(e.target.value) || 8)),
                    }))
                  }
                  className="h-10 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 text-xs font-bold outline-none focus:border-[var(--brand-primary)]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-stone-700">تعداد مقالات مجله در صفحه اول</label>
                <input
                  type="number"
                  min={2}
                  max={8}
                  value={draft.magazineLimit}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      magazineLimit: Math.min(8, Math.max(2, Number(e.target.value) || 4)),
                    }))
                  }
                  className="h-10 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 text-xs font-bold outline-none focus:border-[var(--brand-primary)]"
                />
              </div>
            </div>
            <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-3 text-xs font-bold text-stone-800">
              <input
                type="checkbox"
                checked={draft.showHealthy99Tab}
                onChange={(e) => setDraft((prev) => ({ ...prev, showHealthy99Tab: e.target.checked }))}
                className="h-4 w-4 accent-[var(--brand-primary)]"
              />
              نمایش تب «محصولات ۹۹ درصد سالم» داخل باکس فروش ویژه
            </label>
          </section>

          <section className="space-y-4 rounded-2xl border border-stone-200 bg-white p-5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-black text-stone-900">تایمر معکوس فروش ویژه</h3>
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-stone-800">
                <input
                  type="checkbox"
                  checked={draft.offersTimerEnabled}
                  onChange={(e) => setDraft((prev) => ({ ...prev, offersTimerEnabled: e.target.checked }))}
                  className="h-4 w-4 accent-[var(--brand-primary)]"
                />
                نمایش تایمر
              </label>
            </div>
            {draft.offersTimerEnabled && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  {([
                    ['rolling', 'دوره‌ای (ساعتی)'],
                    ['fixed', 'تاریخ و ساعت واقعی'],
                  ] as const).map(([mode, label]) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setDraft((prev) => ({ ...prev, offersTimerMode: mode }))}
                      className={`cursor-pointer rounded-xl border px-3 py-2 text-xs font-bold transition ${
                        draft.offersTimerMode === mode
                          ? 'border-[var(--brand-primary)] bg-pink-50 text-[var(--brand-primary-hover)]'
                          : 'border-stone-200 bg-stone-50 text-stone-700'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                {draft.offersTimerMode === 'rolling' ? (
                  <div>
                    <label className="mb-1 block text-xs font-bold text-stone-700">مدت دوره شمارش معکوس (ساعت)</label>
                    <input
                      type="number"
                      min={1}
                      max={72}
                      value={draft.offersTimerRollingHours}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          offersTimerRollingHours: Math.min(72, Math.max(1, Number(e.target.value) || 6)),
                        }))
                      }
                      className="h-10 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 text-xs font-bold outline-none focus:border-[var(--brand-primary)]"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="mb-1 block text-xs font-bold text-stone-700">تاریخ و ساعت پایان کمپین</label>
                    <input
                      type="datetime-local"
                      dir="ltr"
                      value={draft.offersTimerEndAt}
                      onChange={(e) => setDraft((prev) => ({ ...prev, offersTimerEndAt: e.target.value }))}
                      className="h-10 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 text-xs font-bold outline-none focus:border-[var(--brand-primary)]"
                    />
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      )}

      {/* Unified Sticky Save Bar for Home Builder Settings */}
      {showUnifiedSaveBar && (
        <AdminStickySaveBar
          saving={saving}
          isDirty={isDirty}
          label="ذخیره تنظیمات صفحه اول"
          savingLabel="در حال ذخیره…"
          dirtyLabel="تغییرات صفحه اول ذخیره نشده‌اند"
          cleanLabel="تمام تغییرات صفحه اول ذخیره شده‌اند"
          onSave={() => void handleSave()}
        />
      )}
    </div>
  );
}

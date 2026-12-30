'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Crown,
  EyeOff,
  GitBranch,
  Link2,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { CustomSelect } from '@/components/admin/CustomSelect';
import {
  detectCanonicalGroups,
  resolveProductCanonical,
  wouldCreateCanonicalLoop,
  type CanonicalProductLite,
  type ProductCanonicalSettings,
} from '@/lib/product-canonicals';

interface RawAdminProduct {
  slug?: string;
  title?: string;
  status?: string;
  totalStock?: number;
  basePrice?: number;
  seoTitle?: string | null;
  seoDescription?: string | null;
  imageUrl?: string | null;
  images?: Array<{ url?: string }>;
}

const SITE_URL = 'https://charghadhejab.com';

export function AdminSeoCanonicalsSection({
  apiBase,
  token,
  value,
  onChange,
}: {
  apiBase: string;
  token: string;
  value: ProductCanonicalSettings;
  saving?: boolean;
  onChange: (next: ProductCanonicalSettings) => void;
  onSave?: (override?: ProductCanonicalSettings) => void;
}) {
  const [products, setProducts] = useState<CanonicalProductLite[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [manualChild, setManualChild] = useState('');
  const [manualTargetMode, setManualTargetMode] = useState<'product' | 'custom'>('product');
  const [manualTargetSlug, setManualTargetSlug] = useState('');
  const [manualCustomUrl, setManualCustomUrl] = useState('');

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch(`${apiBase}/admin/products?limit=500`, {
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
        cache: 'no-store',
      });
      if (!res.ok) throw new Error();
      const raw = (await res.json()) as RawAdminProduct[] | { items?: RawAdminProduct[] };
      const list = Array.isArray(raw) ? raw : Array.isArray(raw?.items) ? raw.items : [];
      setProducts(
        list
          .filter((item) => typeof item?.slug === 'string' && item.slug.trim() !== '')
          .map((item) => ({
            slug: item.slug!.trim(),
            title: typeof item.title === 'string' ? item.title.trim() : item.slug!.trim(),
            status: item.status || 'PUBLISHED',
            totalStock: typeof item.totalStock === 'number' ? item.totalStock : 0,
            basePrice: typeof item.basePrice === 'number' ? item.basePrice : 0,
            seoTitle: item.seoTitle ?? null,
            seoDescription: item.seoDescription ?? null,
            imageUrl: item.imageUrl ?? item.images?.[0]?.url ?? null,
          })),
      );
    } catch {
      setLoadError('بارگذاری لیست محصولات برای تحلیل کنونیکال با اختلال روبه‌رو شد.');
    } finally {
      setLoading(false);
    }
  }, [apiBase, token]);

  useEffect(() => {
    // Small stagger so /admin/settings completes first on shared cPanel without saturating Entry Processes
    const t = window.setTimeout(() => {
      void loadProducts();
    }, 250);
    return () => window.clearTimeout(t);
  }, [loadProducts]);

  const publishedProducts = useMemo(
    () => products.filter((p) => !p.status || p.status === 'PUBLISHED'),
    [products],
  );

  const bySlug = useMemo(() => {
    const map = new Map<string, CanonicalProductLite>();
    for (const p of products) map.set(p.slug, p);
    return map;
  }, [products]);

  const groups = useMemo(() => detectCanonicalGroups(publishedProducts, value), [publishedProducts, value]);

  const filteredGroups = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return groups;
    return groups.filter(
      (g) =>
        g.baseTitle.toLowerCase().includes(q) ||
        g.members.some((m) => m.title.toLowerCase().includes(q) || m.slug.toLowerCase().includes(q)),
    );
  }, [groups, search]);

  const overrideEntries = useMemo(() => Object.entries(value.overrides), [value.overrides]);

  const nonCanonicalCount = useMemo(() => {
    let count = 0;
    for (const p of publishedProducts) {
      if (!resolveProductCanonical(p.slug, publishedProducts, value, SITE_URL).isSelf) count += 1;
    }
    return count;
  }, [publishedProducts, value]);

  const productOptions = useMemo(
    () =>
      publishedProducts
        .slice()
        .sort((a, b) => a.title.localeCompare(b.title, 'fa'))
        .map((p) => ({ value: p.slug, label: `${p.title} (${p.slug})` })),
    [publishedProducts],
  );

  const setGroupMaster = (baseKey: string, masterSlug: string) => {
    const nextMasters = { ...value.groupMasters, [baseKey]: masterSlug };
    const nextOverrides = { ...value.overrides };
    // If any member in this group already had a manual override pointing to the old master, re-point cleanly
    const group = groups.find((g) => g.baseKey === baseKey);
    if (group && group.members.some((m) => nextOverrides[m.slug] === group.masterSlug)) {
      delete nextOverrides[masterSlug];
      for (const m of group.members) {
        if (m.slug !== masterSlug) nextOverrides[m.slug] = masterSlug;
      }
    }
    onChange({ ...value, groupMasters: nextMasters, overrides: nextOverrides });
  };

  const applyGroupManually = (baseKey: string) => {
    const group = groups.find((g) => g.baseKey === baseKey);
    if (!group) return;
    const nextOverrides = { ...value.overrides };
    delete nextOverrides[group.masterSlug];
    for (const m of group.members) {
      if (m.slug !== group.masterSlug) {
        nextOverrides[m.slug] = group.masterSlug;
      }
    }
    const nextIgnored = value.ignoredGroups.filter((k) => k !== baseKey);
    const next: ProductCanonicalSettings = {
      ...value,
      overrides: nextOverrides,
      ignoredGroups: nextIgnored,
      groupMasters: { ...value.groupMasters, [baseKey]: group.masterSlug },
    };
    onChange(next);
    toast.success(`گروه «${group.baseTitle}» در پیش‌نمایش تنظیم شد؛ دکمه ذخیره پایین صفحه را بزنید.`);
  };

  const clearGroupOverrides = (baseKey: string) => {
    const group = groups.find((g) => g.baseKey === baseKey);
    if (!group) return;
    const nextOverrides = { ...value.overrides };
    for (const m of group.members) {
      delete nextOverrides[m.slug];
    }
    onChange({ ...value, overrides: nextOverrides });
  };

  const toggleIgnoreGroup = (baseKey: string) => {
    const exists = value.ignoredGroups.includes(baseKey);
    const nextIgnored = exists
      ? value.ignoredGroups.filter((k) => k !== baseKey)
      : [...value.ignoredGroups, baseKey];
    onChange({ ...value, ignoredGroups: nextIgnored });
  };

  const handleAddManual = () => {
    const child = manualChild.trim();
    const target = manualTargetMode === 'product' ? manualTargetSlug.trim() : manualCustomUrl.trim();
    if (!child || !target) {
      toast.error('محصول فرعی و محصول اصلی (یا آدرس دلخواه) را انتخاب کنید.');
      return;
    }
    if (manualTargetMode === 'product' && wouldCreateCanonicalLoop(child, target, value.overrides, SITE_URL)) {
      toast.error('این انتخاب حلقه کنونیکال ایجاد می‌کند (A → B → A یا خودارجاع).');
      return;
    }
    if (manualTargetMode === 'custom' && !/^(https?:\/\/|\/)/i.test(target)) {
      toast.error('آدرس دلخواه باید با / یا https:// شروع شود.');
      return;
    }
    onChange({
      ...value,
      overrides: { ...value.overrides, [child]: target },
    });
    setManualChild('');
    setManualTargetSlug('');
    setManualCustomUrl('');
    toast.success('قانون دستی اضافه شد؛ برای اعمال نهایی دکمه ذخیره پایین صفحه را بزنید.');
  };

  const removeOverride = (childSlug: string) => {
    const next = { ...value.overrides };
    delete next[childSlug];
    onChange({ ...value, overrides: next });
  };

  return (
    <section className="space-y-5 rounded-3xl border border-stone-200/90 bg-white p-6 shadow-2xs">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-4">
        <div>
          <h3 className="flex items-center gap-2 text-base font-black text-stone-900">
            <GitBranch className="h-5 w-5 text-[var(--brand-primary)]" />
            کنونیکال محصولات (دستی، گروهی و تشخیص خودکار)
          </h3>
          <p className="mt-0.5 text-xs text-stone-500">
            برای محصولاتی که به‌صورت جداگانه در رنگ‌ها یا قدهای مختلف ثبت شده‌اند، محصول اصلی را مشخص کنید تا اعتبار سئو یکجا جمع شود.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={() => void loadProducts()}
            className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-bold text-stone-600 transition hover:bg-stone-50 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>تحلیل مجدد</span>
          </button>
        </div>
      </div>

      {/* Load Error Alert */}
      {loadError && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-bold text-rose-800">
          <span className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
            {loadError}
          </span>
          <button
            type="button"
            onClick={() => void loadProducts()}
            className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-rose-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-rose-700"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            تلاش مجدد
          </button>
        </div>
      )}

      {/* Summary Badges */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <div className="rounded-2xl border border-stone-200/80 bg-stone-50/70 p-3">
          <div className="text-[11px] font-bold text-stone-500">محصولات منتشرشده</div>
          <div className="mt-1 text-lg font-black text-stone-900">{publishedProducts.length.toLocaleString('fa-IR')}</div>
        </div>
        <div className="rounded-2xl border border-pink-100 bg-pink-50/50 p-3">
          <div className="text-[11px] font-bold text-pink-700">گروه‌های هم‌خانواده</div>
          <div className="mt-1 text-lg font-black text-pink-900">{groups.length.toLocaleString('fa-IR')}</div>
        </div>
        <div className="rounded-2xl border border-emerald-100 bg-emerald-50/60 p-3">
          <div className="text-[11px] font-bold text-emerald-700">قوانین دستی فعال</div>
          <div className="mt-1 text-lg font-black text-emerald-900">{overrideEntries.length.toLocaleString('fa-IR')}</div>
        </div>
        <div className="rounded-2xl border border-amber-100 bg-amber-50/60 p-3">
          <div className="text-[11px] font-bold text-amber-800">حذف از سایت‌مپ</div>
          <div className="mt-1 text-lg font-black text-amber-900">
            {value.excludeFromSitemap ? nonCanonicalCount.toLocaleString('fa-IR') : '۰ (غیرفعال)'}
          </div>
        </div>
      </div>

      {/* Global Switches */}
      <div className="grid grid-cols-1 gap-2.5 md:grid-cols-3">
        <label className="flex cursor-pointer items-start gap-2.5 rounded-2xl border border-stone-200 bg-stone-50/60 p-3 text-xs">
          <input
            type="checkbox"
            checked={value.autoDetectEnabled}
            onChange={(e) => onChange({ ...value, autoDetectEnabled: e.target.checked })}
            className="mt-0.5 h-4 w-4 accent-[var(--brand-primary)]"
          />
          <span>
            <b className="block text-stone-900">اعمال خودکار گروه‌ها</b>
            <span className="mt-0.5 block text-[11px] text-stone-500">
              گروه‌های تاییدنشده و نادیده‌نگرفته‌شده به‌طور خودکار به محصول اصلی متصل می‌شوند.
            </span>
          </span>
        </label>

        <label className="flex cursor-pointer items-start gap-2.5 rounded-2xl border border-stone-200 bg-stone-50/60 p-3 text-xs">
          <input
            type="checkbox"
            checked={value.excludeFromSitemap}
            onChange={(e) => onChange({ ...value, excludeFromSitemap: e.target.checked })}
            className="mt-0.5 h-4 w-4 accent-[var(--brand-primary)]"
          />
          <span>
            <b className="block text-stone-900">حذف فرعی‌ها از sitemap.xml</b>
            <span className="mt-0.5 block text-[11px] text-stone-500">
              پیشنهادی برای جلوگیری از خطای تناقض کنونیکال در سرچ کنسول گوگل.
            </span>
          </span>
        </label>

        <label className="flex cursor-pointer items-start gap-2.5 rounded-2xl border border-stone-200 bg-stone-50/60 p-3 text-xs">
          <input
            type="checkbox"
            checked={value.showSiblingLinks}
            onChange={(e) => onChange({ ...value, showSiblingLinks: e.target.checked })}
            className="mt-0.5 h-4 w-4 accent-[var(--brand-primary)]"
          />
          <span>
            <b className="block text-stone-900">نمایش «سایر رنگ‌ها / قدها»</b>
            <span className="mt-0.5 block text-[11px] text-stone-500">
              نمایش چیپ‌های جابه‌جایی سریع بین محصولات هم‌خانواده داخل صفحه محصول.
            </span>
          </span>
        </label>
      </div>

      {/* Auto-Detected Groups (Dry-Run Preview) */}
      <div className="space-y-3 rounded-2xl border border-stone-200/80 bg-[#FAFAF9] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[var(--brand-primary)]" />
            <h4 className="text-xs font-black text-stone-900">
              گروه‌های هم‌خانواده شناسایی‌شده ({filteredGroups.length.toLocaleString('fa-IR')})
            </h4>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="جستجو در نام مدل یا slug..."
              className="w-full rounded-xl border border-stone-200 bg-white py-2 pr-8 pl-3 text-xs outline-none focus:border-[var(--brand-primary)]"
            />
          </div>
        </div>

        {loading && products.length === 0 ? (
          <div className="py-8 text-center text-xs font-bold text-stone-400">در حال تحلیل محصولات فروشگاه...</div>
        ) : filteredGroups.length === 0 ? (
          <div className="rounded-xl border border-dashed border-stone-200 bg-white py-7 text-center text-xs text-stone-500">
            <CheckCircle2 className="mx-auto mb-2 h-6 w-6 text-emerald-500" />
            گروه هم‌خانواده تکراری (هم‌نام با رنگ/قد متفاوت) پیدا نشد؛ اگر مورد خاصی دارید از بخش «افزودن قانون دستی» زیر استفاده کنید.
          </div>
        ) : (
          <div className="space-y-3">
            {filteredGroups.map((group) => {
              const nonMasterMembers = group.members.filter((m) => m.slug !== group.masterSlug);
              const allManuallyApplied =
                nonMasterMembers.length > 0 &&
                nonMasterMembers.every((m) => value.overrides[m.slug] === group.masterSlug);
              return (
                <div
                  key={group.baseKey}
                  className={`space-y-3 rounded-2xl border bg-white p-4 transition ${
                    group.ignored ? 'border-stone-200 opacity-70' : allManuallyApplied ? 'border-emerald-200' : 'border-stone-200/90'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-black text-stone-900">{group.baseTitle}</span>
                      <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-bold text-stone-600">
                        {group.members.length.toLocaleString('fa-IR')} محصول
                      </span>
                      {group.ignored ? (
                        <span className="rounded-full bg-stone-200 px-2 py-0.5 text-[10px] font-bold text-stone-600">
                          نادیده‌گرفته‌شده
                        </span>
                      ) : allManuallyApplied ? (
                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                          تاییدشده دستی
                        </span>
                      ) : value.autoDetectEnabled ? (
                        <span className="rounded-full bg-pink-100 px-2 py-0.5 text-[10px] font-bold text-[var(--brand-primary)]">
                          خودکار فعال
                        </span>
                      ) : (
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                          فقط پیش‌نمایش
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {!group.ignored && (
                        allManuallyApplied ? (
                          <button
                            type="button"
                            onClick={() => clearGroupOverrides(group.baseKey)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-[11px] font-bold text-stone-600 hover:bg-stone-50"
                          >
                            <RotateCcw className="h-3 w-3" />
                            لغو اعمال دستی
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => applyGroupManually(group.baseKey)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[var(--brand-primary)] px-2.5 py-1 text-[11px] font-bold text-white hover:opacity-90"
                          >
                            <CheckCircle2 className="h-3 w-3" />
                            اعمال دستی این گروه
                          </button>
                        )
                      )}
                      <button
                        type="button"
                        onClick={() => toggleIgnoreGroup(group.baseKey)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1 text-[11px] font-bold text-stone-600 hover:bg-stone-100"
                      >
                        <EyeOff className="h-3 w-3" />
                        {group.ignored ? 'بازگردانی' : 'نادیده بگیر'}
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {group.members.map((m) => {
                      const isMaster = m.slug === group.masterSlug;
                      return (
                        <div
                          key={m.slug}
                          className={`flex items-center justify-between gap-2 rounded-xl border p-2.5 text-xs ${
                            isMaster ? 'border-emerald-300 bg-emerald-50/60' : 'border-stone-200 bg-stone-50/40'
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            {m.imageUrl ? (
                              <img
                                src={m.imageUrl}
                                alt={m.title}
                                width={36}
                                height={44}
                                className="h-11 w-9 shrink-0 rounded-lg border border-stone-200 bg-white object-cover"
                              />
                            ) : (
                              <div className="h-11 w-9 shrink-0 rounded-lg border border-stone-200 bg-stone-100" />
                            )}
                            <div className="min-w-0">
                              <div className="truncate font-bold text-stone-900">{m.title}</div>
                              <div className="flex flex-wrap items-center gap-1 text-[10px] text-stone-500">
                                {m.variantLabel && (
                                  <span className="rounded bg-white px-1.5 py-0.5 font-bold text-stone-700 ring-1 ring-stone-200">
                                    {m.variantLabel}
                                  </span>
                                )}
                                <span dir="ltr" className="max-w-full truncate font-mono">
                                  /{m.slug}
                                </span>
                              </div>
                            </div>
                          </div>
                          {isMaster ? (
                            <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-emerald-600 px-2 py-1 text-[10px] font-bold text-white">
                              <Crown className="h-3 w-3" />
                              اصلی
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setGroupMaster(group.baseKey, m.slug)}
                              className="min-h-8 shrink-0 cursor-pointer rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-[10px] font-bold text-stone-600 hover:border-emerald-400 hover:text-emerald-700"
                            >
                              انتخاب اصلی
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Manual Canonical Override Builder */}
      <div className="space-y-3 rounded-2xl border border-stone-200/80 bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="flex items-center gap-1.5 text-xs font-black text-stone-900">
            <Link2 className="h-4 w-4 text-[var(--brand-primary)]" />
            افزودن / مدیریت قوانین دستی کنونیکال ({overrideEntries.length.toLocaleString('fa-IR')})
          </h4>
          <div className="flex max-w-full flex-wrap rounded-xl bg-stone-100 p-0.5 text-[11px] font-bold">
            <button
              type="button"
              onClick={() => setManualTargetMode('product')}
              className={`cursor-pointer rounded-lg px-2.5 py-1 ${manualTargetMode === 'product' ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-500'}`}
            >
              محصول اصلی داخلی
            </button>
            <button
              type="button"
              onClick={() => setManualTargetMode('custom')}
              className={`cursor-pointer rounded-lg px-2.5 py-1 ${manualTargetMode === 'custom' ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-500'}`}
            >
              آدرس URL دلخواه
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-12">
          <div className="md:col-span-5">
            <CustomSelect
              aria-label="انتخاب محصول فرعی"
              value={manualChild}
              onChange={setManualChild}
              options={[{ value: '', label: 'انتخاب محصول فرعی (دارای تگ کنونیکال)...' }, ...productOptions]}
            />
          </div>
          <div className="md:col-span-5">
            {manualTargetMode === 'product' ? (
              <CustomSelect
                aria-label="انتخاب محصول اصلی"
                value={manualTargetSlug}
                onChange={setManualTargetSlug}
                options={[
                  { value: '', label: 'انتخاب محصول اصلی (مقصد Canonical)...' },
                  ...productOptions.filter((o) => o.value !== manualChild),
                ]}
              />
            ) : (
              <input
                type="text"
                dir="ltr"
                value={manualCustomUrl}
                onChange={(e) => setManualCustomUrl(e.target.value)}
                placeholder="/product/main-slug یا https://..."
                className="h-10 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 font-mono text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white"
              />
            )}
          </div>
          <div className="md:col-span-2">
            <button
              type="button"
              onClick={handleAddManual}
              className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[var(--brand-primary)] px-3 text-xs font-bold text-white transition hover:opacity-90"
            >
              <Plus className="h-3.5 w-3.5" />
              افزودن
            </button>
          </div>
        </div>

        {overrideEntries.length === 0 ? (
          <p className="pt-1 text-center text-[11px] text-stone-400">
            هنوز قانون دستی ثبت نشده است. می‌توانید از بالا یا از داخل فرم «ویرایش محصول ← سئو» انتخاب کنید.
          </p>
        ) : (
          <div className="divide-y divide-stone-100 rounded-xl border border-stone-200/80 bg-stone-50/40">
            {overrideEntries.map(([childSlug, targetRaw]) => {
              const childProd = bySlug.get(childSlug);
              const resolved = resolveProductCanonical(childSlug, publishedProducts, value, SITE_URL);
              return (
                <div key={childSlug} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 text-xs">
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <span className="truncate font-bold text-stone-900">{childProd?.title || childSlug}</span>
                    <span dir="ltr" className="max-w-full break-all rounded bg-white px-1.5 py-0.5 font-mono text-[10px] text-stone-500 ring-1 ring-stone-200">
                      /product/{childSlug}
                    </span>
                    <span className="font-black text-stone-400">→</span>
                    <span dir="ltr" className="max-w-full break-all rounded bg-emerald-50 px-1.5 py-0.5 font-mono text-[10px] font-bold text-emerald-800 ring-1 ring-emerald-200">
                      {targetRaw.startsWith('/') || /^https?:\/\//i.test(targetRaw) ? targetRaw : `/product/${targetRaw}`}
                    </span>
                    {resolved.warning && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                        <AlertTriangle className="h-3 w-3" />
                        {resolved.warning}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => removeOverride(childSlug)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-rose-200 bg-white px-2 py-1 text-[11px] font-bold text-rose-600 hover:bg-rose-50"
                    aria-label="حذف قانون کنونیکال"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

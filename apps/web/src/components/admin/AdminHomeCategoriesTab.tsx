'use client';

import { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  Eye,
  EyeOff,
  LayoutGrid,
  Plus,
  RotateCcw,
  Save,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { FALLBACK_CATEGORIES } from '@/lib/catalog';
import { resolveUxSettings, type HomeProductTab } from '@/lib/ux-settings';
import {
  DEFAULT_HOME_CATEGORIES,
  type HomeCategoriesSettings,
  type HomeCategoryCard,
} from '@/context/SiteConfigContext';
import { AdminImageField } from './AdminImageField';
import { CustomSelect } from './CustomSelect';

function seedFromFallback(): HomeCategoryCard[] {
  return FALLBACK_CATEGORIES.map((cat, idx) => ({
    id: `hc-${cat.slug}-${idx}`,
    title: cat.name,
    subtitle: cat.badgeText || '',
    href: `/${cat.slug}`,
    imageUrl: cat.imageUrl || '',
    isActive: true,
  }));
}

export function AdminHomeCategoriesTab({
  settings,
  settingsStatus = 'ready',
  apiBase,
  token,
  categories = [],
  onRefresh,
}: {
  settings: Record<string, Record<string, unknown>>;
  settingsStatus?: 'loading' | 'ready' | 'error';
  apiBase: string;
  token: string;
  categories?: Array<{ id: string; name: string; slug: string; parentId?: string | null }>;
  onRefresh: () => Promise<void> | void;
}) {
  const [draft, setDraft] = useState<HomeCategoriesSettings>(() => ({
    ...DEFAULT_HOME_CATEGORIES,
    items: seedFromFallback(),
  }));
  const [saving, setSaving] = useState(false);
  const lastRemoteSig = useRef<string>('');

  const [productTabs, setProductTabs] = useState<HomeProductTab[]>(
    () => resolveUxSettings(settings.storefrontUx).homeProductTabs,
  );
  const [emptyText, setEmptyText] = useState<string>(
    () => resolveUxSettings(settings.storefrontUx).homeProductsEmptyText,
  );
  const [savingTabs, setSavingTabs] = useState(false);
  const lastUxSig = useRef<string>('');

  useEffect(() => {
    const uxRaw = settings.storefrontUx;
    const sig = JSON.stringify(uxRaw ?? null);
    if (sig === lastUxSig.current) return;
    lastUxSig.current = sig;
    const resolved = resolveUxSettings(uxRaw);
    setProductTabs(resolved.homeProductTabs);
    setEmptyText(resolved.homeProductsEmptyText);
  }, [settings.storefrontUx]);

  const categoryOptions = (
    categories.length > 0
      ? categories.map((cat) => ({ name: cat.name, slug: cat.slug, parentId: cat.parentId ?? null }))
      : FALLBACK_CATEGORIES.map((cat) => ({ name: cat.name, slug: cat.slug, parentId: null }))
  ).sort((a, b) => {
    if (Boolean(a.parentId) !== Boolean(b.parentId)) return a.parentId ? 1 : -1;
    return a.name.localeCompare(b.name, 'fa');
  });

  const updateProductTab = (index: number, field: keyof HomeProductTab, value: string | boolean) => {
    setProductTabs((prev) =>
      prev.map((tab, idx) => (idx === index ? { ...tab, [field]: value } : tab)),
    );
  };

  const addProductTab = () => {
    setProductTabs((prev) => [
      ...prev,
      { id: `tab-${Date.now()}`, label: 'تب جدید', categorySlug: '', enabled: true },
    ]);
  };

  const removeProductTab = (index: number) => {
    setProductTabs((prev) => prev.filter((_, idx) => idx !== index));
  };

  const moveProductTab = (index: number, dir: -1 | 1) => {
    setProductTabs((prev) => {
      const target = index + dir;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next;
    });
  };

  const saveProductTabs = async () => {
    if (settingsStatus !== 'ready') {
      toast.error('تنظیمات هنوز از سرور بارگذاری نشده است؛ لطفاً چند لحظه صبر کنید.');
      return;
    }
    const cleanedTabs = productTabs.map((tab) => ({
      ...tab,
      label: tab.label.trim() || (tab.categorySlug ? tab.categorySlug : 'همه'),
      categorySlug: tab.categorySlug.trim().toLowerCase(),
    }));
    const currentUx = resolveUxSettings(settings.storefrontUx);
    const nextUx = {
      ...currentUx,
      homeProductTabs: cleanedTabs,
      homeProductsEmptyText: emptyText.trim() || currentUx.homeProductsEmptyText,
    };

    setSavingTabs(true);
    try {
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
        toast.error(data.message || 'ذخیره تب‌های محصولات جدید انجام نشد.');
        return;
      }
      lastUxSig.current = JSON.stringify(nextUx);
      toast.success('تب‌های محصولات جدید صفحه اصلی ذخیره شد.');
      window.dispatchEvent(new Event('site-config:refresh'));
      await onRefresh();
    } catch {
      toast.error('خطا در ارتباط با سرور.');
    } finally {
      setSavingTabs(false);
    }
  };

  useEffect(() => {
    const saved = settings.homeCategories as Partial<HomeCategoriesSettings> | undefined;
    if (!saved || typeof saved !== 'object') return;
    const sig = JSON.stringify(saved);
    if (sig === lastRemoteSig.current) return;
    lastRemoteSig.current = sig;
    const cols =
      saved.columns === 2 || saved.columns === 3 || saved.columns === 4 || saved.columns === 5 || saved.columns === 6
        ? saved.columns
        : 4;
    const aspect =
      saved.aspectRatio === '1/1' ||
      saved.aspectRatio === '4/3' ||
      saved.aspectRatio === '16/10' ||
      saved.aspectRatio === '4/5' ||
      saved.aspectRatio === 'custom'
        ? saved.aspectRatio
        : DEFAULT_HOME_CATEGORIES.aspectRatio;
    const customH =
      typeof saved.customHeight === 'number' && Number.isFinite(saved.customHeight)
        ? Math.min(460, Math.max(150, Math.round(saved.customHeight)))
        : DEFAULT_HOME_CATEGORIES.customHeight;
    setDraft({
      label: typeof saved.label === 'string' && saved.label.trim() ? saved.label : DEFAULT_HOME_CATEGORIES.label,
      title: typeof saved.title === 'string' && saved.title.trim() ? saved.title : DEFAULT_HOME_CATEGORIES.title,
      linkText: typeof saved.linkText === 'string' && saved.linkText.trim() ? saved.linkText : DEFAULT_HOME_CATEGORIES.linkText,
      linkHref: typeof saved.linkHref === 'string' && saved.linkHref.trim() ? saved.linkHref : DEFAULT_HOME_CATEGORIES.linkHref,
      columns: cols,
      aspectRatio: aspect,
      customHeight: customH,
      imageFit: saved.imageFit === 'cover' ? 'cover' : 'contain',
      cardBgColor:
        typeof saved.cardBgColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(saved.cardBgColor)
          ? saved.cardBgColor
          : DEFAULT_HOME_CATEGORIES.cardBgColor,
      labelPosition: saved.labelPosition === 'overlay' ? 'overlay' : 'below',
      mobileLayout: saved.mobileLayout === 'scroll' ? 'scroll' : 'grid',
      titleFontSize: typeof saved.titleFontSize === 'number' && Number.isFinite(saved.titleFontSize) ? saved.titleFontSize : undefined,
      labelFontSize: typeof saved.labelFontSize === 'number' && Number.isFinite(saved.labelFontSize) ? saved.labelFontSize : undefined,
      cardTitleFontSize: typeof saved.cardTitleFontSize === 'number' && Number.isFinite(saved.cardTitleFontSize) ? saved.cardTitleFontSize : undefined,
      cardSubtitleFontSize: typeof saved.cardSubtitleFontSize === 'number' && Number.isFinite(saved.cardSubtitleFontSize) ? saved.cardSubtitleFontSize : undefined,
      items: Array.isArray(saved.items) && saved.items.length > 0 ? saved.items : seedFromFallback(),
    });
  }, [settings.homeCategories]);

  const updateItem = (id: string, patch: Partial<HomeCategoryCard>) => {
    setDraft((prev) => ({
      ...prev,
      items: prev.items.map((it) => (it.id === id ? { ...it, ...patch } : it)),
    }));
  };

  const moveItem = (index: number, dir: -1 | 1) => {
    setDraft((prev) => {
      const target = index + dir;
      if (target < 0 || target >= prev.items.length) return prev;
      const copy = [...prev.items];
      const [moved] = copy.splice(index, 1);
      copy.splice(target, 0, moved);
      return { ...prev, items: copy };
    });
  };

  const moveItemToPosition = (fromIndex: number, toPositionOneBased: number) => {
    setDraft((prev) => {
      const target = Math.max(0, Math.min(prev.items.length - 1, toPositionOneBased - 1));
      if (target === fromIndex) return prev;
      const copy = [...prev.items];
      const [moved] = copy.splice(fromIndex, 1);
      copy.splice(target, 0, moved);
      return { ...prev, items: copy };
    });
  };

  const removeItem = (id: string) => {
    setDraft((prev) => ({ ...prev, items: prev.items.filter((it) => it.id !== id) }));
  };

  const addItem = () => {
    setDraft((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        {
          id: `hc-new-${Date.now()}`,
          title: 'دسته جدید',
          subtitle: 'مدل‌های جدید',
          href: '/shop',
          imageUrl: '',
          isActive: true,
        },
      ],
    }));
  };

  const handleSave = async () => {
    if (settingsStatus !== 'ready') {
      toast.error('تنظیمات هنوز از سرور بارگذاری نشده است؛ لطفاً چند لحظه صبر کنید.');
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
        body: JSON.stringify({ key: 'homeCategories', value: draft }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(typeof data.message === 'string' ? data.message : 'ذخیره تنظیمات انجام نشد.');
        return;
      }
      toast.success('تنظیمات دسته‌بندی‌های صفحه اصلی ذخیره شد.');
      window.dispatchEvent(new Event('site-config:refresh'));
      await onRefresh();
    } catch {
      toast.error('ارتباط با سرور برای ذخیره برقرار نشد.');
    } finally {
      setSaving(false);
    }
  };

  const colClass =
    draft.columns === 2 ? 'grid-cols-2' : draft.columns === 3 ? 'grid-cols-2 lg:grid-cols-3' : 'grid-cols-2 lg:grid-cols-4';
  const activePreview = draft.items.filter((it) => it.isActive);

  return (
    <div className="space-y-6" dir="rtl">
      {/* Live Preview */}
      <section className="overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 px-5 py-4">
          <div className="flex items-center gap-2">
            <LayoutGrid className="h-4 w-4 text-[var(--brand-primary)]" />
            <div>
              <h3 className="text-sm font-black text-stone-900">پیش‌نمایش زنده دسته‌بندی‌های صفحه اصلی</h3>
              <p className="text-[11px] text-stone-500">
                تغییر عنوان، تصویر، متن، لینک و ترتیب کارت‌ها را پیش از ذخیره ببینید.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void handleSave()}
            disabled={saving}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-2xl bg-[var(--brand-primary)] px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[var(--brand-primary-hover)] disabled:opacity-60"
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? 'در حال ذخیره…' : 'ذخیره همه تغییرات'}
          </button>
        </div>
        <div className="bg-stone-50 p-4 sm:p-5">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-2 sm:gap-3">
            <div className="min-w-0">
              <span className="text-[10px] font-bold text-[#A16207]">{draft.label}</span>
              <h4 className="break-words text-base font-black text-stone-900">{draft.title}</h4>
            </div>
            <span className="flex shrink-0 items-center gap-1 text-[10px] font-bold text-stone-600">
              {draft.linkText}
              <ChevronLeft className="h-3 w-3" />
            </span>
          </div>
          <div className={`grid gap-3 ${draft.columns === 2 ? 'grid-cols-2' : draft.columns === 3 ? 'grid-cols-2 sm:grid-cols-3' : draft.columns === 5 ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5' : draft.columns === 6 ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-6' : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4'}`}>
            {activePreview.slice(0, 8).map((card) => {
              const pAspect =
                draft.aspectRatio === '1/1'
                  ? 'aspect-square'
                  : draft.aspectRatio === '16/10'
                    ? 'aspect-[16/10]'
                    : draft.aspectRatio === '4/5'
                      ? 'aspect-[4/5]'
                      : draft.aspectRatio === 'custom'
                        ? ''
                        : 'aspect-[4/3]';
              const pStyle =
                draft.aspectRatio === 'custom'
                  ? { height: `${Math.round(draft.customHeight * 0.65)}px`, backgroundColor: draft.cardBgColor }
                  : { backgroundColor: draft.cardBgColor };
              const pImgCls =
                draft.imageFit === 'contain'
                  ? 'h-full w-full object-contain p-1'
                  : 'h-full w-full object-cover';
              return draft.labelPosition === 'below' ? (
                <div key={card.id} className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
                  <div className={`relative w-full overflow-hidden ${pAspect}`} style={pStyle}>
                    {card.imageUrl && <img src={card.imageUrl} alt={card.title} className={pImgCls} />}
                  </div>
                  <div className="flex items-center justify-between border-t border-stone-100 px-2.5 py-1.5">
                    <div className="min-w-0">
                      <div className="truncate font-black text-stone-900" style={{ fontSize: draft.cardTitleFontSize ? `${draft.cardTitleFontSize}px` : 'var(--fs-product-title)' }}>{card.title}</div>
                      {card.subtitle && <div className="truncate text-stone-500" style={{ fontSize: draft.cardSubtitleFontSize ? `${draft.cardSubtitleFontSize}px` : 'calc(var(--fs-body) - 3px)' }}>{card.subtitle}</div>}
                    </div>
                    <ChevronLeft className="h-3 w-3 shrink-0 text-stone-400" />
                  </div>
                </div>
              ) : (
                <div key={card.id} className={`relative w-full overflow-hidden rounded-2xl ${pAspect}`} style={pStyle}>
                  {card.imageUrl && <img src={card.imageUrl} alt={card.title} className={pImgCls} />}
                  <div className="absolute inset-x-1.5 bottom-1.5 flex items-center justify-between rounded-xl bg-black/55 px-2.5 py-1.5 text-white backdrop-blur-md">
                    <div className="min-w-0">
                      <div className="truncate font-black" style={{ fontSize: draft.cardTitleFontSize ? `${draft.cardTitleFontSize}px` : 'var(--fs-product-title)' }}>{card.title}</div>
                      {card.subtitle && <div className="truncate text-stone-200" style={{ fontSize: draft.cardSubtitleFontSize ? `${draft.cardSubtitleFontSize}px` : 'calc(var(--fs-body) - 3px)' }}>{card.subtitle}</div>}
                    </div>
                    <ChevronLeft className="h-3 w-3 shrink-0" />
                  </div>
                </div>
              );
            })}
          </div>
          {activePreview.length > 8 && (
            <p className="mt-2 text-center text-[10px] font-bold text-stone-500">
              و {(activePreview.length - 8).toLocaleString('fa-IR')} کارت دیگر…
            </p>
          )}
        </div>
      </section>

      {/* Header & Layout Settings */}
      <section className="rounded-3xl border border-stone-200 bg-white p-5 shadow-2xs">
        <h3 className="mb-3 text-sm font-black text-stone-900">تنظیمات تیتر و چیدمان بخش</h3>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-bold text-stone-600">برچسب کوچک بالای عنوان</label>
            <input
              value={draft.label}
              onChange={(e) => setDraft((p) => ({ ...p, label: e.target.value }))}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs font-bold outline-none focus:border-[var(--brand-primary)] focus:bg-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-stone-600">عنوان اصلی بخش</label>
            <input
              value={draft.title}
              onChange={(e) => setDraft((p) => ({ ...p, title: e.target.value }))}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs font-bold outline-none focus:border-[var(--brand-primary)] focus:bg-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-stone-600">تعداد ستون در دسکتاپ</label>
            <CustomSelect
              value={String(draft.columns)}
              onChange={(val) => {
                const n = Number(val);
                setDraft((p) => ({
                  ...p,
                  columns: (n === 2 || n === 3 || n === 4 || n === 5 || n === 6 ? n : 4) as 2 | 3 | 4 | 5 | 6,
                }));
              }}
              buttonClassName="rounded-xl py-2 text-xs"
              options={[
                { value: '2', label: '۲ ستون (بزرگ)' },
                { value: '3', label: '۳ ستون (متوسط)' },
                { value: '4', label: '۴ ستون (پیش‌فرض)' },
                { value: '5', label: '۵ ستون (جمع‌وجور)' },
                { value: '6', label: '۶ ستون (خیلی جمع‌وجور)' },
              ]}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-stone-600">ارتفاع / نسبت باکس</label>
            <CustomSelect
              value={draft.aspectRatio}
              onChange={(val) =>
                setDraft((p) => ({ ...p, aspectRatio: val as HomeCategoriesSettings['aspectRatio'] }))
              }
              buttonClassName="rounded-xl py-2 text-xs"
              options={[
                { value: '4/3', label: 'متوسط و جمع‌وجور (4:3)' },
                { value: '1/1', label: 'مربع (1:1)' },
                { value: '16/10', label: 'افقی کوتاه (16:10)' },
                { value: '4/5', label: 'بلند کلاسیک (4:5)' },
                { value: 'custom', label: 'ارتفاع دلخواه (پیکسلی)' },
              ]}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-stone-600">نحوه نمایش تصویر</label>
            <CustomSelect
              value={draft.imageFit}
              onChange={(val) => setDraft((p) => ({ ...p, imageFit: val === 'cover' ? 'cover' : 'contain' }))}
              buttonClassName="rounded-xl py-2 text-xs"
              options={[
                { value: 'contain', label: 'نمایش کامل عکس (بدون برش)' },
                { value: 'cover', label: 'پرکردن کامل کادر (cover)' },
              ]}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-stone-600">جایگاه عنوان دسته</label>
            <CustomSelect
              value={draft.labelPosition}
              onChange={(val) => setDraft((p) => ({ ...p, labelPosition: val === 'overlay' ? 'overlay' : 'below' }))}
              buttonClassName="rounded-xl py-2 text-xs"
              options={[
                { value: 'below', label: 'زیر عکس (بدون پوشاندن تصویر)' },
                { value: 'overlay', label: 'روی عکس (شیشه‌ای)' },
              ]}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-stone-600">چیدمان موبایل</label>
            <CustomSelect
              value={draft.mobileLayout}
              onChange={(val) => setDraft((p) => ({ ...p, mobileLayout: val === 'scroll' ? 'scroll' : 'grid' }))}
              buttonClassName="rounded-xl py-2 text-xs"
              options={[
                { value: 'grid', label: 'شبکه ۲ ستونه' },
                { value: 'scroll', label: 'اسکرول افقی جمع‌وجور' },
              ]}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-stone-600">رنگ پس‌زمینه کادر عکس</label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={draft.cardBgColor}
                onChange={(e) => setDraft((p) => ({ ...p, cardBgColor: e.target.value }))}
                className="h-9 w-11 shrink-0 cursor-pointer rounded-xl border border-stone-200 bg-white p-0.5"
              />
              <input
                dir="ltr"
                value={draft.cardBgColor}
                onChange={(e) => setDraft((p) => ({ ...p, cardBgColor: e.target.value }))}
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 font-mono text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white"
              />
            </div>
          </div>
          {draft.aspectRatio === 'custom' && (
            <div className="sm:col-span-2 lg:col-span-3">
              <label className="mb-1 flex items-center justify-between text-xs font-bold text-stone-600">
                <span>ارتفاع دلخواه باکس تصویر (پیکسل)</span>
                <span className="font-mono text-[var(--brand-primary)]">{draft.customHeight}px</span>
              </label>
              <input
                type="range"
                min={150}
                max={460}
                step={10}
                value={draft.customHeight}
                onChange={(e) => setDraft((p) => ({ ...p, customHeight: Number(e.target.value) }))}
                className="w-full accent-[var(--brand-primary)]"
              />
            </div>
          )}
          <div>
            <label className="mb-1 block text-xs font-bold text-stone-600">متن لینک «مشاهده همه»</label>
            <input
              value={draft.linkText}
              onChange={(e) => setDraft((p) => ({ ...p, linkText: e.target.value }))}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs font-bold outline-none focus:border-[var(--brand-primary)] focus:bg-white"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-bold text-stone-600">لینک مقصد «مشاهده همه»</label>
            <input
              dir="ltr"
              value={draft.linkHref}
              onChange={(e) => setDraft((p) => ({ ...p, linkHref: e.target.value }))}
              placeholder="/shop"
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 font-mono text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white"
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-3 border-t border-stone-100 pt-3">
            <div className="mb-2.5 text-xs font-extrabold text-stone-800">تنظیمات سایز فونت این بخش</div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { key: 'labelFontSize' as const, label: 'برچسب بالای عنوان', min: 10, max: 18, def: 12 },
                { key: 'titleFontSize' as const, label: 'تیتر اصلی بخش', min: 16, max: 36, def: 24 },
                { key: 'cardTitleFontSize' as const, label: 'عنوان کارت دسته', min: 10, max: 22, def: 14 },
                { key: 'cardSubtitleFontSize' as const, label: 'زیرعنوان کارت', min: 9, max: 16, def: 11 },
              ].map((fs) => {
                const val = draft[fs.key] ?? fs.def;
                return (
                  <div key={fs.key} className="rounded-xl border border-stone-200 bg-stone-50/70 p-2.5">
                    <div className="mb-1 flex items-center justify-between text-[11px] font-bold text-stone-700">
                      <span>{fs.label}</span>
                      <span className="font-mono text-[var(--brand-primary)]">{val}px</span>
                    </div>
                    <input
                      type="range"
                      min={fs.min}
                      max={fs.max}
                      step={1}
                      value={val}
                      onChange={(e) => setDraft((p) => ({ ...p, [fs.key]: Number(e.target.value) }))}
                      className="w-full accent-[var(--brand-primary)]"
                    />
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Cards List */}
      <section className="rounded-3xl border border-stone-200 bg-white p-5 shadow-2xs">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-black text-stone-900">
              کارت‌های دسته‌بندی ({draft.items.length.toLocaleString('fa-IR')} مورد)
            </h3>
            <p className="text-[11px] text-stone-500">
              برای هر کارت می‌توانید تصویر، عنوان، متن کوتاه، لینک مقصد و ترتیب نمایش را کامل تغییر دهید.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setDraft((p) => ({ ...p, items: seedFromFallback() }))}
              className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-stone-200 px-3 py-2 text-xs font-bold text-stone-600 transition hover:bg-stone-100"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              بازنشانی ۱۲ دسته پیش‌فرض
            </button>
            <button
              type="button"
              onClick={addItem}
              className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-stone-900 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[var(--brand-primary)]"
            >
              <Plus className="h-3.5 w-3.5" />
              افزودن کارت جدید
            </button>
          </div>
        </div>

        <div className="space-y-4">
          {draft.items.map((item, idx) => (
            <div
              key={item.id}
              className={`rounded-2xl border p-4 transition ${
                item.isActive ? 'border-stone-200 bg-stone-50/50' : 'border-dashed border-stone-300 bg-stone-100/60 opacity-75'
              }`}
            >
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-black text-stone-700">
                  کارت {(idx + 1).toLocaleString('fa-IR')}: {item.title || 'بدون عنوان'}
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  <div className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2 py-0.5 text-[10px] font-bold text-stone-600">
                    <span>ترتیب:</span>
                    <CustomSelect
                      value={String(idx + 1)}
                      onChange={(val) => moveItemToPosition(idx, Number(val))}
                      aria-label={`انتخاب ترتیب نمایش ${item.title}`}
                      className="!w-14"
                      searchable={false}
                      options={draft.items.map((_, posIdx) => ({
                        value: String(posIdx + 1),
                        label: (posIdx + 1).toLocaleString('fa-IR'),
                      }))}
                      buttonClassName="!rounded-md !border-0 !bg-transparent !px-1 !py-0.5 !text-[11px] !font-black !text-[var(--brand-primary)]"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveItem(idx, -1)}
                    title="انتقال به بالا"
                    className="cursor-pointer rounded-lg border border-stone-200 bg-white p-1.5 text-stone-600 hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)] disabled:opacity-30"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === draft.items.length - 1}
                    onClick={() => moveItem(idx, 1)}
                    title="انتقال به پایین"
                    className="cursor-pointer rounded-lg border border-stone-200 bg-white p-1.5 text-stone-600 hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)] disabled:opacity-30"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => updateItem(item.id, { isActive: !item.isActive })}
                    title={item.isActive ? 'مخفی کردن' : 'نمایش دادن'}
                    className={`cursor-pointer rounded-lg border p-1.5 ${
                      item.isActive
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                        : 'border-stone-200 bg-white text-stone-500'
                    }`}
                  >
                    {item.isActive ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => removeItem(item.id)}
                    title="حذف کارت"
                    className="cursor-pointer rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-600 hover:bg-rose-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                <AdminImageField
                  label="تصویر کارت"
                  value={item.imageUrl}
                  apiBase={apiBase}
                  token={token}
                  onChange={(url) => updateItem(item.id, { imageUrl: url })}
                  onBusyChange={() => {}}
                />
                <div className="grid gap-2.5">
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-stone-600">عنوان کارت</label>
                    <input
                      value={item.title}
                      onChange={(e) => updateItem(item.id, { title: e.target.value })}
                      className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-bold outline-none focus:border-[var(--brand-primary)]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-stone-600">زیرتیتر / متن کوتاه</label>
                    <input
                      value={item.subtitle}
                      onChange={(e) => updateItem(item.id, { subtitle: e.target.value })}
                      placeholder="مثلاً: بیش از ۱۲۰ مدل جدید"
                      className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs outline-none focus:border-[var(--brand-primary)]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-stone-600">لینک مقصد</label>
                    <input
                      dir="ltr"
                      value={item.href}
                      onChange={(e) => updateItem(item.id, { href: e.target.value })}
                      placeholder="/chador"
                      className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 font-mono text-xs outline-none focus:border-[var(--brand-primary)]"
                    />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Home New Products Tabs */}
      <section className="space-y-4 rounded-2xl border border-stone-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-black text-stone-900">تب‌های محصولات جدید صفحه اصلی</h3>
            <p className="mt-0.5 text-[11px] text-stone-500">
              ترتیب، عنوان و دسته‌بندی تب‌های بالای بخش «محصولات جدید فروشگاه» (مثل همه، چادر، مانتو و عبا) را مدیریت کنید.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={addProductTab}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-bold text-stone-700 transition hover:bg-stone-50"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>افزودن تب</span>
            </button>
            <button
              type="button"
              disabled={savingTabs}
              onClick={() => void saveProductTabs()}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--brand-primary)] px-4 py-2 text-xs font-bold text-white transition hover:bg-[var(--brand-primary-hover)] disabled:opacity-60"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{savingTabs ? 'در حال ذخیره...' : 'ذخیره تب‌ها'}</span>
            </button>
          </div>
        </div>

        <div className="space-y-2">
          {productTabs.map((tab, index) => {
            const hasKnownSlug =
              !tab.categorySlug || categoryOptions.some((c) => c.slug === tab.categorySlug);
            return (
              <div
                key={tab.id}
                className="grid grid-cols-1 gap-2 rounded-xl border border-stone-200 bg-stone-50/70 p-3 md:grid-cols-[auto_1fr_1.3fr_auto_auto] md:items-center"
              >
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={index === 0}
                    onClick={() => moveProductTab(index, -1)}
                    aria-label="جابه‌جایی به بالا"
                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-600 transition hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-35"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={index === productTabs.length - 1}
                    onClick={() => moveProductTab(index, 1)}
                    aria-label="جابه‌جایی به پایین"
                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-600 transition hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-35"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                </div>

                <input
                  type="text"
                  value={tab.label}
                  onChange={(e) => updateProductTab(index, 'label', e.target.value)}
                  placeholder="عنوان تب (مثلاً همه)"
                  className="h-10 rounded-lg border border-stone-200 bg-white px-3 py-2 text-base font-bold text-stone-900 outline-none focus:border-[var(--brand-primary)] sm:text-xs"
                />

                <CustomSelect
                  value={tab.categorySlug}
                  onChange={(val) => updateProductTab(index, 'categorySlug', val)}
                  aria-label={`دسته‌بندی تب ${tab.label}`}
                  searchable
                  options={[
                    { value: '', label: 'همه محصولات (جدیدترین‌ها)' },
                    ...(!hasKnownSlug
                      ? [{ value: tab.categorySlug, label: `${tab.categorySlug} (نامک دستی)` }]
                      : []),
                    ...categoryOptions.map((cat) => ({
                      value: cat.slug,
                      label: cat.parentId ? `↳ ${cat.name}` : cat.name,
                      description: cat.slug,
                    })),
                  ]}
                  buttonClassName="!h-9 !rounded-lg !bg-white !px-3 !py-0 !text-xs !font-bold"
                />

                <label className="flex cursor-pointer items-center gap-2 px-1 text-xs font-bold text-stone-700">
                  <input
                    type="checkbox"
                    checked={tab.enabled}
                    onChange={(e) => updateProductTab(index, 'enabled', e.target.checked)}
                    className="h-4 w-4 accent-[var(--brand-primary)]"
                  />
                  فعال
                </label>

                <button
                  type="button"
                  onClick={() => removeProductTab(index)}
                  aria-label="حذف تب"
                  className="justify-self-start rounded-lg p-2 text-stone-400 transition hover:bg-red-50 hover:text-red-600 sm:justify-self-end"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            );
          })}
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold text-stone-700">
            پیام وقتی دسته‌بندی محصولی ندارد
          </label>
          <input
            type="text"
            value={emptyText}
            onChange={(e) => setEmptyText(e.target.value)}
            className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white"
          />
        </div>
      </section>
    </div>
  );
}

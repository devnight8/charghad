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
  apiBase,
  token,
  onRefresh,
}: {
  settings: Record<string, Record<string, unknown>>;
  apiBase: string;
  token: string;
  onRefresh: () => Promise<void> | void;
}) {
  const [draft, setDraft] = useState<HomeCategoriesSettings>(() => ({
    ...DEFAULT_HOME_CATEGORIES,
    items: seedFromFallback(),
  }));
  const [saving, setSaving] = useState(false);
  const lastRemoteSig = useRef<string>('');

  useEffect(() => {
    const saved = settings.homeCategories as Partial<HomeCategoriesSettings> | undefined;
    if (!saved || typeof saved !== 'object') return;
    const sig = JSON.stringify(saved);
    if (sig === lastRemoteSig.current) return;
    lastRemoteSig.current = sig;
    const cols = saved.columns === 2 || saved.columns === 3 || saved.columns === 4 ? saved.columns : 4;
    setDraft({
      label: typeof saved.label === 'string' && saved.label.trim() ? saved.label : DEFAULT_HOME_CATEGORIES.label,
      title: typeof saved.title === 'string' && saved.title.trim() ? saved.title : DEFAULT_HOME_CATEGORIES.title,
      linkText: typeof saved.linkText === 'string' && saved.linkText.trim() ? saved.linkText : DEFAULT_HOME_CATEGORIES.linkText,
      linkHref: typeof saved.linkHref === 'string' && saved.linkHref.trim() ? saved.linkHref : DEFAULT_HOME_CATEGORIES.linkHref,
      columns: cols,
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
        <div className="bg-stone-50 p-5">
          <div className="mb-4 flex items-end justify-between gap-3">
            <div>
              <span className="text-[10px] font-bold text-[#A16207]">{draft.label}</span>
              <h4 className="text-base font-black text-stone-900">{draft.title}</h4>
            </div>
            <span className="flex items-center gap-1 text-[10px] font-bold text-stone-600">
              {draft.linkText}
              <ChevronLeft className="h-3 w-3" />
            </span>
          </div>
          <div className={`grid gap-3 ${colClass}`}>
            {activePreview.slice(0, 8).map((card) => (
              <div key={card.id} className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-stone-200">
                {card.imageUrl && (
                  <img src={card.imageUrl} alt={card.title} className="h-full w-full object-cover" />
                )}
                <div className="absolute inset-x-1.5 bottom-1.5 flex items-center justify-between rounded-xl bg-black/55 px-2.5 py-1.5 text-white backdrop-blur-md">
                  <div className="min-w-0">
                    <div className="truncate text-[11px] font-black">{card.title}</div>
                    {card.subtitle && <div className="truncate text-[9px] text-stone-200">{card.subtitle}</div>}
                  </div>
                  <ChevronLeft className="h-3 w-3 shrink-0" />
                </div>
              </div>
            ))}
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
              onChange={(val) =>
                setDraft((p) => ({ ...p, columns: (Number(val) === 2 ? 2 : Number(val) === 3 ? 3 : 4) as 2 | 3 | 4 }))
              }
              buttonClassName="rounded-xl py-2 text-xs"
              options={[
                { value: '2', label: '۲ ستون (بزرگ)' },
                { value: '3', label: '۳ ستون (متوسط)' },
                { value: '4', label: '۴ ستون (پیش‌فرض)' },
              ]}
            />
          </div>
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
                <div className="flex items-center gap-1.5">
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
    </div>
  );
}

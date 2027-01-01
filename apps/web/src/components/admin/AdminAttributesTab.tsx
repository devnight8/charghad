'use client';

import React, { useState } from 'react';
import { AlertTriangle, Palette, Plus, Ruler, ShieldCheck, SlidersHorizontal, Sparkles, Trash2, Type, X } from 'lucide-react';
import { toast } from 'sonner';
import { CustomSelect } from '@/components/admin/CustomSelect';

export interface AdminAttributeValueRow {
  id: string;
  label: string;
  slug: string;
  hexColor?: string | null;
  variantsCount?: number;
  productsCount?: number;
}

export interface AdminAttributeRow {
  id: string;
  name: string;
  slug: string;
  displayType: 'PILL' | 'COLOR_SWATCH' | 'TEXT';
  values: AdminAttributeValueRow[];
}

const DISPLAY_TYPE_META: Record<
  AdminAttributeRow['displayType'],
  { label: string; desc: string; icon: React.ReactNode }
> = {
  PILL: {
    label: 'دکمه / سایز (PILL)',
    desc: 'مناسب قدبندی (۱۵۰ تا ۱۷۰) و قواره',
    icon: <Ruler className="h-3.5 w-3.5 text-[var(--brand-primary)]" />,
  },
  COLOR_SWATCH: {
    label: 'پالت رنگ (COLOR_SWATCH)',
    desc: 'نمایش دایره رنگ واقعی در کارت و صفحه محصول',
    icon: <Palette className="h-3.5 w-3.5 text-amber-500" />,
  },
  TEXT: {
    label: 'متن / مشخصه (TEXT)',
    desc: 'مناسب جنس پارچه، فصل و ویژگی‌های متنی',
    icon: <Type className="h-3.5 w-3.5 text-indigo-500" />,
  },
};

export function AdminAttributesTab({
  attributes,
  apiBase,
  token,
  onRefresh,
}: {
  attributes: AdminAttributeRow[];
  apiBase: string;
  token: string;
  onRefresh: () => void;
}) {
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [displayType, setDisplayType] = useState<AdminAttributeRow['displayType']>('PILL');
  const [creating, setCreating] = useState(false);

  // Per-attribute new value inputs
  const [valInputs, setValInputs] = useState<
    Record<string, { label: string; slug: string; hexColor: string }>
  >({});
  const [cleanupPreview, setCleanupPreview] = useState<{
    attributeId: string;
    attributeName: string;
    unused: Array<{ id: string; label: string; slug: string }>;
    keptCount: number;
  } | null>(null);
  const [cleanupLoadingId, setCleanupLoadingId] = useState<string | null>(null);
  const [cleaningUp, setCleaningUp] = useState(false);

  const handleCreateAttribute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !slug.trim()) {
      toast.error('نام فارسی و نامک انگلیسی ویژگی را وارد کنید.');
      return;
    }
    setCreating(true);
    try {
      const res = await fetch(`${apiBase}/admin/attributes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          name: name.trim(),
          slug: slug.trim().toLowerCase(),
          displayType,
        }),
      });
      if (!res.ok) throw new Error();
      toast.success(`ویژگی «${name.trim()}» با موفقیت تعریف شد.`);
      setName('');
      setSlug('');
      onRefresh();
    } catch {
      toast.error('خطا در ایجاد ویژگی (نامک انگلیسی نباید تکراری باشد).');
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteAttribute = async (attr: AdminAttributeRow) => {
    if (!window.confirm(`آیا از حذف ویژگی «${attr.name}» و همه مقادیر آن مطمئن هستید؟`)) return;
    try {
      const res = await fetch(`${apiBase}/admin/attributes/${attr.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        toast.error(typeof err?.message === 'string' ? err.message : 'حذف ویژگی انجام نشد.');
        return;
      }
      toast.success(`ویژگی «${attr.name}» حذف شد.`);
      onRefresh();
    } catch {
      toast.error('خطا در ارتباط با سرور هنگام حذف ویژگی.');
    }
  };

  const handleAddValue = async (attr: AdminAttributeRow, e: React.FormEvent) => {
    e.preventDefault();
    const cur = valInputs[attr.id] || { label: '', slug: '', hexColor: '#1C1917' };
    if (!cur.label.trim()) {
      toast.error('عنوان مقدار (مثلاً ۱۶۵ یا مشکی) را وارد کنید.');
      return;
    }
    const finalSlug = cur.slug.trim() || `val-${Date.now().toString().slice(-5)}`;
    try {
      const res = await fetch(`${apiBase}/admin/attributes/${attr.id}/values`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          label: cur.label.trim(),
          slug: finalSlug,
          hexColor: attr.displayType === 'COLOR_SWATCH' ? cur.hexColor || '#1C1917' : undefined,
        }),
      });
      if (res.ok) {
        toast.success(`مقدار «${cur.label.trim()}» به ${attr.name} اضافه شد.`);
        setValInputs((prev) => ({
          ...prev,
          [attr.id]: { label: '', slug: '', hexColor: '#1C1917' },
        }));
        onRefresh();
      } else {
        const err = await res.json().catch(() => null);
        toast.error(
          typeof err?.message === 'string'
            ? err.message
            : 'خطا در افزودن مقدار (ممکن است نامک تکراری باشد).',
        );
      }
    } catch {
      toast.error('خطا در ارتباط با سرور هنگام افزودن مقدار.');
    }
  };

  const handleDeleteValue = async (val: AdminAttributeValueRow) => {
    if (typeof val.variantsCount === 'number' && val.variantsCount > 0) {
      toast.warning(
        `«${val.label}» در ${val.variantsCount.toLocaleString('fa-IR')} تنوع (${(val.productsCount ?? 0).toLocaleString('fa-IR')} محصول) استفاده می‌شود و برای حفظ اطلاعات محصولات قفل است.`,
      );
      return;
    }
    try {
      const res = await fetch(`${apiBase}/admin/attributes/values/${val.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        toast.error(
          typeof data?.message === 'string' ? data.message : 'حذف مقدار ویژگی انجام نشد.',
        );
        return;
      }
      toast.success(`مقدار «${val.label}» حذف شد.`);
      onRefresh();
    } catch {
      toast.error('خطا در ارتباط با سرور.');
    }
  };

  const handlePreviewCleanup = async (attr: AdminAttributeRow) => {
    setCleanupLoadingId(attr.id);
    try {
      const res = await fetch(`${apiBase}/admin/attributes/${attr.id}/cleanup-unused`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ dryRun: true }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        toast.error(
          res.status === 404
            ? 'قابلیت پاک‌سازی امن هنوز روی سرور فعال نشده (پچ v2.9.2 را بررسی کنید).'
            : typeof data?.message === 'string'
              ? data.message
              : 'بررسی مقادیر بلااستفاده انجام نشد.',
        );
        return;
      }
      const unusedList = Array.isArray(data?.unused) ? data.unused : [];
      if (unusedList.length === 0) {
        toast.success(`همه مقادیر «${attr.name}» در محصولات (شامل پیش‌نویس‌ها) فعال هستند.`);
        return;
      }
      setCleanupPreview({
        attributeId: attr.id,
        attributeName: attr.name,
        unused: unusedList,
        keptCount: Number(data?.keptCount || 0),
      });
    } catch {
      toast.error('خطای شبکه هنگام بررسی مقادیر بلااستفاده.');
    } finally {
      setCleanupLoadingId(null);
    }
  };

  const handleConfirmCleanup = async () => {
    if (!cleanupPreview) return;
    setCleaningUp(true);
    try {
      const res = await fetch(
        `${apiBase}/admin/attributes/${cleanupPreview.attributeId}/cleanup-unused`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ dryRun: false }),
        },
      );
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        toast.error(
          typeof data?.message === 'string' ? data.message : 'پاک‌سازی مقادیر بلااستفاده انجام نشد.',
        );
        return;
      }
      toast.success(
        `${Number(data?.deletedCount || 0).toLocaleString('fa-IR')} مقدار بلااستفاده از «${cleanupPreview.attributeName}» پاک‌سازی شد.`,
      );
      setCleanupPreview(null);
      onRefresh();
    } catch {
      toast.error('خطای شبکه هنگام حذف مقادیر بلااستفاده.');
    } finally {
      setCleaningUp(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Create New Attribute Card */}
      <form
        noValidate
        onSubmit={handleCreateAttribute}
        className="space-y-4 rounded-3xl border border-stone-200/90 bg-white p-6 shadow-2xs"
      >
        <div>
          <h2 className="flex items-center gap-2 text-base font-black text-stone-900">
            <SlidersHorizontal className="h-5 w-5 text-[var(--brand-primary)]" />
            تعریف ویژگی جدید برای محصولات (قدبندی، رنگ، جنس پارچه، قواره و...)
          </h2>
          <p className="mt-0.5 text-xs text-stone-500">
            ویژگی‌هایی که اینجا تعریف می‌کنید در فیلترهای فروشگاه، تنوع محصولات و فرم افزودن محصول نمایش داده می‌شوند.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-bold text-stone-700">نام ویژگی</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="مثلاً جنس پارچه"
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-stone-700">نامک انگلیسی (Slug)</label>
            <input
              type="text"
              dir="ltr"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="fabric-type"
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 font-mono text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-stone-700">نوع نمایش در سایت</label>
            <CustomSelect
              value={displayType}
              onChange={(val) => setDisplayType(val as AdminAttributeRow['displayType'])}
              buttonClassName="rounded-xl py-2 text-xs"
              options={[
                { value: 'PILL', label: 'دکمه / سایز (PILL)' },
                { value: 'COLOR_SWATCH', label: 'پالت رنگ (COLOR_SWATCH)' },
                { value: 'TEXT', label: 'متن / مشخصه (TEXT)' },
              ]}
            />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              disabled={creating}
              className="inline-flex h-[38px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[var(--brand-primary)] px-4 text-xs font-bold text-white shadow-sm transition hover:bg-[var(--brand-primary-hover)] disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              {creating ? 'در حال ثبت...' : 'ایجاد ویژگی'}
            </button>
          </div>
        </div>
      </form>

      {/* Dry-run Cleanup Preview Banner */}
      {cleanupPreview && (
        <section className="space-y-3 rounded-3xl border border-amber-300 bg-amber-50 p-5 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-sm font-black text-amber-950">
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700" />
                <span>
                  پیش‌نمایش پاک‌سازی «{cleanupPreview.attributeName}» —{' '}
                  {cleanupPreview.unused.length.toLocaleString('fa-IR')} مقدار بلااستفاده
                </span>
              </div>
              <p className="mt-1 text-xs text-amber-900/90">
                بررسی کامل روی <b>همه محصولات</b> (منتشرشده، پیش‌نویس و بایگانی) انجام شد.{' '}
                <b>{cleanupPreview.keptCount.toLocaleString('fa-IR')}</b> مقدار فعال حفظ می‌شوند و فقط موارد زیر حذف
                خواهند شد:
              </p>
            </div>
            <button
              type="button"
              onClick={() => setCleanupPreview(null)}
              disabled={cleaningUp}
              className="cursor-pointer rounded-xl border border-amber-300 bg-white px-3 py-1.5 text-xs font-bold text-amber-900 hover:bg-amber-100"
            >
              انصراف
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {cleanupPreview.unused.map((u) => (
              <span
                key={u.id}
                className="rounded-xl border border-dashed border-rose-300 bg-white px-3 py-1.5 text-xs font-bold text-rose-700"
              >
                {u.label}
              </span>
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => void handleConfirmCleanup()}
              disabled={cleaningUp}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-rose-700 disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              {cleaningUp
                ? 'در حال پاک‌سازی...'
                : `تایید و حذف ${cleanupPreview.unused.length.toLocaleString('fa-IR')} مقدار بلااستفاده`}
            </button>
          </div>
        </section>
      )}

      {/* Attributes List + Inline Values Management */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {attributes.map((attr) => {
          const meta = DISPLAY_TYPE_META[attr.displayType] ?? DISPLAY_TYPE_META.TEXT;
          const attrValues = Array.isArray(attr.values) ? attr.values : [];
          const hasCounts = attrValues.some((v) => typeof v.variantsCount === 'number');
          const unusedCount = hasCounts
            ? attrValues.filter((v) => (v.variantsCount ?? 0) === 0).length
            : 0;
          const curVal = valInputs[attr.id] || { label: '', slug: '', hexColor: '#1C1917' };

          return (
            <div
              key={attr.id}
              className="flex flex-col justify-between rounded-3xl border border-stone-200/90 bg-white p-5 shadow-2xs"
            >
              <div>
                <div className="mb-3 flex flex-wrap items-start justify-between gap-2 border-b border-stone-100 pb-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-sm font-black text-stone-900">
                      {meta.icon}
                      <span className="break-words">{attr.name}</span>
                      <span className="break-all rounded-lg bg-stone-100 px-2 py-0.5 font-mono text-[10px] font-normal text-stone-500">
                        {attr.slug}
                      </span>
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-stone-400">
                      <span>
                        {meta.label} • {attrValues.length.toLocaleString('fa-IR')} مقدار تعریف‌شده
                      </span>
                      {unusedCount > 0 && (
                        <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800 ring-1 ring-amber-200">
                          {unusedCount.toLocaleString('fa-IR')} بلااستفاده
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {unusedCount > 0 && (
                      <button
                        type="button"
                        disabled={cleanupLoadingId === attr.id}
                        onClick={() => void handlePreviewCleanup(attr)}
                        className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-xl border border-amber-200 bg-amber-50 px-2.5 text-[11px] font-bold text-amber-800 transition hover:bg-amber-100 disabled:opacity-50"
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        {cleanupLoadingId === attr.id
                          ? 'در حال بررسی...'
                          : `پاک‌سازی (${unusedCount.toLocaleString('fa-IR')})`}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDeleteAttribute(attr)}
                      aria-label={`حذف ویژگی ${attr.name}`}
                      className="cursor-pointer rounded-xl bg-rose-50 p-2 text-rose-500 transition hover:bg-rose-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Existing Values Pills */}
                <div className="mb-4 flex flex-wrap gap-2">
                  {attrValues.length === 0 ? (
                    <span className="text-xs text-stone-400">هنوز مقداری برای این ویژگی ثبت نشده است.</span>
                  ) : (
                    attrValues.map((val) => {
                      const usedVariants = typeof val.variantsCount === 'number' ? val.variantsCount : null;
                      const isUsed = usedVariants !== null && usedVariants > 0;
                      const isUnused = usedVariants === 0;
                      return (
                        <span
                          key={val.id}
                          className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold ${
                            isUnused
                              ? 'border-dashed border-amber-300 bg-amber-50/50 text-stone-600'
                              : 'border-stone-200 bg-stone-50 text-stone-800'
                          }`}
                        >
                          {val.hexColor && (
                            <span
                              className="h-3.5 w-3.5 rounded-full border border-black/15"
                              style={{ backgroundColor: val.hexColor }}
                            />
                          )}
                          <span>{val.label}</span>
                          {usedVariants !== null && (
                            <span
                              title={
                                isUsed
                                  ? `فعال در ${usedVariants.toLocaleString('fa-IR')} تنوع از ${(val.productsCount ?? 0).toLocaleString('fa-IR')} محصول`
                                  : 'در هیچ محصولی (حتی پیش‌نویس) استفاده نشده'
                              }
                              className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                                isUsed
                                  ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                                  : 'bg-amber-100/80 text-amber-800'
                              }`}
                            >
                              {isUsed
                                ? `${(val.productsCount ?? usedVariants).toLocaleString('fa-IR')} محصول`
                                : '۰'}
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => void handleDeleteValue(val)}
                            aria-label={isUsed ? `قفل‌شده: ${val.label}` : `حذف ${val.label}`}
                            title={
                              isUsed
                                ? 'این مقدار در حال استفاده است و برای حفظ تنوع محصولات قفل شده'
                                : `حذف ${val.label}`
                            }
                            className={`cursor-pointer rounded-full p-1 transition ${
                              isUsed
                                ? 'text-emerald-600/70 hover:bg-emerald-50 hover:text-emerald-700'
                                : 'text-stone-400 hover:bg-rose-50 hover:text-rose-600'
                            }`}
                          >
                            {isUsed ? (
                              <ShieldCheck className="h-3.5 w-3.5" />
                            ) : (
                              <X className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </span>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Inline Add Value Form */}
              <form
                noValidate
                onSubmit={(e) => handleAddValue(attr, e)}
                className="flex flex-wrap items-center gap-2 border-t border-stone-100 pt-3"
              >
                {attr.displayType === 'COLOR_SWATCH' && (
                  <input
                    type="color"
                    value={curVal.hexColor}
                    onChange={(e) =>
                      setValInputs((p) => ({
                        ...p,
                        [attr.id]: { ...curVal, hexColor: e.target.value },
                      }))
                    }
                    title="انتخاب رنگ"
                    className="h-9 w-10 cursor-pointer rounded-lg border border-stone-200 p-0.5"
                  />
                )}
                <input
                  type="text"
                  value={curVal.label}
                  onChange={(e) =>
                    setValInputs((p) => ({
                      ...p,
                      [attr.id]: { ...curVal, label: e.target.value },
                    }))
                  }
                  placeholder={`افزودن مقدار جدید به ${attr.name}...`}
                  className="min-w-[140px] flex-1 rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white"
                />
                <input
                  type="text"
                  dir="ltr"
                  value={curVal.slug}
                  onChange={(e) =>
                    setValInputs((p) => ({
                      ...p,
                      [attr.id]: { ...curVal, slug: e.target.value },
                    }))
                  }
                  placeholder="slug (اختیاری)"
                  className="w-28 rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 font-mono text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white"
                />
                <button
                  type="submit"
                  className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-[#1C1917] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[var(--brand-primary)]"
                >
                  <Plus className="h-3.5 w-3.5" /> افزودن
                </button>
              </form>
            </div>
          );
        })}
      </div>
    </div>
  );
}

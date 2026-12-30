'use client';

import React, { useState } from 'react';
import { Palette, Plus, Ruler, SlidersHorizontal, Trash2, Type, X } from 'lucide-react';
import { toast } from 'sonner';
import { CustomSelect } from '@/components/admin/CustomSelect';

export interface AdminAttributeValueRow {
  id: string;
  label: string;
  slug: string;
  hexColor?: string | null;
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
        toast.error('خطا در افزودن مقدار (ممکن است نامک تکراری باشد).');
      }
    } catch {
      toast.error('خطا در ارتباط با سرور هنگام افزودن مقدار.');
    }
  };

  const handleDeleteValue = async (valueId: string) => {
    try {
      const res = await fetch(`${apiBase}/admin/attributes/values/${valueId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        toast.error('حذف مقدار ویژگی انجام نشد.');
        return;
      }
      toast.info('مقدار ویژگی حذف شد.');
      onRefresh();
    } catch {
      toast.error('خطا در ارتباط با سرور.');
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

      {/* Attributes List + Inline Values Management */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {attributes.map((attr) => {
          const meta = DISPLAY_TYPE_META[attr.displayType] ?? DISPLAY_TYPE_META.TEXT;
          const attrValues = Array.isArray(attr.values) ? attr.values : [];
          const curVal = valInputs[attr.id] || { label: '', slug: '', hexColor: '#1C1917' };

          return (
            <div
              key={attr.id}
              className="flex flex-col justify-between rounded-3xl border border-stone-200/90 bg-white p-5 shadow-2xs"
            >
              <div>
                <div className="mb-3 flex items-start justify-between gap-2 border-b border-stone-100 pb-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-sm font-black text-stone-900">
                      {meta.icon}
                      <span className="break-words">{attr.name}</span>
                      <span className="break-all rounded-lg bg-stone-100 px-2 py-0.5 font-mono text-[10px] font-normal text-stone-500">
                        {attr.slug}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-stone-400">
                      {meta.label} • {attrValues.length} مقدار تعریف‌شده
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteAttribute(attr)}
                    aria-label={`حذف ویژگی ${attr.name}`}
                    className="cursor-pointer rounded-xl bg-rose-50 p-2 text-rose-500 transition hover:bg-rose-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* Existing Values Pills */}
                <div className="mb-4 flex flex-wrap gap-2">
                  {attrValues.length === 0 ? (
                    <span className="text-xs text-stone-400">هنوز مقداری برای این ویژگی ثبت نشده است.</span>
                  ) : (
                    attrValues.map((val) => (
                      <span
                        key={val.id}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-bold text-stone-800"
                      >
                        {val.hexColor && (
                          <span
                            className="h-3.5 w-3.5 rounded-full border border-black/15"
                            style={{ backgroundColor: val.hexColor }}
                          />
                        )}
                        <span>{val.label}</span>
                        <button
                          type="button"
                          onClick={() => handleDeleteValue(val.id)}
                          aria-label={`حذف ${val.label}`}
                          className="cursor-pointer rounded-full p-1 text-stone-400 transition hover:bg-rose-50 hover:text-rose-600"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </span>
                    ))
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

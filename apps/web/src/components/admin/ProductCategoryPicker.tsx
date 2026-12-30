'use client';

import { useState } from 'react';
import { toast } from 'sonner';

export interface ProductCategoryOption {
  id: string;
  name: string;
  parentId?: string | null;
}

export function ProductCategoryPicker({ categories, selectedIds, onChange, apiBase, token, compact = false }: {
  categories: ProductCategoryOption[];
  selectedIds: string[];
  onChange: (ids: string[]) => void;
  apiBase: string;
  token: string;
  compact?: boolean;
}) {
  const [created, setCreated] = useState<ProductCategoryOption[]>([]);
  const [parentId, setParentId] = useState('');
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [saving, setSaving] = useState(false);
  const options = [...new Map([...categories, ...created].map((category) => [category.id, category])).values()];
  const byId = new Map(options.map((category) => [category.id, category]));
  const roots = options.filter((category) => !category.parentId || !byId.has(category.parentId));

  const selectCategory = (category: ProductCategoryOption, selected: boolean) => {
    const next = new Set(selectedIds);
    const visited = new Set<string>();
    if (selected) {
      let current: ProductCategoryOption | undefined = category;
      while (current && !visited.has(current.id)) {
        visited.add(current.id);
        next.add(current.id);
        current = current.parentId ? byId.get(current.parentId) : undefined;
      }
    } else {
      const remove = (id: string) => {
        if (visited.has(id)) return;
        visited.add(id);
        next.delete(id);
        options.filter((item) => item.parentId === id).forEach((item) => remove(item.id));
      };
      remove(category.id);
    }
    onChange([...next]);
  };

  const createSubcategory = async () => {
    if (saving) return;
    if (!parentId || !name.trim() || !slug.trim()) {
      toast.error('دسته والد، نام و نامک زیردسته را وارد کنید.');
      return;
    }
    setSaving(true);
    try {
      const response = await fetch(`${apiBase}/admin/categories`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ parentId, name: name.trim(), slug: slug.trim() }),
      });
      if (!response.ok) throw new Error('ذخیره زیردسته انجام نشد؛ نامک باید یکتا باشد.');
      const category: ProductCategoryOption = await response.json();
      setCreated((current) => [...current, category]);
      selectCategory(category, true);
      setParentId('');
      setName('');
      setSlug('');
      toast.success('زیردسته ساخته و برای محصول انتخاب شد.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'خطا در ارتباط با سرور.');
    } finally {
      setSaving(false);
    }
  };

  const renderCategory = (category: ProductCategoryOption, ancestors: string[] = []) => {
    if (ancestors.includes(category.id)) return null;
    const children = options.filter((item) => item.parentId === category.id);
    return (
      <div key={category.id} className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex min-h-10 max-w-full cursor-pointer items-center gap-2 rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs font-bold text-stone-700 has-[:checked]:border-[var(--brand-primary)] has-[:checked]:bg-pink-50">
            <input type="checkbox" checked={selectedIds.includes(category.id)} onChange={(event) => selectCategory(category, event.target.checked)} className="h-4 w-4 shrink-0 accent-[var(--brand-primary)]" />
            <span className="break-words">{category.name}</span>
          </label>
          <button type="button" disabled={saving} onClick={() => setParentId(category.id)} className="min-h-9 rounded-lg px-2 py-1 text-[11px] font-bold text-[var(--brand-primary)] hover:bg-pink-50 disabled:opacity-50" aria-label={`افزودن زیردسته به ${category.name}`}>
            + زیردسته
          </button>
        </div>
        {children.length > 0 && (
          <div className="ms-2.5 space-y-2 border-s border-pink-200 ps-2.5 sm:ms-4 sm:ps-4">
            {children.map((child) => renderCategory(child, [...ancestors, category.id]))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="@container space-y-3">
      <p className="text-[11px] text-stone-500">زیردسته‌ها زیر دسته والد نمایش داده می‌شوند. انتخاب زیردسته، دسته‌های والد آن را هم انتخاب می‌کند.</p>
      <div className={`grid items-start gap-3 ${compact ? 'grid-cols-1 @md:grid-cols-2' : 'grid-cols-1 @md:grid-cols-2 @3xl:grid-cols-3'}`}>
        {roots.map((category) => renderCategory(category))}
      </div>
      {!options.length && <p className="text-xs text-stone-500">ابتدا در بخش مدیریت دسته‌بندی‌ها، یک دسته اصلی بسازید.</p>}
      {parentId && (
        <div className="space-y-3 rounded-xl border border-pink-200 bg-pink-50 p-3">
          <p className="text-xs font-bold">زیردسته جدید برای «{byId.get(parentId)?.name}»</p>
          <div className="grid grid-cols-1 gap-3 @sm:grid-cols-2">
            <label className="space-y-1 text-xs">نام زیردسته
              <input autoFocus value={name} onChange={(event) => setName(event.target.value)} disabled={saving} className="w-full rounded-lg border border-stone-200 bg-white p-2 text-base sm:text-xs" />
            </label>
            <label className="space-y-1 text-xs">نامک یکتا
              <input dir="ltr" value={slug} onChange={(event) => setSlug(event.target.value)} disabled={saving} className="w-full rounded-lg border border-stone-200 bg-white p-2 text-base sm:text-xs" />
            </label>
          </div>
          <p className="text-[11px] text-stone-500">زیردسته بلافاصله در فروشگاه ذخیره می‌شود؛ برای ثبت ارتباطش با محصول، محصول را نیز ذخیره کنید.</p>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" disabled={saving} onClick={createSubcategory} className="min-h-10 rounded-lg bg-[var(--brand-primary)] px-3.5 py-2 text-xs font-bold text-white disabled:opacity-50">{saving ? 'در حال ذخیره…' : 'ساخت و انتخاب زیردسته'}</button>
            <button type="button" disabled={saving} onClick={() => { setParentId(''); setName(''); setSlug(''); }} className="min-h-10 rounded-lg px-3.5 py-2 text-xs font-bold text-stone-600 hover:bg-white">انصراف</button>
          </div>
        </div>
      )}
    </div>
  );
}

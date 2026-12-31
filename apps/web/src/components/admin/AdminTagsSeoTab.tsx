'use client';

import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ExternalLink,
  HelpCircle,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Tag as TagIcon,
  Trash2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { toEnglishSlug } from '@/lib/persian-slug';
import { readAdminCacheSection, writeAdminCacheSection } from '@/lib/admin-cache';
import { ProductRichTextEditor } from './ProductRichTextEditor';
import { SeoScoreAnalyzer } from './SeoScoreAnalyzer';

export interface AdminTagFaq {
  question: string;
  answer: string;
}

export interface AdminTagRow {
  id: string;
  name: string;
  slug: string;
  imageUrl?: string | null;
  description?: string | null;
  seoTitle?: string | null;
  seoDescription?: string | null;
  seoH1?: string | null;
  seoFocusKeyword?: string | null;
  seoCanonical?: string | null;
  seoNoIndex: boolean;
  seoFaqs: AdminTagFaq[];
  sortOrder: number;
  isActive: boolean;
  productCount: number;
}

interface TagDraft {
  id?: string;
  name: string;
  slug: string;
  imageUrl: string;
  description: string;
  seoTitle: string;
  seoDescription: string;
  seoH1: string;
  seoFocusKeyword: string;
  seoCanonical: string;
  seoNoIndex: boolean;
  seoFaqs: AdminTagFaq[];
  sortOrder: number;
  isActive: boolean;
  productCount: number;
}

const EMPTY_DRAFT: TagDraft = {
  name: '',
  slug: '',
  imageUrl: '',
  description: '',
  seoTitle: '',
  seoDescription: '',
  seoH1: '',
  seoFocusKeyword: '',
  seoCanonical: '',
  seoNoIndex: true,
  seoFaqs: [],
  sortOrder: 0,
  isActive: true,
  productCount: 0,
};

export function AdminTagsSeoTab({
  apiBase,
  token,
  onCountChange,
}: {
  apiBase: string;
  token: string;
  onCountChange?: (count: number) => void;
}) {
  const [tags, setTags] = useState<AdminTagRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'index' | 'noindex' | 'empty' | 'incomplete'>('all');
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<TagDraft | null>(null);
  const [saving, setSaving] = useState(false);

  const loadTags = async (force = false) => {
    if (!force) {
      const cached = await readAdminCacheSection<AdminTagRow[]>('tags');
      if (Array.isArray(cached)) {
        setTags(cached);
        onCountChange?.(cached.length);
        setLoading(false);
      }
    }
    try {
      const res = await fetch(`${apiBase}/admin/tags`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err?.message || 'دریافت برچسب‌ها انجام نشد.');
      }
      const data = await res.json();
      if (Array.isArray(data)) {
        setTags(data);
        onCountChange?.(data.length);
        void writeAdminCacheSection('tags', data);
      }
    } catch (err) {
      if (tags.length === 0) {
        toast.error(err instanceof Error ? err.message : 'خطا در دریافت لیست برچسب‌ها.');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadTags();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiBase, token]);

  const openCreate = () => setDraft({ ...EMPTY_DRAFT, seoFaqs: [] });

  const openEdit = (t: AdminTagRow) => {
    setDraft({
      id: t.id,
      name: t.name,
      slug: t.slug,
      imageUrl: t.imageUrl || '',
      description: t.description || '',
      seoTitle: t.seoTitle || '',
      seoDescription: t.seoDescription || '',
      seoH1: t.seoH1 || '',
      seoFocusKeyword: t.seoFocusKeyword || '',
      seoCanonical: t.seoCanonical || '',
      seoNoIndex: Boolean(t.seoNoIndex),
      seoFaqs: Array.isArray(t.seoFaqs) ? t.seoFaqs.map((f) => ({ ...f })) : [],
      sortOrder: t.sortOrder ?? 0,
      isActive: Boolean(t.isActive),
      productCount: t.productCount ?? 0,
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    const name = draft.name.trim();
    const slug = (draft.slug.trim() || toEnglishSlug(name)).toLowerCase();
    if (!name || !slug) {
      toast.error('نام و نامک (Slug) برچسب الزامی است.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name,
        slug,
        imageUrl: draft.imageUrl.trim() || null,
        description: draft.description.trim() || null,
        seoTitle: draft.seoTitle.trim() || null,
        seoDescription: draft.seoDescription.trim() || null,
        seoH1: draft.seoH1.trim() || null,
        seoFocusKeyword: draft.seoFocusKeyword.trim() || null,
        seoCanonical: draft.seoCanonical.trim() || null,
        seoNoIndex: draft.seoNoIndex,
        seoFaqs: draft.seoFaqs.filter((f) => f.question.trim() && f.answer.trim()),
        sortOrder: Number(draft.sortOrder) || 0,
        isActive: draft.isActive,
      };
      const isEdit = Boolean(draft.id);
      const res = await fetch(`${apiBase}/admin/tags${isEdit ? `/${draft.id}` : ''}`, {
        method: isEdit ? 'PATCH' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.message || 'ذخیره برچسب انجام نشد.');
      }
      if (data.redirectCreated) {
        toast.success('برچسب ذخیره شد و ریدایرکت ۳۰۱ از آدرس قبلی خودکار ساخته شد.');
      } else {
        toast.success(isEdit ? 'برچسب به‌روزرسانی شد.' : 'برچسب جدید ساخته شد.');
      }
      setDraft(null);
      await loadTags(true);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'خطا در ذخیره برچسب.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (t: AdminTagRow) => {
    const confirmed = window.confirm(
      t.productCount > 0
        ? `آیا از حذف برچسب «${t.name}» مطمئن هستید؟ اتصال آن از ${t.productCount.toLocaleString('fa-IR')} محصول برداشته می‌شود (خود محصولات حذف نمی‌شوند).`
        : `آیا از حذف برچسب «${t.name}» مطمئن هستید؟`,
    );
    if (!confirmed) return;

    try {
      const res = await fetch(`${apiBase}/admin/tags/${t.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err?.message || 'حذف برچسب انجام نشد.');
      }
      toast.success(`برچسب «${t.name}» حذف شد.`);
      await loadTags(true);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'خطا در حذف برچسب.');
    }
  };

  const handleToggleNoIndex = async (t: AdminTagRow) => {
    const nextNoIndex = !t.seoNoIndex;
    if (!nextNoIndex && t.productCount < 2) {
      const ok = window.confirm(
        `برچسب «${t.name}» تنها ${t.productCount.toLocaleString('fa-IR')} محصول دارد. ایندکس‌کردن صفحات کم‌محتوا ممکن است به سئو آسیب بزند. همچنان ایندکس شود؟`,
      );
      if (!ok) return;
    }
    setTogglingId(t.id);
    try {
      const res = await fetch(`${apiBase}/admin/tags/${t.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ seoNoIndex: nextNoIndex }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.message || 'تغییر وضعیت سئو انجام نشد.');
      }
      setTags((prev) => {
        const updated = prev.map((row) => (row.id === t.id ? { ...row, seoNoIndex: nextNoIndex } : row));
        void writeAdminCacheSection('tags', updated);
        return updated;
      });
      toast.success(nextNoIndex ? `«${t.name}» روی noindex قرار گرفت.` : `«${t.name}» برای گوگل index شد.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'خطا در تغییر وضعیت ایندکس.');
    } finally {
      setTogglingId(null);
    }
  };

  const indexedCount = tags.filter((t) => !t.seoNoIndex && t.isActive).length;
  const noindexCount = tags.filter((t) => t.seoNoIndex).length;
  const emptyCount = tags.filter((t) => (t.productCount ?? 0) === 0).length;
  const incompleteMetaCount = tags.filter((t) => !(t.seoTitle?.trim() && t.seoDescription?.trim())).length;

  const filtered = tags.filter((t) => {
    if (statusFilter === 'index' && (t.seoNoIndex || !t.isActive)) return false;
    if (statusFilter === 'noindex' && !t.seoNoIndex) return false;
    if (statusFilter === 'empty' && (t.productCount ?? 0) > 0) return false;
    if (statusFilter === 'incomplete' && t.seoTitle?.trim() && t.seoDescription?.trim()) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      (t.name || '').toLowerCase().includes(q) ||
      (t.slug || '').toLowerCase().includes(q) ||
      (t.seoFocusKeyword || '').toLowerCase().includes(q)
    );
  });

  const isThinWarning = Boolean(
    draft && !draft.seoNoIndex && (draft.productCount < 3 || draft.description.replace(/<[^>]+>/g, '').trim().length < 120),
  );

  return (
    <div className="space-y-4">
      <div className="space-y-3 rounded-2xl border border-stone-200/80 bg-white p-3.5 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full min-w-0 sm:w-80">
            <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="جستجوی برچسب، نامک یا کلمه کلیدی..."
              className="h-10 w-full rounded-xl border border-stone-200 py-2 pr-9 pl-3 text-base outline-none focus:border-[var(--brand-primary)] sm:h-9 sm:text-xs"
            />
          </div>

          <button
            type="button"
            onClick={openCreate}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--brand-primary)] px-4 py-2 text-xs font-bold text-white transition hover:bg-[var(--brand-primary-hover)]"
          >
            <Plus className="h-4 w-4" />
            برچسب جدید
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {([
            ['all', `همه (${tags.length.toLocaleString('fa-IR')})`, 'stone'],
            ['index', `ایندکس (${indexedCount.toLocaleString('fa-IR')})`, 'emerald'],
            ['noindex', `noindex (${noindexCount.toLocaleString('fa-IR')})`, 'amber'],
            ['empty', `خالی / ۰ محصول (${emptyCount.toLocaleString('fa-IR')})`, 'rose'],
            ['incomplete', `متا ناقص (${incompleteMetaCount.toLocaleString('fa-IR')})`, 'sky'],
          ] as const).map(([id, label, tone]) => {
            const active = statusFilter === id;
            const toneCls =
              tone === 'emerald'
                ? active ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                : tone === 'amber'
                  ? active ? 'bg-amber-600 text-white border-amber-600' : 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
                  : tone === 'rose'
                    ? active ? 'bg-rose-600 text-white border-rose-600' : 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                    : tone === 'sky'
                      ? active ? 'bg-sky-600 text-white border-sky-600' : 'bg-sky-50 text-sky-700 border-sky-200 hover:bg-sky-100'
                      : active ? 'bg-stone-900 text-white border-stone-900' : 'bg-stone-100 text-stone-700 border-stone-200 hover:bg-stone-200';
            return (
              <button
                key={id}
                type="button"
                onClick={() => setStatusFilter(id)}
                className={`cursor-pointer rounded-xl border px-3 py-1.5 text-[11px] font-bold transition ${toneCls}`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-stone-200/80 bg-white">
        <table className="w-full min-w-[680px] text-right text-xs">
          <thead className="border-b border-stone-100 bg-stone-50 text-stone-500">
            <tr>
              <th className="px-4 py-3">برچسب</th>
              <th className="px-4 py-3">نامک (URL)</th>
              <th className="px-4 py-3 text-center">محصولات</th>
              <th className="px-4 py-3 text-center">وضعیت سئو</th>
              <th className="px-4 py-3 text-center">عملیات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {loading && tags.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-xs text-stone-400">
                  در حال بارگذاری برچسب‌ها…
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-12 text-center">
                  <TagIcon className="mx-auto mb-2 h-8 w-8 text-stone-300" />
                  <p className="text-xs font-bold text-stone-500">
                    هنوز برچسبی تعریف نشده است. روی «برچسب جدید» کلیک کنید (مثلاً: چادر ندا بویینگ، چادر تابستانی).
                  </p>
                </td>
              </tr>
            ) : (
              filtered.map((t) => {
                const hasSeoContent = Boolean(t.seoTitle?.trim() && t.seoDescription?.trim());
                return (
                  <tr key={t.id} className="hover:bg-stone-50/70">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="whitespace-nowrap font-bold text-stone-900">{t.name}</span>
                        {!t.isActive && (
                          <span className="whitespace-nowrap rounded-full bg-stone-200 px-2 py-0.5 text-[10px] font-bold text-stone-600">
                            غیرفعال
                          </span>
                        )}
                      </div>
                      {t.seoFocusKeyword && (
                        <p className="mt-0.5 text-[10px] text-stone-500">کلمه کلیدی: {t.seoFocusKeyword}</p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span dir="ltr" className="inline-block whitespace-nowrap font-mono text-[11px] text-stone-600">
                        /tag/{t.slug}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-[11px] font-bold text-stone-700 tabular-nums">
                        {t.productCount.toLocaleString('fa-IR')}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <div className="flex flex-wrap items-center justify-center gap-1.5">
                        <button
                          type="button"
                          disabled={togglingId === t.id}
                          onClick={() => void handleToggleNoIndex(t)}
                          title="کلیک برای تغییر سریع بین index و noindex"
                          className={`cursor-pointer whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[10px] font-bold transition disabled:opacity-50 ${
                            t.seoNoIndex
                              ? 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                              : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          }`}
                        >
                          {togglingId === t.id ? '…' : t.seoNoIndex ? 'noindex' : 'index'}
                        </button>
                        <span
                          className={`whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            hasSeoContent ? 'bg-sky-50 text-sky-700' : 'bg-stone-100 text-stone-500'
                          }`}
                        >
                          {hasSeoContent ? 'متا تکمیل' : 'متا ناقص'}
                        </span>
                        {!t.seoNoIndex && t.productCount < 2 && (
                          <span
                            title="تعداد محصولات برای ایندکس کم است؛ پیشنهاد می‌شود noindex شود"
                            className="inline-flex items-center gap-0.5 whitespace-nowrap rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700 ring-1 ring-rose-200"
                          >
                            <AlertTriangle className="h-2.5 w-2.5" />
                            کم‌محتوا
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-1.5">
                        <a
                          href={`/tag/${encodeURIComponent(t.slug)}`}
                          target="_blank"
                          rel="noreferrer"
                          title="مشاهده صفحه عمومی برچسب"
                          className="rounded-lg border border-stone-200 p-1.5 text-stone-600 transition hover:border-brand hover:text-brand"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                        <button
                          type="button"
                          onClick={() => openEdit(t)}
                          title="ویرایش و سئو"
                          className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-stone-700 transition hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          ویرایش و سئو
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDelete(t)}
                          title="حذف برچسب"
                          className="cursor-pointer rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-600 transition hover:bg-rose-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Create / Edit & SEO Modal */}
      {draft && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 backdrop-blur-xs sm:p-4">
          <div className="flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">
            <div className="flex shrink-0 items-center justify-between gap-2 border-b border-stone-200 px-4 py-3.5 sm:px-6 sm:py-4">
              <h3 className="min-w-0 truncate text-sm font-black text-stone-900 sm:text-base">
                {draft.id ? `ویرایش و سئوی برچسب «${draft.name}»` : 'تعریف برچسب سئوشده جدید'}
              </h3>
              <button
                type="button"
                aria-label="بستن"
                onClick={() => setDraft(null)}
                className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full text-stone-500 hover:bg-stone-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="flex-1 space-y-4 overflow-y-auto p-4 text-xs sm:p-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block space-y-1">
                  <span className="font-bold text-stone-800">نام برچسب (نمایش در سایت) *</span>
                  <input
                    required
                    value={draft.name}
                    onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                    placeholder="مثلاً: چادر ندا بویینگ"
                    className="h-10 w-full rounded-xl border border-stone-200 px-3 outline-none focus:border-[var(--brand-primary)]"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="flex items-center justify-between font-bold text-stone-800">
                    <span>نامک انگلیسی (Slug) *</span>
                    <button
                      type="button"
                      onClick={() => setDraft({ ...draft, slug: toEnglishSlug(draft.name) })}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-pink-50 px-2 py-0.5 text-[10px] font-bold text-brand hover:bg-pink-100"
                    >
                      <Sparkles className="h-3 w-3" />
                      تولید اسلاگ انگلیسی
                    </button>
                  </span>
                  <input
                    required
                    dir="ltr"
                    value={draft.slug}
                    onChange={(e) => setDraft({ ...draft, slug: e.target.value })}
                    placeholder="neda-boeing-chador"
                    className="h-10 w-full rounded-xl border border-stone-200 px-3 text-left font-mono outline-none focus:border-[var(--brand-primary)]"
                  />
                  {draft.slug && (
                    <span dir="ltr" className="block text-[10px] text-stone-500">
                      /tag/{draft.slug.trim().toLowerCase()}
                    </span>
                  )}
                </label>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="flex cursor-pointer items-center justify-between rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5">
                  <div>
                    <span className="block font-bold text-stone-800">عدم ایندکس در گوگل (noindex)</span>
                    <span className="text-[10px] text-stone-500">
                      تا تکمیل محصول و محتوا، تیک را روشن نگه دارید.
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={draft.seoNoIndex}
                    onChange={(e) => setDraft({ ...draft, seoNoIndex: e.target.checked })}
                    className="h-4 w-4 accent-amber-600"
                  />
                </label>

                <label className="flex cursor-pointer items-center justify-between rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5">
                  <div>
                    <span className="block font-bold text-stone-800">برچسب فعال</span>
                    <span className="text-[10px] text-stone-500">
                      در صورت غیرفعال بودن، صفحه عمومی نمایش داده نمی‌شود.
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={draft.isActive}
                    onChange={(e) => setDraft({ ...draft, isActive: e.target.checked })}
                    className="h-4 w-4 accent-emerald-600"
                  />
                </label>
              </div>

              {isThinWarning && (
                <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-[11px] font-bold leading-5 text-amber-900">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <span>
                    هشدار محتوای ضعیف (Thin Content): این برچسب الان در گوگل ایندکس می‌شود اما کمتر از ۳ محصول متصل یا توضیح کوتاه دارد. بهتر است حداقل ۳ محصول و یک توضیح سئو اضافه کنید.
                  </span>
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 rounded-2xl border border-stone-200/80 bg-stone-50/60 p-4 sm:grid-cols-2">
                <label className="block space-y-1">
                  <span className="font-bold text-stone-800">عنوان سئو (Meta Title)</span>
                  <input
                    value={draft.seoTitle}
                    onChange={(e) => setDraft({ ...draft, seoTitle: e.target.value })}
                    placeholder="خرید چادر ندا بویینگ اصل | حجاب‌سرای چارقد"
                    className="h-10 w-full rounded-xl border border-stone-200 bg-white px-3 outline-none focus:border-[var(--brand-primary)]"
                  />
                  <span className="text-[10px] text-stone-400">{draft.seoTitle.length} / 60 کاراکتر</span>
                </label>

                <label className="block space-y-1">
                  <span className="font-bold text-stone-800">تیتر اصلی صفحه (H1)</span>
                  <input
                    value={draft.seoH1}
                    onChange={(e) => setDraft({ ...draft, seoH1: e.target.value })}
                    placeholder="چادر با پارچه ندا بویینگ"
                    className="h-10 w-full rounded-xl border border-stone-200 bg-white px-3 outline-none focus:border-[var(--brand-primary)]"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="font-bold text-stone-800">کلمه کلیدی کانونی (Focus Keyword)</span>
                  <input
                    value={draft.seoFocusKeyword}
                    onChange={(e) => setDraft({ ...draft, seoFocusKeyword: e.target.value })}
                    placeholder="چادر ندا بویینگ"
                    className="h-10 w-full rounded-xl border border-stone-200 bg-white px-3 outline-none focus:border-[var(--brand-primary)]"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="font-bold text-stone-800">Canonical URL (اختیاری)</span>
                  <input
                    dir="ltr"
                    value={draft.seoCanonical}
                    onChange={(e) => setDraft({ ...draft, seoCanonical: e.target.value })}
                    placeholder="/tag/neda-boeing-chador"
                    className="h-10 w-full rounded-xl border border-stone-200 bg-white px-3 text-left font-mono outline-none focus:border-[var(--brand-primary)]"
                  />
                </label>

                <label className="block space-y-1 sm:col-span-2">
                  <span className="font-bold text-stone-800">توضیحات متا (Meta Description)</span>
                  <textarea
                    rows={2}
                    value={draft.seoDescription}
                    onChange={(e) => setDraft({ ...draft, seoDescription: e.target.value })}
                    placeholder="مقایسه مدل‌ها، بررسی مزایای پارچه و خرید آنلاین..."
                    className="w-full rounded-xl border border-stone-200 bg-white p-3 outline-none focus:border-[var(--brand-primary)]"
                  />
                  <span className="text-[10px] text-stone-400">{draft.seoDescription.length} / 160 کاراکتر</span>
                </label>
              </div>

              {/* Rich HTML SEO Content Editor (Matches Categories SEO Tab) */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-black text-stone-800">
                    محتوای کامل سئو (نمایش در پایین صفحه برچسب)
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      const tagName = draft.name.trim() || 'این برچسب';
                      const template = `<h2>راهنمای خرید ${tagName} در حجاب‌سرای چارقد</h2><p>در این صفحه می‌توانید جدیدترین مدل‌های ${tagName} را با ضمانت اصالت پارچه، دوخت مزونی دقیق و امکان تعویض سایز بررسی و مقایسه کنید.</p><h3>نکات مهم هنگام انتخاب ${tagName}</h3><ul><li><strong>جنس پارچه:</strong> انتخاب پارچه متناسب با فصل و موقعیت استفاده (مجلسی یا روزمره).</li><li><strong>سایز و قدبندی دقیق:</strong> استفاده از سایزیاب هوشمند چارقد برای انتخاب قد استاندارد.</li><li><strong>نگهداری و شستشو:</strong> شستشو با آب سرد و شوینده ملایم برای حفظ مشکی بودن و ریزش پارچه.</li></ul><h2>قیمت و خرید اینترنتی ${tagName}</h2><p>تمامی محصولات با بسته‌بندی شیک و ارسال سریع به سراسر ایران تقدیم شما می‌شوند.</p>`;
                      setDraft((prev) =>
                        prev ? { ...prev, description: prev.description ? prev.description + template : template } : prev,
                      );
                    }}
                    className="cursor-pointer rounded-lg border border-pink-200 bg-pink-50 px-2.5 py-1 text-[11px] font-bold text-[var(--brand-primary)] transition hover:bg-[var(--brand-primary)] hover:text-white"
                  >
                    + درج ساختار آماده سئو (H2/H3)
                  </button>
                </div>
                <ProductRichTextEditor
                  value={draft.description}
                  onChange={(description) =>
                    setDraft((prev) => (prev ? { ...prev, description } : prev))
                  }
                />
              </div>

              <SeoScoreAnalyzer
                entityLabel="برچسب"
                title={draft.name}
                seoTitle={draft.seoTitle}
                seoDescription={draft.seoDescription}
                htmlContent={draft.description}
                minWords={200}
              />

              {/* FAQ Builder */}
              <div className="space-y-2.5 rounded-2xl border border-stone-200 p-4">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 font-bold text-stone-800">
                    <HelpCircle className="h-4 w-4 text-brand" />
                    سوالات متداول (اسکیمای FAQPage)
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({ ...draft, seoFaqs: [...draft.seoFaqs, { question: '', answer: '' }] })
                    }
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-stone-100 px-2.5 py-1 text-[11px] font-bold text-stone-700 hover:bg-stone-200"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    افزودن سؤال
                  </button>
                </div>
                {draft.seoFaqs.length === 0 ? (
                  <p className="text-[11px] text-stone-400">هنوز سؤالی اضافه نشده است.</p>
                ) : (
                  draft.seoFaqs.map((faq, idx) => (
                    <div key={idx} className="space-y-2 rounded-xl border border-stone-100 bg-stone-50 p-3">
                      <div className="flex items-center gap-2">
                        <input
                          value={faq.question}
                          onChange={(e) => {
                            const next = [...draft.seoFaqs];
                            next[idx] = { ...next[idx], question: e.target.value };
                            setDraft({ ...draft, seoFaqs: next });
                          }}
                          placeholder="سؤال مشتری..."
                          className="h-9 flex-1 rounded-lg border border-stone-200 bg-white px-3 outline-none focus:border-brand"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setDraft({
                              ...draft,
                              seoFaqs: draft.seoFaqs.filter((_, i) => i !== idx),
                            })
                          }
                          className="cursor-pointer rounded-lg p-1.5 text-rose-500 hover:bg-rose-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <textarea
                        rows={2}
                        value={faq.answer}
                        onChange={(e) => {
                          const next = [...draft.seoFaqs];
                          next[idx] = { ...next[idx], answer: e.target.value };
                          setDraft({ ...draft, seoFaqs: next });
                        }}
                        placeholder="پاسخ دقیق و کوتاه..."
                        className="w-full rounded-lg border border-stone-200 bg-white p-2.5 outline-none focus:border-brand"
                      />
                    </div>
                  ))
                )}
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 border-t border-stone-100 pt-4 pb-[max(0.25rem,env(safe-area-inset-bottom))]">
                <button
                  type="button"
                  onClick={() => setDraft(null)}
                  className="cursor-pointer rounded-xl border border-stone-200 px-4 py-2 text-xs font-bold text-stone-600 hover:bg-stone-50"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="cursor-pointer rounded-xl bg-[var(--brand-primary)] px-6 py-2 text-xs font-bold text-white transition hover:bg-[var(--brand-primary-hover)] disabled:opacity-50"
                >
                  {saving ? 'در حال ذخیره...' : draft.id ? 'ذخیره تغییرات' : 'ایجاد برچسب'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

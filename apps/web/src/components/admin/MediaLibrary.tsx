'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Edit3, Save, Search, SlidersHorizontal, Sparkles, Trash2, Upload, X } from 'lucide-react';
import { toast } from 'sonner';
import { CustomSelect } from './CustomSelect';
import { DEFAULT_MEDIA_SETTINGS, resolveMediaSettings, type MediaSettings } from '@/lib/media-settings';

interface MediaImage {
  id: string;
  name: string;
  url?: string;
  alt?: string;
  title?: string;
  size: number;
  source?: 'upload' | 'product' | 'category' | 'post' | 'banner' | 'video';
  deletable?: boolean;
}

interface MediaPage {
  items: MediaImage[];
  total?: number;
  cursor: string | null;
}

interface MediaAccess {
  apiBase: string;
  token: string;
}

const SOURCE_LABELS: Record<string, string> = {
  all: 'همه رسانه‌ها',
  upload: 'آپلودشده‌ها',
  product: 'محصولات',
  category: 'دسته‌بندی‌ها',
  post: 'مقالات',
  banner: 'بنرها',
  video: 'کاور ویدئوها',
};

export function mediaUrl(apiBase: string, id: string) {
  return `${apiBase.replace(/\/$/, '')}/media/${id}`;
}

export function MediaUploadButton({ apiBase, token, onUploaded, onBusyChange, multiple = true, optimize }: MediaAccess & {
  onUploaded: (images: MediaImage[]) => void;
  onBusyChange?: (busy: boolean) => void;
  multiple?: boolean;
  optimize?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const activeUpload = useRef<{ controller: AbortController; onBusyChange?: (busy: boolean) => void } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => () => {
    const upload = activeUpload.current;
    if (upload) {
      upload.controller.abort();
      upload.onBusyChange?.(false);
      activeUpload.current = null;
    }
  }, []);

  async function upload(files: File[]) {
    if (!files.length || activeUpload.current) return;
    const controller = new AbortController();
    activeUpload.current = { controller, onBusyChange };
    setBusy(true);
    onBusyChange?.(true);
    const saved: MediaImage[] = [];
    try {
      for (const file of files) {
        if (controller.signal.aborted) return;
        if (file.size > 8 * 1024 * 1024) {
          toast.error(`${file.name} بیش از ۸ مگابایت است.`);
          continue;
        }
        try {
          const body = new FormData();
          body.append('image', file);
          if (typeof optimize === 'boolean') {
            body.append('optimize', optimize ? '1' : '0');
          }
          const response = await fetch(`${apiBase}/media`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${token}` },
            body,
            signal: controller.signal,
          });
          if (!response.ok) {
            const error = await response.json().catch(() => null);
            throw new Error(typeof error?.message === 'string' ? error.message : 'بارگذاری انجام نشد.');
          }
          saved.push(await response.json() as MediaImage);
        } catch (error) {
          if (controller.signal.aborted) return;
          toast.error(file.name, { description: error instanceof Error ? error.message : 'بارگذاری انجام نشد.' });
        }
      }
      if (saved.length && !controller.signal.aborted) {
        onUploaded(saved);
        toast.success('تصاویر بارگذاری شدند.');
      }
    } finally {
      if (!controller.signal.aborted) {
        activeUpload.current = null;
        setBusy(false);
        onBusyChange?.(false);
      }
    }
  }

  return (
    <>
      <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml" multiple={multiple} hidden
        onChange={(event) => {
          const files = Array.from(event.currentTarget.files ?? []);
          event.currentTarget.value = '';
          void upload(files);
        }}
      />
      <button type="button" disabled={busy} onClick={() => inputRef.current?.click()} className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--brand-primary)] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[var(--brand-primary-hover)] disabled:opacity-60">
        <Upload aria-hidden="true" className="h-4 w-4" />
        {busy ? 'در حال بارگذاری…' : 'آپلود تصویر جدید'}
      </button>
    </>
  );
}

export function MediaLibrary({ apiBase, token, onSelect, selectedUrls = [], selectLabel = 'افزودن به محصول' }: MediaAccess & {
  onSelect?: (url: string) => void;
  selectedUrls?: string[];
  selectLabel?: string;
}) {
  const [page, setPage] = useState<MediaPage>({ items: [], cursor: null });
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [source, setSource] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [editing, setEditing] = useState<MediaImage | null>(null);
  const [editAlt, setEditAlt] = useState('');
  const [editTitle, setEditTitle] = useState('');
  const [savingMeta, setSavingMeta] = useState(false);

  // Optional WebP & Thumbnail Optimization settings
  const [optOpen, setOptOpen] = useState(false);
  const [optSettings, setOptSettings] = useState<MediaSettings>(DEFAULT_MEDIA_SETTINGS);
  const [uploadOptimize, setUploadOptimize] = useState(false);
  const [thumbInfo, setThumbInfo] = useState<{ count: number; bytes: number; webpSupported: boolean | null }>({
    count: 0,
    bytes: 0,
    webpSupported: null,
  });
  const [savingOpt, setSavingOpt] = useState(false);
  const [clearingThumbs, setClearingThumbs] = useState(false);

  async function loadOptStatus() {
    try {
      const res = await fetch(`${apiBase}/media/settings`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      });
      if (!res.ok) return;
      const data = await res.json() as {
        settings?: unknown;
        webpSupported?: boolean;
        thumbCount?: number;
        thumbBytes?: number;
      };
      const resolved = resolveMediaSettings(data.settings);
      setOptSettings(resolved);
      setUploadOptimize(resolved.enabled);
      setThumbInfo({
        count: Number(data.thumbCount) || 0,
        bytes: Number(data.thumbBytes) || 0,
        webpSupported: typeof data.webpSupported === 'boolean' ? data.webpSupported : null,
      });
    } catch {
      // Backend < v2.3.6 or offline — ignore silently
    }
  }

  async function saveOptSettings() {
    setSavingOpt(true);
    try {
      const res = await fetch(`${apiBase}/admin/settings`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ key: 'mediaSettings', value: optSettings }),
      });
      if (!res.ok) throw new Error();
      setUploadOptimize(optSettings.enabled);
      void fetch('/api/revalidate', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {});
      window.dispatchEvent(new Event('site-config:refresh'));
      toast.success('تنظیمات بهینه‌سازی تصاویر ذخیره شد.');
    } catch {
      toast.error('خطا در ذخیره تنظیمات بهینه‌سازی تصاویر.');
    } finally {
      setSavingOpt(false);
    }
  }

  async function clearThumbCache() {
    if (clearingThumbs) return;
    setClearingThumbs(true);
    try {
      const res = await fetch(`${apiBase}/media/thumbs`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error();
      const data = await res.json() as { cleared?: number };
      setThumbInfo((prev) => ({ ...prev, count: 0, bytes: 0 }));
      toast.success(`${Number(data.cleared || 0).toLocaleString('fa-IR')} فایل کش thumbnail پاک شد.`);
    } catch {
      toast.error('پاک‌سازی کش انجام نشد (اطمینان حاصل کنید پچ v2.3.6 نصب است).');
    } finally {
      setClearingThumbs(false);
    }
  }

  async function load(nextSource = source, nextSearch = search) {
    setLoading(true);
    setFailed(false);
    try {
      const qs = new URLSearchParams();
      if (nextSource && nextSource !== 'all') qs.set('source', nextSource);
      if (nextSearch.trim()) qs.set('search', nextSearch.trim());
      const query = qs.toString() ? `?${qs.toString()}` : '';
      const response = await fetch(`${apiBase}/media${query}`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      });
      if (!response.ok) throw new Error('Unable to load media');
      const next = await response.json() as MediaPage;
      setPage(next);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const t = window.setTimeout(() => void load(source, search), search.trim() ? 250 : 0);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiBase, token, source, search]);

  useEffect(() => {
    if (!onSelect) void loadOptStatus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiBase, token, onSelect]);

  async function copy(url: string) {
    try {
      await navigator.clipboard.writeText(new URL(url, window.location.origin).href);
      toast.success('آدرس تصویر کپی شد.');
    } catch {
      toast.error('آدرس تصویر کپی نشد.');
    }
  }

  async function saveMeta() {
    if (!editing || savingMeta) return;
    setSavingMeta(true);
    try {
      const url = editing.url || mediaUrl(apiBase, editing.id);
      const res = await fetch(`${apiBase}/media/${encodeURIComponent(editing.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ alt: editAlt, title: editTitle, url }),
      });
      if (!res.ok) {
        toast.error('ذخیره مشخصات تصویر انجام نشد.');
        return;
      }
      setPage((curr) => ({
        ...curr,
        items: curr.items.map((item) => (item.id === editing.id ? { ...item, alt: editAlt, title: editTitle } : item)),
      }));
      setEditing(null);
      toast.success('متن جایگزین (Alt) و عنوان تصویر ذخیره شد.');
    } catch {
      toast.error('خطا در ذخیره مشخصات تصویر.');
    } finally {
      setSavingMeta(false);
    }
  }

  async function remove(image: MediaImage) {
    if (deletingId || !window.confirm(`«${image.title || image.name}» از کتابخانهٔ رسانه حذف شود؟`)) return;
    setDeletingId(image.id);
    try {
      const response = await fetch(mediaUrl(apiBase, image.id), {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) {
        const error = await response.json().catch(() => null);
        toast.error(typeof error?.message === 'string' ? error.message : 'حذف تصویر انجام نشد.');
        return;
      }
      setPage((current) => ({ ...current, items: current.items.filter(({ id }) => id !== image.id) }));
      toast.success('تصویر از کتابخانهٔ رسانه حذف شد.');
    } catch {
      toast.error('اتصال به کتابخانهٔ رسانه برقرار نشد.');
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <section aria-label="کتابخانهٔ رسانه" className="space-y-4 rounded-3xl border border-stone-200/80 bg-white p-3.5 text-stone-800 shadow-2xs sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex max-w-full items-center gap-1.5 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
          {Object.entries(SOURCE_LABELS).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setSource(key)}
              className={`min-h-9 shrink-0 cursor-pointer whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                source === key ? 'bg-[#1C1917] text-white' : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          <div className="relative w-full min-w-0 sm:w-52">
            <Search className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-stone-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="جستجوی نام یا Alt…"
              className="h-10 w-full rounded-xl border border-stone-200 bg-stone-50 pr-8 pl-3 text-base outline-none focus:border-[var(--brand-primary)] focus:bg-white sm:h-9 sm:text-xs"
            />
          </div>
          {!onSelect && (
            <>
              <button
                type="button"
                onClick={() => setOptOpen((v) => !v)}
                className={`inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition ${
                  optOpen
                    ? 'border-[var(--brand-primary)] bg-pink-50 text-[var(--brand-primary)]'
                    : 'border-stone-200 bg-stone-50 text-stone-700 hover:border-stone-300'
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>بهینه‌سازی</span>
                <span className={`h-2 w-2 rounded-full ${optSettings.enabled ? 'bg-emerald-500' : 'bg-stone-300'}`} />
              </button>
              <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-2.5 text-[11px] font-bold text-stone-700">
                <input
                  type="checkbox"
                  checked={uploadOptimize}
                  onChange={(e) => setUploadOptimize(e.target.checked)}
                  className="h-3.5 w-3.5 accent-[var(--brand-primary)]"
                />
                <span>فشرده‌سازی این آپلود</span>
              </label>
              <MediaUploadButton
                apiBase={apiBase}
                token={token}
                optimize={uploadOptimize}
                onUploaded={() => {
                  void load(source, search);
                  void loadOptStatus();
                }}
              />
            </>
          )}
        </div>
      </div>

      {!onSelect && optOpen && (
        <div className="space-y-3 rounded-2xl border border-stone-200 bg-stone-50/70 p-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-black text-stone-900">
              <Sparkles className="h-4 w-4 text-[var(--brand-primary)]" />
              <span>تنظیمات اختیاری WebP و ساخت خودکار Thumbnail</span>
              {thumbInfo.webpSupported === false && (
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                  اکستنشن WebP روی سرور غیرفعال است
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={clearingThumbs || thumbInfo.count === 0}
                onClick={() => void clearThumbCache()}
                className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-rose-200 bg-white px-3 py-1.5 text-[11px] font-bold text-rose-700 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>
                  پاک‌سازی کش ({thumbInfo.count.toLocaleString('fa-IR')} فایل · {Math.round(thumbInfo.bytes / 1024).toLocaleString('fa-IR')} KB)
                </span>
              </button>
              <button
                type="button"
                disabled={savingOpt}
                onClick={() => void saveOptSettings()}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#1C1917] px-3.5 py-1.5 text-[11px] font-bold text-white hover:bg-[var(--brand-primary)] disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5" />
                <span>{savingOpt ? 'در حال ذخیره…' : 'ذخیره تنظیمات'}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-stone-200 bg-white px-3 py-2 font-bold text-stone-800">
              <input
                type="checkbox"
                checked={optSettings.enabled}
                onChange={(e) => setOptSettings((prev) => ({ ...prev, enabled: e.target.checked }))}
                className="h-4 w-4 accent-[var(--brand-primary)]"
              />
              <span>فعال‌سازی خودکار روی کل سایت</span>
            </label>

            <div className="space-y-1">
              <span className="block text-[11px] font-bold text-stone-600">کیفیت WebP</span>
              <CustomSelect
                aria-label="کیفیت WebP"
                value={String(optSettings.quality)}
                onChange={(val) => setOptSettings((prev) => ({ ...prev, quality: Number(val) }))}
                options={[70, 75, 82, 88, 92].map((q) => ({ value: String(q), label: `${q.toLocaleString('fa-IR')}٪` }))}
              />
            </div>

            <div className="space-y-1">
              <span className="block text-[11px] font-bold text-stone-600">حداکثر عرض آپلود جدید</span>
              <CustomSelect
                aria-label="حداکثر عرض آپلود جدید"
                value={String(optSettings.maxUploadWidth)}
                onChange={(val) => setOptSettings((prev) => ({ ...prev, maxUploadWidth: Number(val) }))}
                options={[960, 1200, 1600, 1920].map((w) => ({ value: String(w), label: `${w.toLocaleString('fa-IR')} پیکسل` }))}
              />
            </div>

            <div className="space-y-1">
              <span className="block text-[11px] font-bold text-stone-600">عرض Thumbnail کارت‌ها</span>
              <CustomSelect
                aria-label="عرض Thumbnail کارت‌ها"
                value={String(optSettings.cardThumbWidth)}
                onChange={(val) => setOptSettings((prev) => ({ ...prev, cardThumbWidth: Number(val) }))}
                options={[320, 480, 640].map((w) => ({ value: String(w), label: `${w.toLocaleString('fa-IR')} پیکسل` }))}
              />
            </div>
          </div>
          <p className="text-[11px] text-stone-500">
            با خاموش کردن این گزینه، تمام تصاویر با فایل و ابعاد اصلی نمایش داده می‌شوند. برای هر آپلود هم می‌توانید تیک «فشرده‌سازی این آپلود» را جداگانه خاموش/روشن کنید.
          </p>
        </div>
      )}

      {editing && (
        <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-pink-200 bg-pink-50/40 p-4">
          <img
            src={editing.url || mediaUrl(apiBase, editing.id)}
            alt={editAlt || editing.name}
            className="h-16 w-16 shrink-0 rounded-xl object-cover ring-1 ring-black/10"
          />
          <div className="min-w-0 flex-1 basis-44 space-y-1">
            <label className="block text-[11px] font-bold text-stone-700">عنوان تصویر</label>
            <input
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              className="h-10 w-full rounded-xl border border-stone-200 bg-white px-3 text-base outline-none focus:border-[var(--brand-primary)] sm:h-9 sm:text-xs"
            />
          </div>
          <div className="min-w-0 flex-1 basis-48 space-y-1">
            <label className="block text-[11px] font-bold text-stone-700">متن جایگزین (Alt برای سئو)</label>
            <input
              value={editAlt}
              onChange={(e) => setEditAlt(e.target.value)}
              placeholder="مثلاً: چادر مشکی مدل بحرینی"
              className="h-10 w-full rounded-xl border border-stone-200 bg-white px-3 text-base outline-none focus:border-[var(--brand-primary)] sm:h-9 sm:text-xs"
            />
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={savingMeta}
              onClick={() => void saveMeta()}
              className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-xl bg-emerald-600 px-3 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              <Check className="h-3.5 w-3.5" /> ذخیره
            </button>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="inline-flex h-9 cursor-pointer items-center justify-center rounded-xl border border-stone-200 bg-white px-2.5 text-stone-600 hover:bg-stone-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {failed && (
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-bold text-rose-700">
          دریافت تصاویر انجام نشد.{' '}
          <button type="button" onClick={() => void load(source, search)} className="cursor-pointer underline">
            تلاش دوباره
          </button>
        </p>
      )}
      {!failed && loading && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="aspect-square animate-pulse rounded-2xl bg-stone-100" />
          ))}
        </div>
      )}
      {!failed && !loading && !page.items.length && (
        <p className="py-10 text-center text-sm font-semibold text-stone-500">هیچ تصویری با این فیلتر یافت نشد.</p>
      )}
      {!loading && page.items.length > 0 && (
        <>
          <p className="text-[11px] font-semibold text-stone-500">
            {page.items.length.toLocaleString('fa-IR')} تصویر نمایش داده می‌شود
          </p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {page.items.map((image) => {
              const url = image.url || mediaUrl(apiBase, image.id);
              const selected = selectedUrls.includes(url);
              const deletable = image.deletable !== false && !image.id.startsWith('ext-');
              return (
                <article key={image.id} className="group flex flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white transition hover:shadow-md">
                  <div className="relative aspect-square overflow-hidden bg-stone-100">
                    <img src={url} alt={image.alt || image.title || image.name} loading="lazy" className="h-full w-full object-cover" />
                    <span className="absolute top-2 right-2 rounded-lg bg-black/65 px-2 py-0.5 text-[10px] font-bold text-white">
                      {SOURCE_LABELS[image.source || 'upload'] || 'رسانه'}
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col gap-2 p-2.5 text-xs">
                    <span className="truncate font-bold text-stone-800" title={image.title || image.name}>
                      {image.title || image.name}
                    </span>
                    <span className="truncate text-[10px] text-stone-400" title={image.alt || ''}>
                      {image.alt ? `Alt: ${image.alt}` : 'بدون Alt'}
                    </span>
                    <div className="mt-auto flex flex-wrap gap-1.5">
                      {onSelect && (
                        <button
                          type="button"
                          disabled={selected}
                          onClick={() => onSelect(url)}
                          className="min-h-9 cursor-pointer rounded-lg bg-[var(--brand-primary)] px-2.5 py-1.5 text-[10px] font-bold text-white disabled:bg-stone-300"
                        >
                          {selected ? 'انتخاب شد' : selectLabel}
                        </button>
                      )}
                      <button
                        type="button"
                        aria-label={`ویرایش Alt ${image.name}`}
                        onClick={() => {
                          setEditing(image);
                          setEditAlt(image.alt || '');
                          setEditTitle(image.title || image.name);
                        }}
                        className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-stone-200 text-stone-600 hover:bg-stone-100"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`کپی آدرس ${image.name}`}
                        onClick={() => void copy(url)}
                        className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-stone-200 text-stone-600 hover:bg-stone-100"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      {deletable && (
                        <button
                          type="button"
                          aria-label={`حذف ${image.name}`}
                          disabled={deletingId === image.id}
                          onClick={() => void remove(image)}
                          className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-red-200 text-red-600 hover:bg-red-50 disabled:opacity-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}

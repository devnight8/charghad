'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Edit3, Search, Trash2, Upload, X } from 'lucide-react';
import { toast } from 'sonner';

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

export function MediaUploadButton({ apiBase, token, onUploaded, onBusyChange, multiple = true }: MediaAccess & {
  onUploaded: (images: MediaImage[]) => void;
  onBusyChange?: (busy: boolean) => void;
  multiple?: boolean;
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
    <section aria-label="کتابخانهٔ رسانه" className="space-y-4 rounded-3xl border border-stone-200/80 bg-white p-5 text-stone-800 shadow-2xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {Object.entries(SOURCE_LABELS).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setSource(key)}
              className={`cursor-pointer rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                source === key ? 'bg-[#1C1917] text-white' : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-52">
            <Search className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-stone-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="جستجوی نام یا Alt…"
              className="h-9 w-full rounded-xl border border-stone-200 bg-stone-50 pr-8 pl-3 text-xs outline-none focus:border-[var(--brand-primary)] focus:bg-white"
            />
          </div>
          {!onSelect && <MediaUploadButton apiBase={apiBase} token={token} onUploaded={() => void load(source, search)} />}
        </div>
      </div>

      {editing && (
        <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-pink-200 bg-pink-50/40 p-4">
          <img
            src={editing.url || mediaUrl(apiBase, editing.id)}
            alt={editAlt || editing.name}
            className="h-16 w-16 shrink-0 rounded-xl object-cover ring-1 ring-black/10"
          />
          <div className="min-w-[180px] flex-1 space-y-1">
            <label className="block text-[11px] font-bold text-stone-700">عنوان تصویر</label>
            <input
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              className="h-9 w-full rounded-xl border border-stone-200 bg-white px-3 text-xs outline-none focus:border-[var(--brand-primary)]"
            />
          </div>
          <div className="min-w-[200px] flex-1 space-y-1">
            <label className="block text-[11px] font-bold text-stone-700">متن جایگزین (Alt برای سئو)</label>
            <input
              value={editAlt}
              onChange={(e) => setEditAlt(e.target.value)}
              placeholder="مثلاً: چادر مشکی مدل بحرینی"
              className="h-9 w-full rounded-xl border border-stone-200 bg-white px-3 text-xs outline-none focus:border-[var(--brand-primary)]"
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
                    <div className="mt-auto flex flex-wrap gap-1">
                      {onSelect && (
                        <button
                          type="button"
                          disabled={selected}
                          onClick={() => onSelect(url)}
                          className="cursor-pointer rounded-lg bg-[var(--brand-primary)] px-2 py-1 text-[10px] font-bold text-white disabled:bg-stone-300"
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
                        className="cursor-pointer rounded-lg border border-stone-200 p-1.5 text-stone-600 hover:bg-stone-100"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`کپی آدرس ${image.name}`}
                        onClick={() => void copy(url)}
                        className="cursor-pointer rounded-lg border border-stone-200 p-1.5 text-stone-600 hover:bg-stone-100"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      {deletable && (
                        <button
                          type="button"
                          aria-label={`حذف ${image.name}`}
                          disabled={deletingId === image.id}
                          onClick={() => void remove(image)}
                          className="cursor-pointer rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50 disabled:opacity-50"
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

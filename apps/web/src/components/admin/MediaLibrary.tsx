'use client';

import { useEffect, useRef, useState } from 'react';
import { Copy, Trash2, Upload } from 'lucide-react';
import { toast } from 'sonner';

interface MediaImage {
  id: string;
  name: string;
  size: number;
}

interface MediaPage {
  items: MediaImage[];
  cursor: string | null;
}

interface MediaAccess {
  apiBase: string;
  token: string;
}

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
        if (file.size > 5 * 1024 * 1024) {
          toast.error(`${file.name} بیش از ۵ مگابایت است.`);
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
      <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple={multiple} hidden
        onChange={(event) => {
          const files = Array.from(event.currentTarget.files ?? []);
          event.currentTarget.value = '';
          void upload(files);
        }}
      />
      <button type="button" disabled={busy} onClick={() => inputRef.current?.click()} className="inline-flex items-center gap-1.5 rounded-xl bg-[#e4097f] px-3 py-2 text-xs font-bold text-white disabled:opacity-60">
        <Upload aria-hidden="true" className="h-4 w-4" />
        {busy ? 'در حال بارگذاری…' : 'بارگذاری از سیستم'}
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
  const [deletingId, setDeletingId] = useState<string | null>(null);

  async function load(cursor?: string) {
    setLoading(true);
    setFailed(false);
    try {
      const query = cursor ? `?cursor=${encodeURIComponent(cursor)}` : '';
      const response = await fetch(`${apiBase}/media${query}`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      });
      if (!response.ok) throw new Error('Unable to load media');
      const next = await response.json() as MediaPage;
      setPage((current) => cursor ? { ...next, items: [...current.items, ...next.items] } : next);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, [apiBase, token]);

  async function copy(url: string) {
    try {
      await navigator.clipboard.writeText(new URL(url, window.location.origin).href);
      toast.success('آدرس تصویر کپی شد.');
    } catch {
      toast.error('آدرس تصویر کپی نشد.');
    }
  }

  async function remove(image: MediaImage) {
    if (deletingId || !window.confirm(`«${image.name}» از کتابخانهٔ رسانه حذف شود؟`)) return;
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
    <section aria-label="کتابخانهٔ رسانه" className="space-y-4 rounded-2xl border border-stone-200 bg-white p-4 text-stone-800">
      {!onSelect && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-stone-600">JPG، PNG، WebP یا GIF تا ۵ مگابایت برای هر تصویر</p>
          <MediaUploadButton apiBase={apiBase} token={token} onUploaded={() => void load()} />
        </div>
      )}
      {failed && <p role="alert" className="text-xs text-red-700">دریافت تصاویر انجام نشد. <button type="button" onClick={() => void load()} className="font-bold underline">تلاش دوباره</button></p>}
      {!failed && !loading && !page.items.length && <p className="py-6 text-center text-sm text-stone-500">هنوز تصویری در کتابخانه ثبت نشده.</p>}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {page.items.map((image) => {
          const url = mediaUrl(apiBase, image.id);
          const selected = selectedUrls.includes(url);
          return (
            <article key={image.id} className="min-w-0 overflow-hidden rounded-xl border border-stone-200">
              <a href={url} target="_blank" rel="noreferrer" aria-label={`مشاهدهٔ ${image.name}`}>
                <img src={url} alt={image.name} loading="lazy" className="aspect-square w-full bg-stone-50 object-contain" />
              </a>
              <div className="space-y-2 p-2">
                <p title={image.name} className="truncate text-xs font-bold">{image.name}</p>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button type="button" disabled={onSelect ? selected : false} onClick={() => onSelect ? onSelect(url) : void copy(url)}
                    className="inline-flex items-center gap-1 text-xs font-bold text-pink-800 disabled:text-stone-500">
                    {!onSelect && <Copy aria-hidden="true" className="h-3.5 w-3.5" />}
                    {onSelect ? (selected ? 'انتخاب شده' : selectLabel) : 'کپی آدرس'}
                  </button>
                  {!onSelect && (
                    <button type="button" disabled={deletingId !== null || loading} onClick={() => void remove(image)} aria-label={`حذف ${image.name}`}
                      className="inline-flex items-center gap-1 text-xs font-bold text-rose-700 disabled:opacity-50">
                      <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                      {deletingId === image.id ? 'در حال حذف…' : 'حذف'}
                    </button>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>
      {loading && <p role="status" className="text-xs text-stone-600">در حال دریافت تصاویر…</p>}
      {page.cursor && !loading && !failed && (
        <button type="button" onClick={() => { if (page.cursor) void load(page.cursor); }} className="text-xs font-bold text-pink-800">نمایش تصاویر بیشتر</button>
      )}
    </section>
  );
}

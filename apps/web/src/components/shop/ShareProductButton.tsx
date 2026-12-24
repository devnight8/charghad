'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Share2 } from 'lucide-react';
import { toast } from 'sonner';

export function ShareProductButton({ title, slug }: { title: string; slug: string }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [open]);

  const getUrl = () => {
    if (typeof window !== 'undefined') {
      return `${window.location.origin}/product/${slug}`;
    }
    return `https://charghadhejab.com/product/${slug}`;
  };

  const handleMainClick = async () => {
    const url = getUrl();
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function' && window.innerWidth < 768) {
      try {
        await navigator.share({ title, text: `${title} — حجاب‌سرای چارقد`, url });
        return;
      } catch {
        // Fallback to dropdown if user cancelled or unsupported
      }
    }
    setOpen((v) => !v);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(getUrl());
      setCopied(true);
      toast.success('لینک محصول کپی شد.');
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error('کپی لینک انجام نشد.');
    }
  };

  const url = encodeURIComponent(getUrl());
  const text = encodeURIComponent(`${title} | حجاب‌سرای چارقد`);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={handleMainClick}
        aria-expanded={open}
        aria-label="اشتراک‌گذاری محصول"
        className="flex h-9 w-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-stone-200 bg-white text-xs font-bold text-stone-700 transition hover:border-brand hover:text-brand sm:h-auto sm:w-auto sm:rounded-md sm:px-3 sm:py-1.5"
      >
        <Share2 className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
        <span className="hidden sm:inline">اشتراک‌گذاری</span>
      </button>

      {open && (
        <div className="absolute left-0 top-full z-30 mt-2 w-48 space-y-1 rounded-2xl border border-stone-200 bg-white p-2 shadow-xl">
          <button
            type="button"
            onClick={handleCopy}
            className="flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold text-stone-700 transition hover:bg-stone-50 hover:text-brand"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? 'کپی شد!' : 'کپی لینک محصول'}</span>
          </button>
          <a
            href={`https://t.me/share/url?url=${url}&text=${text}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setOpen(false)}
            className="block rounded-xl px-3 py-2 text-xs font-bold text-stone-700 transition hover:bg-sky-50 hover:text-sky-700"
          >
            ارسال در تلگرام
          </a>
          <a
            href={`https://eitaa.com/share/url?url=${url}&text=${text}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setOpen(false)}
            className="block rounded-xl px-3 py-2 text-xs font-bold text-stone-700 transition hover:bg-orange-50 hover:text-orange-700"
          >
            ارسال در ایتا
          </a>
          <a
            href={`https://ble.ir/share/url?url=${url}&text=${text}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setOpen(false)}
            className="block rounded-xl px-3 py-2 text-xs font-bold text-stone-700 transition hover:bg-emerald-50 hover:text-emerald-700"
          >
            ارسال در بله
          </a>
          <a
            href={`https://wa.me/?text=${text}%20${url}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setOpen(false)}
            className="block rounded-xl px-3 py-2 text-xs font-bold text-stone-700 transition hover:bg-green-50 hover:text-green-700"
          >
            ارسال در واتساپ
          </a>
        </div>
      )}
    </div>
  );
}

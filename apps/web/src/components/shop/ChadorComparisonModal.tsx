'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, Check, Ruler, Sparkles, X } from 'lucide-react';
import { toast } from 'sonner';
import { useSiteConfig } from '@/context/SiteConfigContext';

const CHADOR_MODELS = [
  {
    name: 'عربی اصیل (جده)',
    sleeve: 'آستین‌دار آزاد با مچ کارشده',
    coverage: 'پوشش کامل و بسیار راحت برای حرکت دست',
    occasion: 'مجلسی و رسمی',
    fabric: 'کن‌کن ژاپنی / حریر اسود / کرپ ندا',
    drape: 'ریزش سنگین، مجلل و بدون چسبندگی',
  },
  {
    name: 'بحرینی',
    sleeve: 'آستین‌دار با برش ظریف از آرنج',
    coverage: 'پوشش بالا، ظاهری مرتب و کشیده',
    occasion: 'مجلسی و روزمره شیک',
    fabric: 'کرپ ندا / کن‌کن مات',
    drape: 'ایستایی عالی روی سر و شانه',
  },
  {
    name: 'لبنانی (صدفی)',
    sleeve: 'آستین مچ‌دار همراه با نقاب و بندک',
    coverage: 'بیشترین پوشش و فیکس روی سر',
    occasion: 'دانشجویی، اداری و روزمره',
    fabric: 'کرپ سبک / کن‌کن تابستانی',
    drape: 'سبک، تنفس‌پذیر و کاربردی',
  },
  {
    name: 'حسنی (حجاب دانشجویی)',
    sleeve: 'آستین‌دار بدون برش اضافه در جلو',
    coverage: 'پوشش کامل بدون نیاز به نگه‌داشتن با دست',
    occasion: 'اداری، دانشگاه و مادران',
    fabric: 'کرپ الگانس / کن‌کن سوپر',
    drape: 'بسیار سبک و ضدچروک',
  },
  {
    name: 'عبا و مانتو عبایی',
    sleeve: 'کیمونو یا مچ‌دار آزاد',
    coverage: 'آزاد، خنک و مدرن با قد بلند',
    occasion: 'روزمره، سفر و مهمانی',
    fabric: 'ابروبادی / کرپ حریر / لینن',
    drape: 'خنک، لطیف و خوش‌فرم',
  },
];

export function computeChadorSize(heightCm: number, fitPreference: 'STANDARD' | 'LOOSE' | 'TALL_HEELS'): string {
  let effective = heightCm;
  if (fitPreference === 'TALL_HEELS') effective += 5;
  if (fitPreference === 'LOOSE') effective += 3;
  if (effective <= 152) return '150';
  if (effective <= 158) return '155';
  if (effective <= 164) return '160';
  if (effective <= 169) return '165';
  return '170';
}

export function ChadorComparisonModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { ux } = useSiteConfig();
  const models = ux.chadorModels.length > 0 ? ux.chadorModels : CHADOR_MODELS;
  const [occasionFilter, setOccasionFilter] = useState<'all' | 'formal' | 'study' | 'daily'>('all');

  const getSearchHref = (name: string) => {
    if (name.includes('عبا')) return '/abaya-manteau';
    if (name.includes('بحرینی')) return '/shop?search=' + encodeURIComponent('بحرینی');
    if (name.includes('حسنی') || name.includes('دانشجویی')) return '/shop?search=' + encodeURIComponent('حسنی');
    if (name.includes('لبنانی')) return '/shop?search=' + encodeURIComponent('لبنانی');
    if (name.includes('عربی') || name.includes('جده')) return '/shop?search=' + encodeURIComponent('جده');
    return '/chador';
  };

  const filteredModels = models.filter((m) => {
    if (occasionFilter === 'all') return true;
    const occ = m.occasion || '';
    if (occasionFilter === 'formal') return /مجلسی|رسمی/.test(occ);
    if (occasionFilter === 'study') return /دانش|اداری|مادر/.test(occ);
    if (occasionFilter === 'daily') return /روزمره|سفر|مهمانی/.test(occ);
    return true;
  });

  const filters: Array<{ id: 'all' | 'formal' | 'study' | 'daily'; label: string }> = [
    { id: 'all', label: `همه (${models.length.toLocaleString('fa-IR')})` },
    { id: 'formal', label: 'مجلسی و رسمی' },
    { id: 'study', label: 'دانشجویی و اداری' },
    { id: 'daily', label: 'روزمره و سفر' },
  ];

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 backdrop-blur-xs sm:p-5" onClick={onClose}>
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl"
          >
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-stone-100 px-6 py-4">
              <div>
                <h3 className="text-base font-black text-[#1C1917]">مقایسه سریع مدل‌های چادر و عبا</h3>
                <p className="mt-0.5 text-xs text-stone-500">در یک نگاه تفاوت آستین، پوشش و پارچه هر مدل را ببینید</p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="بستن مقایسه مدل‌ها"
                className="cursor-pointer rounded-full p-1.5 text-stone-400 transition hover:bg-stone-100 hover:text-stone-900"
              >
                <X className="h-5 w-5" />
              </button>

              <div className="flex w-full flex-wrap items-center gap-1.5 pt-1">
                {filters.map((f) => {
                  const active = occasionFilter === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setOccasionFilter(f.id)}
                      className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                        active
                          ? 'bg-brand text-white'
                          : 'bg-stone-100/90 text-stone-600 hover:bg-stone-200/80 hover:text-stone-900'
                      }`}
                    >
                      {f.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex-1 overflow-auto bg-white px-5 py-3 sm:px-6">
              {filteredModels.length === 0 ? (
                <div className="py-10 text-center text-xs text-stone-500">
                  مدلی برای این فیلتر یافت نشد.
                </div>
              ) : (
                <>
                  {/* Mobile: ultra-clean hairline list (zero nested boxes) */}
                  <div className="divide-y divide-stone-100 md:hidden">
                    {filteredModels.map((m) => (
                      <div key={m.name} className="space-y-1.5 py-4 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="text-sm font-black text-[#1C1917]">{m.name}</h4>
                          <span className="shrink-0 whitespace-nowrap rounded-full bg-pink-50 px-2.5 py-0.5 text-[10px] font-bold text-brand">
                            {m.occasion}
                          </span>
                        </div>
                        <p className="leading-6 text-stone-600">
                          <span className="font-bold text-stone-800">آستین: </span>{m.sleeve}
                        </p>
                        <p className="leading-6 text-stone-600">
                          <span className="font-bold text-stone-800">پوشش: </span>{m.coverage}
                        </p>
                        <p className="leading-6 text-stone-600">
                          <span className="font-bold text-stone-800">پارچه: </span>{m.fabric} — {m.drape}
                        </p>
                        <div className="pt-1">
                          <Link
                            href={getSearchHref(m.name)}
                            onClick={onClose}
                            className="inline-flex items-center gap-1 text-xs font-bold text-brand hover:underline"
                          >
                            <span>مشاهده محصولات</span>
                            <ArrowLeft className="h-3.5 w-3.5" />
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Desktop: clean single-surface comparison table */}
                  <table className="hidden w-full border-collapse text-right text-xs md:table">
                    <thead>
                      <tr className="border-b border-stone-200 text-[11px] text-stone-500">
                        <th className="py-3 pl-3 font-bold">مدل</th>
                        <th className="px-3 py-3 font-bold">نوع آستین</th>
                        <th className="px-3 py-3 font-bold">میزان پوشش</th>
                        <th className="px-3 py-3 font-bold">مناسبت</th>
                        <th className="px-3 py-3 font-bold">پارچه و ریزش</th>
                        <th className="py-3 pr-3 text-left font-bold" />
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {filteredModels.map((m) => (
                        <tr key={m.name} className="transition hover:bg-pink-50/30">
                          <td className="whitespace-nowrap py-4 pl-3 font-black text-[#1C1917]">{m.name}</td>
                          <td className="px-3 py-4 leading-5 text-stone-600">{m.sleeve}</td>
                          <td className="px-3 py-4 leading-5 text-stone-600">{m.coverage}</td>
                          <td className="px-3 py-4">
                            <span className="inline-block whitespace-nowrap rounded-full bg-pink-50 px-2.5 py-1 text-[10px] font-bold text-brand">
                              {m.occasion}
                            </span>
                          </td>
                          <td className="px-3 py-4 leading-5">
                            <div className="font-semibold text-stone-800">{m.fabric}</div>
                            <div className="text-[11px] text-stone-400">{m.drape}</div>
                          </td>
                          <td className="whitespace-nowrap py-4 pr-3 text-left">
                            <Link
                              href={getSearchHref(m.name)}
                              onClick={onClose}
                              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold text-brand transition hover:bg-pink-50"
                            >
                              <span>مشاهده</span>
                              <ArrowLeft className="h-3 w-3" />
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export function QuickSizeAssistantModal({
  open,
  onClose,
  initialHeight = 162,
  token,
  apiBase,
  onSelectSize,
  onResetSize,
}: {
  open: boolean;
  onClose: () => void;
  initialHeight?: number;
  token?: string | null;
  apiBase: string;
  onSelectSize: (size: string, heightCm: number) => void;
  onResetSize?: () => void;
}) {
  const [heightCm, setHeightCm] = useState(initialHeight);
  const [fit, setFit] = useState<'STANDARD' | 'LOOSE' | 'TALL_HEELS'>('STANDARD');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setHeightCm(initialHeight && initialHeight >= 145 && initialHeight <= 195 ? initialHeight : 162);
    }
  }, [open, initialHeight]);

  const recommended = computeChadorSize(heightCm, fit);

  const handleApply = async () => {
    onSelectSize(recommended, heightCm);
    if (token) {
      setSaving(true);
      try {
        await fetch(`${apiBase}/account/size-profile`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ heightCm, fitPreference: fit }),
        });
      } catch {
        // Non-blocking
      } finally {
        setSaving(false);
      }
    }
    toast.success(`قد پیشنهادی شما (${recommended}) انتخاب شد.`);
    onClose();
  };

  const handleReset = async () => {
    setHeightCm(162);
    setFit('STANDARD');
    if (token) {
      setSaving(true);
      try {
        await fetch(`${apiBase}/account/size-profile`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ heightCm: null, fitPreference: null }),
        });
      } catch {
        // Non-blocking
      } finally {
        setSaving(false);
      }
    }
    onResetSize?.();
    toast.info('پروفایل قد ریست شد.');
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs" onClick={onClose}>
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl"
          >
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Ruler className="h-5 w-5 text-brand" />
                <h3 className="text-sm font-black text-[#1C1917]">سایزیاب سریع چارقد</h3>
              </div>
              <button type="button" onClick={onClose} aria-label="بستن" className="cursor-pointer rounded-full p-1 text-stone-500 hover:bg-stone-100">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-5">
              <div>
                <div className="mb-2 flex items-center justify-between text-xs font-bold">
                  <span className="text-stone-600">قد شما (سانتی‌متر)</span>
                  <span className="rounded-lg bg-brand/10 px-2.5 py-1 text-sm font-black text-brand">
                    {heightCm.toLocaleString('fa-IR')} سانتی‌متر
                  </span>
                </div>
                <input
                  type="range"
                  min={145}
                  max={195}
                  value={heightCm}
                  onChange={(e) => setHeightCm(Number(e.target.value))}
                  className="h-2 w-full cursor-pointer accent-brand"
                />
              </div>

              <div>
                <p className="mb-2 text-xs font-bold text-stone-600">سبک پوشش و کفش</p>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'STANDARD' as const, label: 'استاندارد' },
                    { id: 'LOOSE' as const, label: 'کمی بلندتر' },
                    { id: 'TALL_HEELS' as const, label: 'با کفش پاشنه‌دار' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setFit(opt.id)}
                      className={`cursor-pointer rounded-xl border px-2 py-2.5 text-[11px] font-bold transition ${
                        fit === opt.id
                          ? 'border-brand bg-brand text-white'
                          : 'border-stone-200 bg-stone-50 text-stone-700 hover:border-brand'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between rounded-2xl border border-pink-200 bg-pink-50/70 p-4">
                <div className="flex items-center gap-2 text-xs font-bold text-stone-700">
                  <Sparkles className="h-4 w-4 text-brand" />
                  <span>قد چادر پیشنهادی برای شما:</span>
                </div>
                <span className="text-xl font-black text-brand">{recommended}</span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleApply}
                  className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#1C1917] py-3 text-xs font-bold text-white transition hover:bg-brand disabled:opacity-60"
                >
                  <Check className="h-4 w-4" />
                  <span>اعمال سایز {recommended} روی این محصول</span>
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleReset}
                  className="cursor-pointer rounded-xl border border-stone-200 bg-white px-4 py-3 text-xs font-bold text-stone-600 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-60"
                >
                  ریست قد
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

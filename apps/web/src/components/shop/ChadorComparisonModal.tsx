'use client';

import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Ruler, Sparkles, X } from 'lucide-react';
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
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs" onClick={onClose}>
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[85vh] w-full max-w-4xl overflow-hidden rounded-3xl bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-stone-200 px-6 py-4">
              <div>
                <h3 className="text-base font-black text-[#1C1917]">مقایسه سریع مدل‌های چادر و عبا</h3>
                <p className="mt-0.5 text-xs text-stone-500">در چند ثانیه مدل متناسب با سبک پوشش و موقعیت خود را انتخاب کنید</p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="بستن مقایسه مدل‌ها"
                className="cursor-pointer rounded-full p-1.5 text-stone-500 hover:bg-stone-100 hover:text-stone-900"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="max-h-[calc(85vh-76px)] overflow-auto p-5">
              <div className="grid grid-cols-1 gap-3 md:hidden">
                {models.map((m) => (
                  <div key={m.name} className="space-y-1.5 rounded-2xl border border-stone-200 bg-stone-50/70 p-4 text-xs">
                    <div className="flex items-center justify-between">
                      <h4 className="font-black text-[#1C1917]">{m.name}</h4>
                      <span className="rounded-full bg-brand/10 px-2.5 py-0.5 text-[11px] font-bold text-brand">{m.occasion}</span>
                    </div>
                    <p><strong className="text-stone-700">آستین:</strong> {m.sleeve}</p>
                    <p><strong className="text-stone-700">پوشش:</strong> {m.coverage}</p>
                    <p><strong className="text-stone-700">پارچه پیشنهادی:</strong> {m.fabric}</p>
                    <p><strong className="text-stone-700">ریزش و ایستایی:</strong> {m.drape}</p>
                  </div>
                ))}
              </div>

              <table className="hidden w-full border-collapse text-right text-xs md:table">
                <thead>
                  <tr className="border-b border-stone-200 bg-stone-50 text-stone-700">
                    <th className="p-3 font-extrabold">مدل</th>
                    <th className="p-3 font-extrabold">نوع آستین</th>
                    <th className="p-3 font-extrabold">میزان پوشش</th>
                    <th className="p-3 font-extrabold">مناسبت</th>
                    <th className="p-3 font-extrabold">پارچه و ریزش</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {models.map((m) => (
                    <tr key={m.name} className="hover:bg-pink-50/30">
                      <td className="p-3 font-black text-[#1C1917]">{m.name}</td>
                      <td className="p-3 text-stone-600">{m.sleeve}</td>
                      <td className="p-3 text-stone-600">{m.coverage}</td>
                      <td className="p-3">
                        <span className="inline-block rounded-full bg-brand/10 px-2.5 py-1 text-[11px] font-bold text-brand">
                          {m.occasion}
                        </span>
                      </td>
                      <td className="p-3 text-stone-600">
                        <div className="font-semibold text-stone-800">{m.fabric}</div>
                        <div className="mt-0.5 text-[11px] text-stone-500">{m.drape}</div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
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
}: {
  open: boolean;
  onClose: () => void;
  initialHeight?: number;
  token?: string | null;
  apiBase: string;
  onSelectSize: (size: string) => void;
}) {
  const [heightCm, setHeightCm] = useState(initialHeight);
  const [fit, setFit] = useState<'STANDARD' | 'LOOSE' | 'TALL_HEELS'>('STANDARD');
  const [saving, setSaving] = useState(false);

  const recommended = computeChadorSize(heightCm, fit);

  const handleApply = async () => {
    onSelectSize(recommended);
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
                  max={180}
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

              <button
                type="button"
                disabled={saving}
                onClick={handleApply}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#1C1917] py-3 text-xs font-bold text-white transition hover:bg-brand disabled:opacity-60"
              >
                <Check className="h-4 w-4" />
                <span>اعمال سایز {recommended} روی این محصول</span>
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

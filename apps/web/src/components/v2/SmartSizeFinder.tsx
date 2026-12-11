'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, Ruler, Sparkles } from 'lucide-react';
import { Reveal } from '@/components/motion/MotionPrimitives';
import type { PageContent } from '@/lib/page-content';

function recommendSize(heightCm: number, preferLonger: boolean): string {
  const adjusted = preferLonger ? heightCm + 4 : heightCm;
  if (adjusted <= 155) return '150';
  if (adjusted <= 160) return '155';
  if (adjusted <= 165) return '160';
  if (adjusted <= 170) return '165';
  if (adjusted <= 175) return '170';
  return '175';
}

export function SmartSizeFinder({
  variant = 'luxury',
  copy,
}: {
  variant?: 'luxury' | 'classic';
  copy: Pick<PageContent<'home'>, 'sizeLabel' | 'sizeTitle' | 'sizeText'>;
}) {
  const [height, setHeight] = useState<number>(162);
  const [preferLonger, setPreferLonger] = useState<boolean>(false);

  const recommended = recommendSize(height, preferLonger);
  const isClassic = variant === 'classic';

  return (
    <section className="store-container">
      <Reveal>
        <div
          className={`overflow-hidden rounded-3xl border shadow-sm ${
            isClassic
              ? 'border-pink-200/80 bg-gradient-to-l from-white via-pink-50/30 to-white'
              : 'border-stone-200 bg-white'
          }`}
        >
          <div className="grid grid-cols-1 items-center gap-8 p-6 md:grid-cols-12 md:p-10">
            {/* Info & Controls */}
            <div className="space-y-5 md:col-span-7">
              <div
                className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-bold ${
                  isClassic
                    ? 'bg-brand/10 text-brand'
                    : 'bg-amber-50 text-[#A16207]'
                }`}
              >
                <Ruler className="h-3.5 w-3.5" />
                <span>{copy.sizeLabel}</span>
              </div>

              <h2 className="text-2xl font-black text-ink-heading md:text-3xl">
                {copy.sizeTitle}
              </h2>

              <p className="whitespace-pre-line text-sm leading-7 text-ink-body">
                {copy.sizeText}
              </p>

              {/* Height Slider */}
              <div
                className={`space-y-3 rounded-2xl p-5 ${
                  isClassic ? 'bg-surface' : 'bg-[#FAFAF9]'
                }`}
              >
                <div className="flex items-center justify-between text-sm">
                  <label htmlFor={`height-slider-${variant}`} className="font-bold text-ink-title">
                    قد شما:
                  </label>
                  <span
                    className={`text-lg font-black ${
                      isClassic ? 'text-brand' : 'text-[#1C1917]'
                    }`}
                  >
                    {height.toLocaleString('fa-IR')} سانتی‌متر
                  </span>
                </div>

                <input
                  id={`height-slider-${variant}`}
                  type="range"
                  min={148}
                  max={182}
                  value={height}
                  onChange={(e) => setHeight(Number(e.target.value))}
                  className={`h-2 w-full cursor-pointer ${
                    isClassic ? 'accent-brand' : 'accent-[#1C1917]'
                  }`}
                />

                <div className="flex justify-between text-[11px] text-ink-muted">
                  <span>۱۴۸ سانتی‌متر</span>
                  <span>۱۶۵ سانتی‌متر</span>
                  <span>۱۸۲ سانتی‌متر</span>
                </div>

                <label className="mt-2 flex cursor-pointer items-center gap-2.5 pt-2 text-xs font-semibold text-ink-title">
                  <input
                    type="checkbox"
                    checked={preferLonger}
                    onChange={(e) => setPreferLonger(e.target.checked)}
                    className="h-4 w-4 accent-brand"
                  />
                  <span>معمولاً کفش پاشنه‌دار می‌پوشم یا قد کمی بلندتر می‌پسندم</span>
                </label>
              </div>
            </div>

            {/* Live Recommendation Card */}
            <div
              className={`flex flex-col items-center justify-center rounded-2xl p-8 text-center text-white md:col-span-5 ${
                isClassic
                  ? 'bg-gradient-to-br from-brand via-brand-hover to-[#9d0659] shadow-lg'
                  : 'bg-[#1C1917]'
              }`}
            >
              <span
                className={`flex items-center gap-1.5 text-xs font-medium ${
                  isClassic ? 'text-pink-100' : 'text-amber-400'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>سایز پیشنهادی دقیق برای شما</span>
              </span>

              <div
                className={`my-4 flex h-28 w-28 items-center justify-center overflow-hidden rounded-full border-2 bg-white/10 text-4xl font-black tracking-tight text-white ${
                  isClassic ? 'border-white/60' : 'border-amber-400/60'
                }`}
              >
                <AnimatePresence mode="wait">
                  <motion.span
                    key={recommended}
                    initial={{ opacity: 0, scale: 0.65, y: 10 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.65, y: -10 }}
                    transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                  >
                    {recommended}
                  </motion.span>
                </AnimatePresence>
              </div>

              <p
                className={`text-xs leading-6 ${
                  isClassic ? 'text-white/90' : 'text-stone-300'
                }`}
              >
                چادرها و عباهای قد <strong>{recommended}</strong> بهترین ایستایی و ریزش را روی قد{' '}
                {height.toLocaleString('fa-IR')} سانتی‌متر دارند.
              </p>

              <Link
                href={`/shop?length=${recommended}`}
                className={`mt-6 inline-flex items-center gap-2 rounded-full px-6 py-3 text-xs font-bold transition ${
                  isClassic
                    ? 'bg-white text-brand shadow-md hover:bg-pink-50'
                    : 'bg-brand text-white hover:bg-brand-hover'
                }`}
              >
                <span>مشاهده مدل‌های موجود قد {recommended}</span>
                <ChevronLeft className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}

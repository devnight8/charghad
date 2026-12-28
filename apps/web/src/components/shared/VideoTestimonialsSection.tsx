'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Play,
  Quote,
  ShoppingBag,
  Star,
  X,
} from 'lucide-react';
import { LUXURY_EASE, Reveal } from '@/components/motion/MotionPrimitives';
import { useSiteConfig } from '@/context/SiteConfigContext';
import type { PageContent } from '@/lib/page-content';

interface TestimonialReel {
  id: string;
  customerName: string;
  city: string;
  quote: string;
  duration: string;
  posterUrl: string;
  videoUrl: string;
  productTitle: string;
  productSlug: string;
  rating: number;
}

const TESTIMONIAL_REELS: TestimonialReel[] = [
  {
    id: 'reel-1',
    customerName: 'خانم زهرا محمدی',
    city: 'اهواز',
    quote: '«دقیقاً مطابق عکس بود؛ پارچه‌اش اصلاً چروک نمیشه و ایستایی خیلی شیکی داره.»',
    duration: '02:40',
    posterUrl: '/images/categories/chador-1.webp',
    videoUrl: '/videos/testimonial-1.mp4',
    productTitle: 'عبا جده مدل لعیا',
    productSlug: 'laya-jeddah-abaya',
    rating: 5,
  },
  {
    id: 'reel-2',
    customerName: 'خانم فاطمه رضایی',
    city: 'تهران',
    quote: '«مشکی پرکلاغی و خیلی سبک! با راهنمای سایز قد ۱۵۵ گرفتم و دقیقاً اندازه بود.»',
    duration: '02:15',
    posterUrl: '/images/categories/abaya-manteau-1.webp',
    videoUrl: '/videos/testimonial-1.mp4',
    productTitle: 'چادر بحرینی کرپ مات',
    productSlug: 'bahraini-matte-crepe-chador',
    rating: 5,
  },
  {
    id: 'reel-3',
    customerName: 'خانم مریم حسینی',
    city: 'اصفهان',
    quote: '«بسته‌بندی بسیار شیک، دوخت مزونی تمیز و ارسال سریع‌تر از چیزی که فکر می‌کردم.»',
    duration: '01:55',
    posterUrl: '/images/wp-migrated/video-poster-1.webp',
    videoUrl: '/videos/testimonial-1.mp4',
    productTitle: 'عبا جده مدل رز بارانی',
    productSlug: 'rose-barani-abaya',
    rating: 5,
  },
  {
    id: 'reel-4',
    customerName: 'خانم سارا کریمی',
    city: 'شیراز',
    quote: '«ایستایی روسری فوق‌العاده‌ست و اصلاً سر نمی‌خوره. رنگش از نزدیک خیلی قشنگ‌تره.»',
    duration: '01:42',
    posterUrl: '/images/categories/scarves-and-shawls.webp',
    videoUrl: '/videos/testimonial-1.mp4',
    productTitle: 'روسری ابریشم ژاکارد',
    productSlug: 'jacquard-silk-scarf',
    rating: 5,
  },
  {
    id: 'reel-5',
    customerName: 'خانم نرگس احمدی',
    city: 'مشهد',
    quote: '«مچ جواهردوزیش خیلی ظریف کار شده؛ توی مهمونی همه سراغش رو گرفتن!»',
    duration: '02:08',
    posterUrl: '/images/wp-migrated/video-poster-1.webp',
    videoUrl: '/videos/testimonial-1.mp4',
    productTitle: 'عبای مجلسی احلام',
    productSlug: 'ahlam-jeweled-abaya',
    rating: 5,
  },
  {
    id: 'reel-6',
    customerName: 'خانم الهام موسوی',
    city: 'تبریز',
    quote: '«سومین خریدم از چارقد هست؛ کیفیت دوخت و پاسخگویی پشتیبانی واقعاً بی‌نظیره.»',
    duration: '01:50',
    posterUrl: '/images/wp-migrated/video-poster-2.webp',
    videoUrl: '/videos/testimonial-1.mp4',
    productTitle: 'چادر جده حوریا',
    productSlug: 'houria-jeddah-chador',
    rating: 5,
  },
];

export function VideoTestimonialsSection({
  variant = 'classic',
  copy,
}: {
  variant?: 'classic' | 'luxury';
  copy: Pick<PageContent<'home'>, 'videosLabel' | 'videosTitle' | 'videosText' | 'videosTrust'>;
}) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const sliderRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef({ active: false, startX: 0, startScroll: 0, moved: false });
  const [isDragging, setIsDragging] = useState(false);
  const isLuxury = variant === 'luxury';
  const { videos } = useSiteConfig();
  const testimonialReels: TestimonialReel[] =
    videos.length > 0
      ? videos.map((video, index) => ({
          id: video.id,
          customerName: video.customerName || video.title,
          city: video.city || 'ایران',
          quote: video.quote || `«${video.title}»`,
          duration: video.duration || '00:30',
          posterUrl: video.posterUrl,
          videoUrl: video.videoUrl,
          productTitle: video.productTitle || 'مشاهده محصول',
          productSlug: video.productSlug || 'shop',
          rating: video.rating || 5,
        }))
      : TESTIMONIAL_REELS.map((reel, index) => ({ ...reel, id: reel.id || `reel-${index + 1}` }));

  const scrollSlider = (direction: 'next' | 'prev') => {
    const el = sliderRef.current;
    if (!el) return;
    const cardWidth = el.clientWidth / 2;
    // In RTL, scrolling "next" moves toward negative scrollLeft
    const offset = direction === 'next' ? -cardWidth : cardWidth;
    el.scrollBy({ left: offset, behavior: 'smooth' });
  };

  const onSliderPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    const el = sliderRef.current;
    if (!el) return;
    dragRef.current = { active: true, startX: e.clientX, startScroll: el.scrollLeft, moved: false };
  };

  const onSliderPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    const el = sliderRef.current;
    if (!drag.active || !el) return;
    const delta = e.clientX - drag.startX;
    if (!drag.moved) {
      if (Math.abs(delta) < 6) return;
      drag.moved = true;
      setIsDragging(true);
      el.setPointerCapture(e.pointerId);
    }
    el.scrollLeft = drag.startScroll - delta;
  };

  const endSliderDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag.active) return;
    drag.active = false;
    const el = sliderRef.current;
    if (el?.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
    if (!drag.moved || !el) return;
    setIsDragging(false);
    const cards = Array.from(el.children) as HTMLElement[];
    const edge = el.getBoundingClientRect().right;
    const nearest = cards.reduce((best, card) =>
      Math.abs(card.getBoundingClientRect().right - edge) <
      Math.abs(best.getBoundingClientRect().right - edge)
        ? card
        : best,
    );
    el.scrollBy({ left: nearest.getBoundingClientRect().right - edge, behavior: 'smooth' });
  };

  const onSliderClickCapture = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!dragRef.current.moved) return;
    dragRef.current.moved = false;
    e.preventDefault();
    e.stopPropagation();
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (activeIndex === null) return;
      if (e.key === 'Escape') setActiveIndex(null);
      if (e.key === 'ArrowLeft') {
        setActiveIndex((prev) =>
          prev === null ? null : (prev + 1) % testimonialReels.length,
        );
      }
      if (e.key === 'ArrowRight') {
        setActiveIndex((prev) =>
          prev === null
            ? null
            : (prev - 1 + testimonialReels.length) % testimonialReels.length,
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIndex, testimonialReels.length]);

  const activeReel = activeIndex !== null ? testimonialReels[activeIndex] : null;
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://charghadhejab.com').replace(/\/$/, '');
  const toAbsUrl = (u: string) => (/^https?:\/\//i.test(u) ? u : `${siteUrl}${u.startsWith('/') ? '' : '/'}${u}`);
  const toIsoDuration = (raw: string): string | undefined => {
    const m = /^(\d{1,2}):(\d{2})$/.exec((raw || '').trim());
    if (!m) return undefined;
    return `PT${Number(m[1])}M${Number(m[2])}S`;
  };
  const videoSchemas = testimonialReels
    .filter((r) => r.videoUrl && r.posterUrl)
    .slice(0, 6)
    .map((r) => ({
      '@type': 'VideoObject',
      name: `تجربه خرید ${r.customerName} — ${r.productTitle}`,
      description: r.quote.replace(/[«»]/g, '').trim() || `ویدئوی رضایت مشتری از ${r.productTitle} در حجاب‌سرای چارقد`,
      thumbnailUrl: toAbsUrl(r.posterUrl),
      contentUrl: toAbsUrl(r.videoUrl),
      uploadDate: '2026-12-01T00:00:00+03:30',
      ...(toIsoDuration(r.duration) ? { duration: toIsoDuration(r.duration) } : {}),
    }));

  return (
    <section className="store-container">
      {videoSchemas.length > 0 && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@graph': videoSchemas,
            }).replace(/</g, '\\u003c'),
          }}
        />
      )}
      <Reveal>
        <div
          className={`relative overflow-hidden rounded-[2rem] p-6 md:p-10 ${
            isLuxury
              ? 'border border-stone-800 bg-gradient-to-br from-[#1C1917] via-[#261620] to-[#1C1917] text-white shadow-2xl'
              : 'border border-pink-100 bg-gradient-to-br from-[#fff5fa] via-white to-[#fdf2f8] text-ink-heading shadow-[0_24px_60px_-28px_rgba(228,9,127,0.2)]'
          }`}
        >
          {/* Ambient Decorative Glows */}
          <div
            className={`pointer-events-none absolute -top-24 -left-24 h-72 w-72 rounded-full blur-3xl ${
              isLuxury ? 'bg-brand/20' : 'bg-brand/10'
            }`}
          />
          <div
            className={`pointer-events-none absolute -right-20 -bottom-24 h-64 w-64 rounded-full blur-3xl ${
              isLuxury ? 'bg-amber-500/10' : 'bg-pink-300/15'
            }`}
          />

          {/* Section Header + Trust Pill + Slider Arrows */}
          <div className="relative mb-8 flex flex-wrap items-end justify-between gap-5">
            <div className="space-y-2">
              <div
                className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-xs font-bold ${
                  isLuxury
                    ? 'bg-white/10 text-amber-300'
                    : 'bg-brand/10 text-brand'
                }`}
              >
                <Quote className="h-3.5 w-3.5" />
                <span>{copy.videosLabel}</span>
              </div>
              <h2
                className={`text-2xl font-black md:text-3xl ${
                  isLuxury ? 'text-white' : 'text-ink-heading'
                }`}
              >
                {copy.videosTitle}
              </h2>
              <p
                className={`whitespace-pre-line text-xs md:text-sm ${
                  isLuxury ? 'text-stone-300' : 'text-ink-body'
                }`}
              >
                {copy.videosText}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* Verified Trust Summary Pill */}
              <div
                className={`flex items-center gap-3 rounded-2xl border px-4 py-2.5 backdrop-blur-md ${
                  isLuxury
                    ? 'border-white/15 bg-white/5'
                    : 'border-pink-200/70 bg-white/90 shadow-sm'
                }`}
              >
                <div className="text-left">
                  <div className="flex items-center gap-0.5 text-amber-400">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star key={i} className="h-3 w-3 fill-current" />
                    ))}
                  </div>
                  <p
                    className={`mt-0.5 text-[11px] font-semibold ${
                      isLuxury ? 'text-stone-300' : 'text-ink-muted'
                    }`}
                  >
                    {copy.videosTrust}
                  </p>
                </div>
                <div
                  className={`border-r pr-3 text-xl font-black ${
                    isLuxury
                      ? 'border-white/15 text-amber-300'
                      : 'border-pink-100 text-brand'
                  }`}
                >
                  ۴.۹
                </div>
              </div>

              {/* Slider Prev / Next Controls */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => scrollSlider('prev')}
                  aria-label="اسلاید قبلی ویدیوها"
                  className={`flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border transition ${
                    isLuxury
                      ? 'border-white/15 bg-white/10 text-white hover:border-brand hover:bg-brand'
                      : 'border-pink-200 bg-white text-ink-heading shadow-sm hover:border-brand hover:bg-brand hover:text-white'
                  }`}
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollSlider('next')}
                  aria-label="اسلاید بعدی ویدیوها"
                  className={`flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border transition ${
                    isLuxury
                      ? 'border-white/15 bg-white/10 text-white hover:border-brand hover:bg-brand'
                      : 'border-pink-200 bg-white text-ink-heading shadow-sm hover:border-brand hover:bg-brand hover:text-white'
                  }`}
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
              </div>
            </div>
          </div>

          {/* 4-Visible Horizontal Snap Slider */}
          <div
            ref={sliderRef}
            onPointerDown={onSliderPointerDown}
            onPointerMove={onSliderPointerMove}
            onPointerUp={endSliderDrag}
            onPointerCancel={endSliderDrag}
            onClickCapture={onSliderClickCapture}
            onDragStart={(e) => e.preventDefault()}
            className={`relative -mt-3 flex gap-4 overflow-x-auto pt-3 pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${
              isDragging ? 'cursor-grabbing select-none' : 'cursor-grab snap-x snap-mandatory'
            }`}
          >
            {testimonialReels.map((reel, idx) => (
              <motion.div
                key={reel.id}
                whileHover={{ y: -6 }}
                transition={{ duration: 0.3, ease: LUXURY_EASE }}
                className="group relative flex h-[410px] w-[82%] shrink-0 snap-start flex-col justify-between overflow-hidden rounded-3xl bg-stone-950 shadow-xl sm:w-[47%] lg:w-[calc(25%-12px)]"
              >
                {/* Poster Background */}
                <img
                  src={reel.posterUrl}
                  alt={reel.customerName}
                  loading="lazy"
                  className="absolute inset-0 h-full w-full object-cover object-top opacity-90 transition duration-700 group-hover:scale-105 group-hover:opacity-80"
                />

                {/* Cinematic Gradient Scrim */}
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-black/35" />

                {/* Top Row: Verified Badge & Duration */}
                <div className="relative z-10 flex items-center justify-between p-3.5">
                  <span className="inline-flex items-center gap-1 rounded-full bg-black/55 px-2.5 py-1 text-[10px] font-bold text-white">
                    <CheckCircle2 className="h-3 w-3 text-emerald-400" />
                    <span>خریدار تاییدشده</span>
                  </span>
                  <span className="rounded-full bg-black/60 px-2.5 py-1 text-[10px] font-bold text-white">
                    {reel.duration}
                  </span>
                </div>

                {/* Center Play Button (Zero continuous animate-ping repaint) */}
                <button
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-label={`پخش ویدیو ${reel.customerName}`}
                  className="relative z-10 mx-auto flex h-14 w-14 cursor-pointer items-center justify-center rounded-full border border-white/40 bg-brand/95 text-white shadow-xl transition-transform duration-200 group-hover:scale-110 group-hover:bg-brand"
                >
                  <Play className="relative mr-0.5 h-5 w-5 fill-current" />
                </button>

                {/* Bottom Frosted Quote + Shoppable Product Link */}
                <div className="relative z-10 space-y-2.5 p-3.5">
                  <div className="space-y-1">
                    <div className="flex items-center gap-0.5 text-amber-400">
                      {Array.from({ length: reel.rating }).map((_, i) => (
                        <Star key={i} className="h-3 w-3 fill-current" />
                      ))}
                    </div>
                    <p className="line-clamp-2 text-[11px] font-medium leading-5 text-white/95">
                      {reel.quote}
                    </p>
                    <p className="text-[11px] font-bold text-stone-300">
                      {reel.customerName} • <span className="font-normal">{reel.city}</span>
                    </p>
                  </div>

                  <Link
                    href={`/product/${reel.productSlug}`}
                    className="flex items-center justify-between rounded-xl border border-white/20 bg-white/15 px-3 py-2 text-[11px] font-bold text-white backdrop-blur-md transition hover:bg-brand"
                  >
                    <span className="flex items-center gap-1.5 truncate">
                      <ShoppingBag className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{reel.productTitle}</span>
                    </span>
                    <ChevronLeft className="h-3.5 w-3.5 shrink-0" />
                  </Link>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </Reveal>

      {/* Cinema Reels Video Modal Player */}
      <AnimatePresence>
        {activeReel && activeIndex !== null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md"
            onClick={() => setActiveIndex(null)}
          >
            {/* Close */}
            <button
              type="button"
              aria-label="بستن ویدیو"
              onClick={() => setActiveIndex(null)}
              className="absolute top-5 left-5 z-20 cursor-pointer rounded-full bg-white/15 p-2.5 text-white transition hover:bg-brand"
            >
              <X className="h-5 w-5" />
            </button>

            {/* Prev / Next Reel Buttons */}
            <button
              type="button"
              aria-label="ویدیو قبلی"
              onClick={(e) => {
                e.stopPropagation();
                setActiveIndex(
                  (activeIndex - 1 + testimonialReels.length) % testimonialReels.length,
                );
              }}
              className="absolute top-1/2 right-4 z-20 hidden -translate-y-1/2 cursor-pointer rounded-full bg-white/15 p-3 text-white backdrop-blur transition hover:bg-brand sm:flex"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
            <button
              type="button"
              aria-label="ویدیو بعدی"
              onClick={(e) => {
                e.stopPropagation();
                setActiveIndex((activeIndex + 1) % testimonialReels.length);
              }}
              className="absolute top-1/2 left-4 z-20 hidden -translate-y-1/2 cursor-pointer rounded-full bg-white/15 p-3 text-white backdrop-blur transition hover:bg-brand sm:flex"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>

            {/* Modal Body */}
            <motion.div
              key={activeReel.id}
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94 }}
              transition={{ duration: 0.28, ease: LUXURY_EASE }}
              onClick={(e) => e.stopPropagation()}
              className="flex w-full max-w-md flex-col overflow-hidden rounded-3xl border border-white/15 bg-[#1C1917] shadow-2xl"
            >
              <div className="relative flex aspect-[9/14] max-h-[68vh] w-full items-center justify-center bg-black">
                <video
                  key={activeReel.id}
                  controls
                  autoPlay
                  playsInline
                  preload="auto"
                  className="h-full w-full bg-black object-contain"
                >
                  <source src={activeReel.videoUrl} type="video/mp4" />
                </video>
              </div>

              <div className="space-y-3 p-5 text-white">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-extrabold">
                    {activeReel.customerName} ({activeReel.city})
                  </span>
                  <div className="flex items-center gap-0.5 text-amber-400">
                    {Array.from({ length: activeReel.rating }).map((_, i) => (
                      <Star key={i} className="h-3.5 w-3.5 fill-current" />
                    ))}
                  </div>
                </div>
                <p className="text-xs leading-6 text-stone-300">{activeReel.quote}</p>
                <Link
                  href={`/product/${activeReel.productSlug}`}
                  onClick={() => setActiveIndex(null)}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-brand py-2.5 text-xs font-bold text-white transition hover:bg-brand-hover"
                >
                  <ShoppingBag className="h-4 w-4" />
                  <span>مشاهده و خرید {activeReel.productTitle}</span>
                </Link>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

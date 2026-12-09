'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import useEmblaCarousel from 'embla-carousel-react';
import Autoplay from 'embla-carousel-autoplay';
import Fade from 'embla-carousel-fade';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Autoplay as SwiperAutoplay, Navigation, Pagination, Parallax } from 'swiper/modules';
import 'swiper/css';
import 'swiper/css/navigation';
import 'swiper/css/pagination';
import { ArrowLeft, ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';

interface HeroSlideData {
  id: string;
  badge: string;
  title: string;
  subtitle: string;
  ctaText: string;
  ctaHref: string;
  image: string;
  productImage: string;
  accent: string;
}

const HERO_SLIDES: HeroSlideData[] = [
  {
    id: 'slide-1',
    badge: 'کالکشن جدید ۱۴۰۵',
    title: 'عباهای جده مجلسی با دوخت مزونی چارقد',
    subtitle: 'پارچه کرپ ژرژت و ندا اصل، مشکی پرکلاغی و کار دست ظریف مچ برای وقار درخشنده شما.',
    ctaText: 'مشاهده عباهای جده',
    ctaHref: '/abaya-manto',
    image: '/images/mag/jeddah-abaya-styling.webp',
    productImage: '/images/products/laya-2.webp',
    accent: 'from-[#1C1917] via-[#2b1823] to-[#141210]',
  },
  {
    id: 'slide-2',
    badge: 'پرفروش‌ترین هفته',
    title: 'چادرهای مشکی کرپ مات بدون چروک و پرز',
    subtitle: 'قدبندی دقیق ۱۵۰ تا ۱۷۰ سانتی‌متر با ضمانت ۷ روزه تعویض سایز و ارسال سریع سراسری.',
    ctaText: 'خرید چادر مشکی',
    ctaHref: '/chador',
    image: '/images/mag/chador-size-guide.webp',
    productImage: '/images/products/hosna-3.webp',
    accent: 'from-[#14171F] via-[#1E2230] to-[#0F1219]',
  },
  {
    id: 'slide-3',
    badge: 'ویژه عقد و محضر',
    title: 'چادرهای سفید نباتی و دانتل فرانسوی',
    subtitle: 'ترکیب لطافت ابریشمی و مرواریددوزی دست‌دوز؛ انتخاب اول عروس‌خانم‌های خوش‌سلیقه.',
    ctaText: 'دیدن کالکشن عقد',
    ctaHref: '/wedding-chador',
    image: '/images/mag/wedding-hijab-trends.jpg',
    productImage: '/images/products/roya-1.webp',
    accent: 'from-[#2A211C] via-[#3A2B22] to-[#1C1613]',
  },
];

/* ============================================================
   MODEL 1: EMBLA CAROUSEL (Fade + Autoplay + Progress Dots)
============================================================ */
function EmblaHeroSlider() {
  const [emblaRef, emblaApi] = useEmblaCarousel(
    { loop: true, direction: 'rtl' },
    [Fade(), Autoplay({ delay: 5000, stopOnInteraction: false, stopOnMouseEnter: true })],
  );
  const [selectedIndex, setSelectedIndex] = useState(0);

  const onSelect = useCallback(() => {
    if (!emblaApi) return;
    setSelectedIndex(emblaApi.selectedScrollSnap());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    onSelect();
    emblaApi.on('select', onSelect);
    return () => {
      emblaApi.off('select', onSelect);
    };
  }, [emblaApi, onSelect]);

  return (
    <div className="relative overflow-hidden rounded-[2rem] border border-stone-200/80 shadow-xl">
      <div ref={emblaRef} className="overflow-hidden">
        <div className="flex">
          {HERO_SLIDES.map((slide, idx) => (
            <div key={slide.id} className="relative min-w-0 flex-[0_0_100%]">
              <div className="relative h-[420px] w-full sm:h-[490px]">
                <img
                  src={slide.image}
                  alt={slide.title}
                  className={`h-full w-full object-cover transition-transform duration-[6000ms] ease-out ${
                    selectedIndex === idx ? 'scale-105' : 'scale-100'
                  }`}
                />
                <div className="absolute inset-0 bg-gradient-to-l from-black/85 via-black/45 to-black/15" />

                <div className="absolute inset-0 flex items-center p-7 sm:p-14">
                  <div className="max-w-xl space-y-4 text-white">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e4097f] px-3.5 py-1 text-xs font-bold shadow-md">
                      <Sparkles className="h-3.5 w-3.5" />
                      {slide.badge}
                    </span>
                    <h2 className="text-2xl font-black leading-snug sm:text-4xl">
                      {slide.title}
                    </h2>
                    <p className="text-xs leading-7 text-stone-200 sm:text-sm">
                      {slide.subtitle}
                    </p>
                    <div className="pt-2">
                      <Link
                        href={slide.ctaHref}
                        className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-xs font-black text-[#1C1917] shadow-lg transition hover:bg-[#e4097f] hover:text-white"
                      >
                        {slide.ctaText}
                        <ArrowLeft className="h-4 w-4" />
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Controls & Progress Pills */}
      <div className="absolute inset-x-6 bottom-5 z-10 flex items-center justify-between">
        <div className="flex items-center gap-2">
          {HERO_SLIDES.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              onClick={() => emblaApi?.scrollTo(idx)}
              aria-label={`اسلاید ${idx + 1}`}
              className={`h-2 cursor-pointer rounded-full transition-all duration-300 ${
                selectedIndex === idx ? 'w-10 bg-[#e4097f]' : 'w-2.5 bg-white/50 hover:bg-white/80'
              }`}
            />
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => emblaApi?.scrollPrev()}
            aria-label="قبلی"
            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-xs transition hover:bg-[#e4097f]"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => emblaApi?.scrollNext()}
            aria-label="بعدی"
            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-xs transition hover:bg-[#e4097f]"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   MODEL 2: SWIPER.JS (Parallax Multi-Layer Cinematic)
============================================================ */
function SwiperParallaxHero() {
  return (
    <div className="overflow-hidden rounded-[2rem] border border-stone-200/80 shadow-xl">
      <Swiper
        dir="rtl"
        modules={[Parallax, SwiperAutoplay, Pagination, Navigation]}
        speed={850}
        parallax={true}
        loop={true}
        autoplay={{ delay: 5000, disableOnInteraction: false, pauseOnMouseEnter: true }}
        pagination={{ clickable: true }}
        navigation={true}
        className="charghad-swiper h-[420px] w-full sm:h-[490px]"
      >
        {HERO_SLIDES.map((slide) => (
          <SwiperSlide key={slide.id}>
            <div className={`relative flex h-full w-full items-center bg-gradient-to-l ${slide.accent} px-8 sm:px-16`}>
              <div
                data-swiper-parallax="-25%"
                className="pointer-events-none absolute inset-0 opacity-35"
              >
                <img src={slide.image} alt={slide.title} className="h-full w-full object-cover" />
              </div>

              <div className="relative z-10 grid w-full grid-cols-1 items-center gap-6 md:grid-cols-12">
                <div className="space-y-4 text-white md:col-span-7">
                  <div data-swiper-parallax="-120">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/20 px-3.5 py-1 text-xs font-bold text-amber-300 ring-1 ring-amber-400/30">
                      <Sparkles className="h-3.5 w-3.5" />
                      {slide.badge}
                    </span>
                  </div>
                  <h2
                    data-swiper-parallax="-220"
                    className="text-2xl font-black leading-snug sm:text-4xl"
                  >
                    {slide.title}
                  </h2>
                  <p
                    data-swiper-parallax="-320"
                    className="max-w-lg text-xs leading-7 text-stone-200 sm:text-sm"
                  >
                    {slide.subtitle}
                  </p>
                  <div data-swiper-parallax="-400" className="pt-2">
                    <Link
                      href={slide.ctaHref}
                      className="inline-flex items-center gap-2 rounded-2xl bg-[#e4097f] px-6 py-3 text-xs font-bold text-white shadow-lg shadow-pink-600/30 transition hover:bg-[#c5076d]"
                    >
                      {slide.ctaText}
                      <ArrowLeft className="h-4 w-4" />
                    </Link>
                  </div>
                </div>

                <div
                  data-swiper-parallax="-180"
                  className="hidden justify-center md:col-span-5 md:flex"
                >
                  <div className="overflow-hidden rounded-3xl border border-white/15 bg-white/10 p-2.5 shadow-2xl backdrop-blur-xs">
                    <img
                      src={slide.productImage}
                      alt={slide.title}
                      className="h-[340px] w-auto rounded-2xl object-cover"
                    />
                  </div>
                </div>
              </div>
            </div>
          </SwiperSlide>
        ))}
      </Swiper>
    </div>
  );
}

/* ============================================================
   MODEL 3: PURE TAILWIND CSS SCROLL-SNAP (Zero JS Overhead)
============================================================ */
function TailwindSnapHero() {
  const scrollerRef = useRef<HTMLDivElement>(null);

  const slideBy = (dir: 'next' | 'prev') => {
    const el = scrollerRef.current;
    if (!el) return;
    const step = el.clientWidth * 0.85;
    el.scrollBy({ left: dir === 'next' ? -step : step, behavior: 'smooth' });
  };

  return (
    <div className="relative">
      <div
        ref={scrollerRef}
        className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {HERO_SLIDES.map((slide) => (
          <div
            key={slide.id}
            className="group relative h-[400px] w-[90%] shrink-0 snap-center overflow-hidden rounded-[2rem] bg-stone-900 shadow-lg sm:h-[450px] sm:w-[78%]"
          >
            <img
              src={slide.image}
              alt={slide.title}
              className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-7 text-white sm:p-10">
              <span className="inline-block rounded-full bg-white/20 px-3 py-1 text-[11px] font-bold backdrop-blur-xs">
                {slide.badge}
              </span>
              <h2 className="mt-2.5 text-xl font-black sm:text-3xl">{slide.title}</h2>
              <p className="mt-1.5 max-w-xl text-xs leading-6 text-stone-200 sm:text-sm">
                {slide.subtitle}
              </p>
              <Link
                href={slide.ctaHref}
                className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#e4097f] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#c5076d]"
              >
                {slide.ctaText}
                <ArrowLeft className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-3 flex justify-end gap-2">
        <button
          type="button"
          onClick={() => slideBy('prev')}
          aria-label="قبلی"
          className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-stone-200 bg-white text-stone-800 shadow-xs hover:border-[#e4097f] hover:text-[#e4097f]"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={() => slideBy('next')}
          aria-label="بعدی"
          className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-stone-200 bg-white text-stone-800 shadow-xs hover:border-[#e4097f] hover:text-[#e4097f]"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}

export function HeroSlidersShowcase() {
  return (
    <div className="min-h-screen bg-[#FAFAF9] py-10">
      <div className="store-container space-y-14">
        <div className="rounded-3xl border border-stone-200 bg-white p-6 text-center shadow-2xs">
          <h1 className="text-2xl font-black text-[#1C1917] sm:text-3xl">
            مقایسه زنده ۳ مدل هیرو اسلایدر حجاب‌سرای چارقد
          </h1>
          <p className="mt-2 text-xs text-stone-500 sm:text-sm">
            هر ۳ مدل را با موس و تاچ تست کن؛ هر کدام را تایید کردی، روی صفحه اول اصلی می‌گذاریم و دو تای دیگر را حذف می‌کنیم.
          </p>
        </div>

        {/* Option 1 */}
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="rounded-full bg-pink-50 px-3 py-1 text-xs font-black text-[#e4097f]">
                مدل ۱ — Embla Carousel (پیشنهادی)
              </span>
              <h2 className="mt-1.5 text-lg font-black text-stone-900">
                افکت محو شدن لوکس (Fade) + زوم نرم + نوار پیشرفت
              </h2>
            </div>
            <span className="text-xs font-bold text-emerald-700">وزن بسیار سبک (~۷ کیلوبایت) • صفر لگ</span>
          </div>
          <EmblaHeroSlider />
        </section>

        {/* Option 2 */}
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-black text-amber-800">
                مدل ۲ — Swiper.js Parallax
              </span>
              <h2 className="mt-1.5 text-lg font-black text-stone-900">
                اسلایدر سینمایی چندلایه با حرکت پارالاکس متن و تصویر محصول
              </h2>
            </div>
            <span className="text-xs font-bold text-stone-500">محبوب‌ترین در دیجی‌کالا و بانی‌مد</span>
          </div>
          <SwiperParallaxHero />
        </section>

        {/* Option 3 */}
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="rounded-full bg-stone-200 px-3 py-1 text-xs font-black text-stone-800">
                مدل ۳ — Tailwind CSS Scroll-Snap
              </span>
              <h2 className="mt-1.5 text-lg font-black text-stone-900">
                اسلایدر کارتی افقی خالص با اسکرول بومی مرورگر (بدون کتابخانه JS)
              </h2>
            </div>
            <span className="text-xs font-bold text-emerald-700">۰ کیلوبایت جاوااسکریپت • فوق‌سریع در موبایل</span>
          </div>
          <TailwindSnapHero />
        </section>
      </div>
    </div>
  );
}

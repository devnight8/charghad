'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import useEmblaCarousel from 'embla-carousel-react';
import Autoplay from 'embla-carousel-autoplay';
import Fade from 'embla-carousel-fade';
import { ArrowLeft, ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import { useSiteConfig } from '@/context/SiteConfigContext';

export interface HeroSlideItem {
  id: string;
  badge: string;
  title: string;
  subtitle: string;
  ctaText: string;
  ctaHref: string;
  secondaryText?: string;
  secondaryHref?: string;
  image: string;
  mobileImage?: string | null;
}

const DEFAULT_HERO_SLIDES: HeroSlideItem[] = [
  {
    id: 'embla-1',
    badge: 'کالکشن جدید ۱۴۰۵',
    title: 'عباهای جده مجلسی با دوخت مزونی چارقد',
    subtitle:
      'پارچه کرپ ژرژت و ندا اصل، مشکی پرکلاغی و کار دست ظریف مچ برای وقار درخشنده شما.',
    ctaText: 'مشاهده عباهای جده',
    ctaHref: '/abaya-manteau',
    secondaryText: 'فروشگاه کامل',
    secondaryHref: '/shop',
    image: '/images/mag/jeddah-abaya-styling.webp',
  },
  {
    id: 'embla-2',
    badge: 'پرفروش‌ترین هفته',
    title: 'چادرهای مشکی کرپ مات بدون چروک و پرز',
    subtitle:
      'قدبندی دقیق ۱۵۰ تا ۱۷۰ سانتی‌متر با ضمانت اصالت پارچه، دوخت مزونی و ارسال سریع سراسری.',
    ctaText: 'خرید چادر مشکی',
    ctaHref: '/chador',
    secondaryText: 'راهنمای انتخاب قد',
    secondaryHref: '/mag/black-chador-models-size-guide',
    image: '/images/mag/chador-size-guide.webp',
  },
  {
    id: 'embla-3',
    badge: 'ویژه عقد و محضر',
    title: 'چادرهای سفید نباتی و دانتل فرانسوی',
    subtitle:
      'ترکیب لطافت ابریشمی و مرواریددوزی دست‌دوز؛ انتخاب اول عروس‌خانم‌های خوش‌سلیقه.',
    ctaText: 'دیدن کالکشن عقد',
    ctaHref: '/wedding',
    secondaryText: 'ترندهای عقد ۱۴۰۵',
    secondaryHref: '/mag/best-black-chador-fabric',
    image: '/images/mag/wedding-hijab-trends.jpg',
  },
];

export function EmblaHeroSlider() {
  const [slides, setSlides] = useState<HeroSlideItem[]>(DEFAULT_HERO_SLIDES);
  const { banners } = useSiteConfig();
  const [emblaRef, emblaApi] = useEmblaCarousel(
    { loop: true, direction: 'rtl' },
    [Fade(), Autoplay({ delay: 5500, stopOnInteraction: false, stopOnMouseEnter: true })],
  );
  const [selectedIndex, setSelectedIndex] = useState(0);

  useEffect(() => {
    const heroBanners = banners.filter((banner) => banner.placement === 'HERO_SLIDER' && banner.imageUrl);
    setSlides(
      heroBanners.length
        ? heroBanners.map((banner) => ({
            id: banner.id,
            badge: 'کالکشن ویژه چارقد',
            title: banner.title || 'حجاب‌سرای چارقد',
            subtitle: banner.subtitle || 'زیبایی و وقار با دوخت مزونی اختصاصی',
            ctaText: banner.ctaText || 'مشاهده کالکشن',
            ctaHref: banner.ctaUrl || '/shop',
            image: banner.imageUrl,
            mobileImage: banner.mobileImageUrl,
          }))
        : DEFAULT_HERO_SLIDES,
    );
  }, [banners]);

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
    <section className="store-container">
      <div className="relative overflow-hidden rounded-[2rem] border border-stone-200/80 shadow-xl">
        <div ref={emblaRef} className="overflow-hidden">
          <div className="flex">
            {slides.map((slide, idx) => (
              <div key={slide.id} className="relative min-w-0 flex-[0_0_100%]">
                <div className="relative h-[430px] w-full bg-stone-900 sm:h-[510px]">
                  <picture className="absolute inset-0">
                    {slide.mobileImage && <source media="(max-width: 640px)" srcSet={slide.mobileImage} />}
                    <img
                      src={slide.image}
                      alt={slide.title}
                      loading={idx === 0 ? 'eager' : 'lazy'}
                      fetchPriority={idx === 0 ? 'high' : 'auto'}
                      decoding={idx === 0 ? 'sync' : 'async'}
                      className={`h-full w-full object-cover transition-transform duration-[6000ms] ease-out ${
                        selectedIndex === idx ? 'scale-105' : 'scale-100'
                      }`}
                    />
                  </picture>
                  <div className="absolute inset-0 bg-gradient-to-l from-black/85 via-black/45 to-black/15" />

                  <div className="absolute inset-0 flex items-center p-7 pb-16 sm:p-14">
                    <div className="max-w-xl space-y-4 text-white">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--brand-primary)] px-3.5 py-1 text-xs font-bold shadow-md">
                        <Sparkles className="h-3.5 w-3.5" />
                        {slide.badge}
                      </span>
                      {idx === 0 ? (
                        <h1 className="text-2xl font-black leading-snug sm:text-4xl lg:text-[42px]">
                          {slide.title}
                        </h1>
                      ) : (
                        <h2 className="text-2xl font-black leading-snug sm:text-4xl lg:text-[42px]">
                          {slide.title}
                        </h2>
                      )}
                      <p className="text-xs leading-7 text-stone-200 sm:text-sm sm:leading-8">
                        {slide.subtitle}
                      </p>
                      <div className="flex flex-wrap items-center gap-3 pt-2">
                        <Link
                          href={slide.ctaHref}
                          className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-xs font-black text-[#1C1917] shadow-lg transition hover:bg-[var(--brand-primary)] hover:text-white"
                        >
                          {slide.ctaText}
                          <ArrowLeft className="h-4 w-4" />
                        </Link>
                        {slide.secondaryText && slide.secondaryHref && (
                          <Link
                            href={slide.secondaryHref}
                            className="inline-flex items-center gap-2 rounded-full border border-white/35 bg-white/10 px-5 py-3 text-xs font-bold text-white transition hover:bg-white/20"
                          >
                            {slide.secondaryText}
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom Controls & Animated Progress Pills */}
        <div className="absolute inset-x-6 bottom-5 z-10 flex items-center justify-between">
          <div className="flex items-center">
            {slides.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                onClick={() => emblaApi?.scrollTo(idx)}
                aria-label={`اسلاید ${idx + 1}`}
                className="group flex h-6 min-w-6 cursor-pointer items-center justify-center px-1"
              >
                <span
                  className={`block h-2 rounded-full transition-all duration-300 ${
                    selectedIndex === idx
                      ? 'w-10 bg-[var(--brand-primary)]'
                      : 'w-2.5 bg-white/50 group-hover:bg-white/80'
                  }`}
                />
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => emblaApi?.scrollPrev()}
              aria-label="اسلاید قبلی"
              className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-black/45 text-white transition hover:bg-[var(--brand-primary)]"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => emblaApi?.scrollNext()}
              aria-label="اسلاید بعدی"
              className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-black/45 text-white transition hover:bg-[var(--brand-primary)]"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

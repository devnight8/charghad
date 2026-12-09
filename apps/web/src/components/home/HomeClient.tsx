'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Layers,
  Play,
  ShoppingCart,
  Sparkles,
  Star,
  Truck,
  X,
} from 'lucide-react';
import {
  FALLBACK_CATEGORIES,
  FALLBACK_PRODUCTS,
  SITE_ASSETS,
  formatToman,
} from '@/lib/catalog';
import { ProductCard } from '@/components/shop/ProductCard';
import { SmartSizeFinder } from '@/components/v2/SmartSizeFinder';
import { VideoTestimonialsSection } from '@/components/shared/VideoTestimonialsSection';
import {
  LUXURY_EASE,
  Reveal,
  StaggerContainer,
  StaggerItem,
} from '@/components/motion/MotionPrimitives';

const VALUE_PROPS = [
  { title: 'کیفیت محصولات', subtitle: 'تضمین اصالت پارچه و دوخت', icon: Sparkles },
  { title: 'خرید آسان', subtitle: 'مشاوره و راهنمای سایز دقیق', icon: ShoppingCart },
  { title: 'تنوع محصولات حجاب', subtitle: 'بیش از ۱۰۰۰ مدل متنوع', icon: Layers },
  { title: 'ارسال سریع', subtitle: 'ارسال مطمئن به سراسر کشور', icon: Truck },
];

const V1_HERO_SLIDES = [
  {
    id: 1,
    badge: 'کالکشن پاییز و زمستان ۱۴۰۵',
    title: 'حجاب‌سرای چارقد',
    highlight: 'زیبایی و وقار در یک انتخاب خاص',
    subtitle: 'بیش از ۱۰۰۰ مدل چادر، عبا، شال و روسری با دوخت مزونی و تضمین اصالت پارچه.',
    ctaText: 'مشاهده کالکشن جدید',
    ctaHref: '/shop',
    secondaryText: 'کالکشن چادر',
    secondaryHref: '/chador',
    imageUrl: 'https://charghadhejab.com/wp-content/uploads/2026/11/03-4.webp',
    chipTitle: 'تضمین اصالت پارچه',
    chipSub: 'کرپ الیزه، کن‌کن ژاپنی و ابریشم',
  },
  {
    id: 2,
    badge: 'پرفروش‌ترین‌های چادر مشکی',
    title: 'چادرهای مجلسی و روزمره',
    highlight: 'مشکی پرکلاغی با ریزش بی‌نقص',
    subtitle: 'قدبندی دقیق از ۱۵۰ تا ۱۷۵ سانتی‌متر به همراه ضمانت ۷ روزه تعویض سایز.',
    ctaText: 'خرید چادر مشکی',
    ctaHref: '/chador',
    secondaryText: 'راهنمای قدبندی',
    secondaryHref: '/shop',
    imageUrl: 'https://charghadhejab.com/wp-content/uploads/2026/11/chador-1.webp',
    chipTitle: 'قدبندی دقیق ۱۵۰ تا ۱۷۵',
    chipSub: 'دوخت اختصاصی مزون چارقد',
  },
  {
    id: 3,
    badge: 'جدیدترین عباهای مزونی',
    title: 'مانتو و عباهای جده',
    highlight: 'طراحی آزاد، سبک و چهارفصل',
    subtitle: 'مدل‌های شیک و پرطرفدار لعیا، رز بارانی و احلام با خرجکار ظریف دست‌دوز.',
    ctaText: 'مشاهده عبا و مانتو',
    ctaHref: '/abaya-manto',
    secondaryText: 'عبا جده مدل لعیا',
    secondaryHref: '/product/laya-jeddah-abaya',
    imageUrl: 'https://charghadhejab.com/wp-content/uploads/2026/11/abaya-manteau-1.webp',
    chipTitle: 'ارسال سریع سراسری',
    chipSub: 'رایگان برای سفارش بالای ۲ میلیون',
  },
];

export function HomeClient() {
  const [heroIndex, setHeroIndex] = useState(0);
  const [newTab, setNewTab] = useState<'all' | 'chador' | 'manto' | 'scarf'>('all');
  const [secondsLeft, setSecondsLeft] = useState(6 * 3600 + 24 * 60 + 59);

  useEffect(() => {
    const countdown = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 6 * 3600));
    }, 1000);
    return () => clearInterval(countdown);
  }, []);

  const hours = String(Math.floor(secondsLeft / 3600)).padStart(2, '0');
  const minutes = String(Math.floor((secondsLeft % 3600) / 60)).padStart(2, '0');
  const seconds = String(secondsLeft % 60).padStart(2, '0');

  const slides = V1_HERO_SLIDES;
  const activeSlide = slides[heroIndex];

  useEffect(() => {
    const timer = setInterval(() => {
      setHeroIndex((prev) => (prev + 1) % slides.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [slides.length]);

  const newProducts = FALLBACK_PRODUCTS.filter((p) =>
    newTab === 'all' ? true : p.homeTab === newTab,
  ).slice(0, 4);

  const specialProducts = FALLBACK_PRODUCTS.filter((p) => p.isSpecialOffer).slice(0, 4);

  return (
    <div className="space-y-14 py-6">
      {/* 1. Enhanced Interactive Hero Slider (3 curated slides + Ken Burns + Progress Bar) */}
      <section className="store-container">
        <div className="relative overflow-hidden rounded-[2rem] border border-pink-100 bg-gradient-to-l from-[#fff5fa] via-white to-[#fdf2f8] shadow-[0_24px_60px_-24px_rgba(228,9,127,0.18)]">
          {/* Decorative Soft Glow */}
          <div className="pointer-events-none absolute -top-24 -left-24 h-72 w-72 rounded-full bg-brand/10 blur-3xl" />
          <div className="pointer-events-none absolute -right-20 -bottom-24 h-64 w-64 rounded-full bg-pink-300/15 blur-3xl" />

          <AnimatePresence mode="wait">
            <motion.div
              key={activeSlide.id}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.4, ease: LUXURY_EASE }}
              className="relative grid min-h-[450px] items-center gap-6 md:grid-cols-12 md:min-h-[490px]"
            >
              {/* Copy Side */}
              <div className="order-2 space-y-5 p-6 pb-16 md:order-1 md:col-span-6 md:p-12 md:pb-14">
                <motion.span
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: 0.05, ease: LUXURY_EASE }}
                  className="inline-flex items-center gap-1.5 rounded-pill border border-brand/20 bg-white/90 px-4 py-1.5 text-xs font-bold text-brand shadow-sm"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>{activeSlide.badge}</span>
                </motion.span>

                <motion.div
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, delay: 0.1, ease: LUXURY_EASE }}
                  className="space-y-1.5"
                >
                  <h1 className="text-3xl font-black leading-tight text-ink-heading md:text-4xl">
                    {activeSlide.title}
                  </h1>
                  <p className="text-lg font-extrabold text-brand md:text-xl">
                    {activeSlide.highlight}
                  </p>
                </motion.div>

                <motion.p
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, delay: 0.16, ease: LUXURY_EASE }}
                  className="max-w-lg text-sm leading-8 text-ink-body"
                >
                  {activeSlide.subtitle}
                </motion.p>

                <motion.div
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, delay: 0.22, ease: LUXURY_EASE }}
                  className="flex flex-wrap items-center gap-3 pt-2"
                >
                  <Link
                    href={activeSlide.ctaHref}
                    className="group inline-flex items-center gap-2 rounded-full bg-brand px-7 py-3.5 text-xs font-bold text-white shadow-md shadow-brand/25 transition hover:bg-brand-hover"
                  >
                    <span>{activeSlide.ctaText}</span>
                    <ChevronLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
                  </Link>
                  <Link
                    href={activeSlide.secondaryHref}
                    className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-5 py-3.5 text-xs font-bold text-ink-heading transition hover:border-brand hover:text-brand"
                  >
                    <span>{activeSlide.secondaryText}</span>
                  </Link>
                </motion.div>
              </div>

              {/* Image Side with Ken Burns Zoom + Floating Frosted Chip */}
              <div className="order-1 p-4 pb-0 md:order-2 md:col-span-6 md:p-5">
                <div className="relative h-72 w-full overflow-hidden rounded-3xl bg-surface shadow-xl md:h-[440px]">
                  <motion.img
                    src={activeSlide.imageUrl}
                    alt={activeSlide.title}
                    initial={{ scale: 1.08 }}
                    animate={{ scale: 1 }}
                    transition={{ duration: 5.5, ease: 'easeOut' }}
                    className="h-full w-full object-cover object-top"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />

                  <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.25, ease: LUXURY_EASE }}
                    className="absolute right-4 bottom-4 rounded-2xl border border-white/40 bg-white/85 px-4 py-2.5 shadow-lg backdrop-blur-md"
                  >
                    <p className="text-xs font-black text-ink-heading">{activeSlide.chipTitle}</p>
                    <p className="text-[11px] font-medium text-brand">{activeSlide.chipSub}</p>
                  </motion.div>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>

          {/* Prev / Next Glass Controls */}
          <button
            type="button"
            aria-label="اسلاید قبلی"
            onClick={() => setHeroIndex((prev) => (prev - 1 + slides.length) % slides.length)}
            className="absolute top-1/2 right-3 z-10 hidden -translate-y-1/2 cursor-pointer rounded-full border border-white/60 bg-white/85 p-2.5 text-ink-heading shadow-md backdrop-blur transition hover:bg-brand hover:text-white md:flex"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label="اسلاید بعدی"
            onClick={() => setHeroIndex((prev) => (prev + 1) % slides.length)}
            className="absolute top-1/2 left-3 z-10 hidden -translate-y-1/2 cursor-pointer rounded-full border border-white/60 bg-white/85 p-2.5 text-ink-heading shadow-md backdrop-blur transition hover:bg-brand hover:text-white md:flex"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          {/* Animated Progress Indicators */}
          <div className="absolute right-6 bottom-5 z-10 flex items-center gap-3 md:right-12">
            {slides.map((s, idx) => {
              const active = heroIndex === idx;
              return (
                <button
                  key={s.id}
                  type="button"
                  aria-label={`اسلاید ${idx + 1}`}
                  onClick={() => setHeroIndex(idx)}
                  className="flex cursor-pointer items-center gap-1.5"
                >
                  <span
                    className={`text-[11px] font-bold ${
                      active ? 'text-brand' : 'text-ink-muted'
                    }`}
                  >
                    ۰{(idx + 1).toLocaleString('fa-IR')}
                  </span>
                  <span className="relative h-1.5 w-10 overflow-hidden rounded-full bg-pink-200/80">
                    {active && (
                      <motion.span
                        key={activeSlide.id}
                        initial={{ width: '0%' }}
                        animate={{ width: '100%' }}
                        transition={{ duration: 6, ease: 'linear' }}
                        className="absolute inset-y-0 right-0 rounded-full bg-brand"
                      />
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 2. Value Proposition Strip (4 cards) */}
      <section className="store-container">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {VALUE_PROPS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="flex items-center gap-3.5 rounded-xl bg-surface p-4 transition hover:bg-surface-hover"
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-brand shadow-sm">
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-ink-heading">{item.title}</h2>
                  <p className="text-xs font-medium text-brand">{item.subtitle}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. 12-Category Grid (Luxury Square Style with All 12 Categories) */}
      <section className="store-container space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-xs font-bold text-[#A16207]">دسته‌بندی‌های منتخب</span>
            <h2 className="mt-1 text-2xl font-black text-ink-heading">
              استایل حجاب خود را انتخاب کنید
            </h2>
          </div>
          <Link
            href="/shop"
            className="flex items-center gap-1 text-xs font-bold text-ink-heading transition hover:text-brand"
          >
            <span>مشاهده همه ۱۲ دسته‌بندی</span>
            <ChevronLeft className="h-4 w-4" />
          </Link>
        </div>

        <StaggerContainer className="grid grid-cols-2 gap-4 lg:grid-cols-4" staggerDelay={0.04}>
          {FALLBACK_CATEGORIES.map((cat) => (
            <StaggerItem key={cat.slug}>
              <Link
                href={`/${cat.slug}`}
                className="group relative block aspect-square overflow-hidden rounded-3xl bg-stone-200 shadow-sm"
              >
                <img
                  src={cat.imageUrl}
                  alt={cat.name}
                  className="h-full w-full object-cover object-center transition duration-700 group-hover:scale-105"
                  loading="lazy"
                />
                <div className="absolute inset-x-2.5 bottom-2.5 flex items-center justify-between rounded-2xl bg-black/55 px-3.5 py-2.5 text-white backdrop-blur-md transition group-hover:bg-[#1C1917]/90">
                  <div>
                    <h3 className="text-sm font-black">{cat.name}</h3>
                    {cat.badgeText && (
                      <p className="mt-0.5 text-[10px] text-stone-200">{cat.badgeText}</p>
                    )}
                  </div>
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/20 backdrop-blur-md transition group-hover:bg-brand">
                    <ChevronLeft className="h-4 w-4" />
                  </span>
                </div>
              </Link>
            </StaggerItem>
          ))}
        </StaggerContainer>
      </section>

      {/* 4. New Products Section with Tabs (چادر / مانتو / روسری) */}
      <section className="store-container">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-xl font-extrabold text-ink-heading">محصولات جدید فروشگاه</h2>

          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'all', label: 'همه جدیدها' },
              { id: 'chador', label: 'چادر' },
              { id: 'manto', label: 'مانتو و عبا' },
              { id: 'scarf', label: 'روسری و شال' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setNewTab(tab.id as typeof newTab)}
                className={`rounded-pill px-4 py-1.5 text-xs font-bold transition ${
                  newTab === tab.id
                    ? 'bg-brand text-white shadow-sm'
                    : 'bg-surface text-ink-title hover:bg-surface-hover'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <motion.div
          key={newTab}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: LUXURY_EASE }}
          className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4"
        >
          {newProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </motion.div>
      </section>

      {/* 4.5 Smart Size Finder (Classic Charghad Theme) */}
      <div id="smart-size-finder">
        <SmartSizeFinder variant="classic" />
      </div>

      {/* 5. Promo Banner Row 1 (2 Columns) */}
      <section className="store-container">
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {SITE_ASSETS.promoRow1.map((banner) => (
            <Link
              key={banner.title}
              href={banner.href}
              className="group relative h-64 overflow-hidden rounded-2xl bg-surface shadow-sm md:h-72"
            >
              <img
                src={banner.imageUrl}
                alt={banner.title}
                className="h-full w-full object-cover object-top transition duration-700 group-hover:scale-105"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
              <div className="absolute right-6 bottom-6 left-6 text-white">
                <h3 className="text-lg font-extrabold">{banner.title}</h3>
                <p className="mt-1 text-xs text-white/85">{banner.subtitle}</p>
                <span className="mt-3 inline-flex items-center gap-1 rounded-pill bg-brand px-4 py-1.5 text-xs font-bold text-white">
                  مشاهده کالکشن
                  <ChevronLeft className="h-3.5 w-3.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 6. Video Testimonials (Shoppable Reels) */}
      <VideoTestimonialsSection variant="classic" />

      {/* 7. Promo Banner Row 2 (3 Columns) */}
      <section className="store-container">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {SITE_ASSETS.promoRow2.map((banner) => (
            <Link
              key={banner.title}
              href={banner.href}
              className="group relative aspect-square overflow-hidden rounded-2xl bg-surface shadow-sm sm:aspect-[4/3]"
            >
              <img
                src={banner.imageUrl}
                alt={banner.title}
                className="h-full w-full object-cover object-center transition duration-500 group-hover:scale-105"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />
              <div className="absolute right-4 bottom-4 left-4 flex items-center justify-between text-white">
                <h3 className="text-sm font-extrabold">{banner.title}</h3>
                <span className="rounded-full bg-brand p-1.5">
                  <ChevronLeft className="h-4 w-4" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 8. Upgraded Flash-Deal Special Products Strip */}
      <section className="store-container">
        <Reveal>
          <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#e4097f] via-[#c5076e] to-[#7a0645] p-6 shadow-[0_28px_65px_-20px_rgba(228,9,127,0.45)] md:p-10">
            {/* Ambient Glow Orbs */}
            <div className="pointer-events-none absolute -top-24 -left-24 h-72 w-72 rounded-full bg-white/15 blur-3xl" />
            <div className="pointer-events-none absolute -right-20 -bottom-24 h-72 w-72 rounded-full bg-pink-300/20 blur-3xl" />

            <div className="relative mb-8 flex flex-wrap items-center justify-between gap-4 text-white">
              <div className="space-y-1.5">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-1 text-[11px] font-bold backdrop-blur-md">
                  <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                  <span>فروش ویژه با موجودی محدود</span>
                </span>
                <h2 className="text-2xl font-black md:text-3xl">
                  پیشنهادهای شگفت‌انگیز چارقد
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {/* Live Countdown Timer */}
                <div className="flex items-center gap-2 rounded-2xl border border-white/20 bg-black/25 px-4 py-2 backdrop-blur-md">
                  <span className="text-[11px] font-medium text-white/85">زمان باقی‌مانده:</span>
                  <div dir="ltr" className="flex items-center gap-1 text-sm font-black tracking-wider text-white">
                    <span className="rounded-lg bg-white/20 px-2 py-0.5">{hours}</span>
                    <span>:</span>
                    <span className="rounded-lg bg-white/20 px-2 py-0.5">{minutes}</span>
                    <span>:</span>
                    <span className="rounded-lg bg-white px-2 py-0.5 text-brand">{seconds}</span>
                  </div>
                </div>

                <Link
                  href="/shop?specialOffer=true"
                  className="inline-flex items-center gap-1.5 rounded-full bg-white px-5 py-2.5 text-xs font-extrabold text-brand shadow-md transition hover:bg-pink-50"
                >
                  <span>مشاهده همه</span>
                  <ChevronLeft className="h-4 w-4" />
                </Link>
              </div>
            </div>

            <div className="relative grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {specialProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </div>
        </Reveal>
      </section>

      {/* 9. Blog / Magazine Carousel (مجله چارقد) */}
      <section className="store-container">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-extrabold text-ink-heading">مجله چارقد</h2>
            <p className="mt-1 text-xs text-ink-muted">راهنمای نگهداری، شناخت پارچه و استایل حجاب</p>
          </div>
          <Link href="/mag" className="flex items-center gap-1 text-sm font-semibold text-brand hover:underline">
            <span>مشاهده همه</span>
            <ChevronLeft className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {SITE_ASSETS.blogPosts.map((post) => (
            <article
              key={post.slug}
              className="group flex flex-col overflow-hidden rounded-xl border border-line-light bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="relative h-44 overflow-hidden bg-surface">
                <img
                  src={post.imageUrl}
                  alt={post.title}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  loading="lazy"
                />
                <span className="absolute top-3 right-3 rounded-pill bg-brand px-3 py-1 text-[10px] font-bold text-white">
                  {post.category}
                </span>
              </div>

              <div className="flex flex-1 flex-col p-4">
                <span className="text-[11px] text-ink-muted">{post.date}</span>
                <h3 className="mt-1.5 line-clamp-2 text-sm font-bold leading-6 text-ink-heading group-hover:text-brand">
                  {post.title}
                </h3>
                <p className="mt-2 line-clamp-2 text-xs leading-6 text-ink-body">{post.excerpt}</p>
                <div className="mt-auto pt-4">
                  <Link
                    href="/mag"
                    className="inline-flex items-center gap-1 text-xs font-bold text-brand hover:underline"
                  >
                    <span>مطالعه مقاله</span>
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}

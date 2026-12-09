'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ChevronLeft,
  Play,
  Sparkles,
  X,
} from 'lucide-react';
import {
  FALLBACK_CATEGORIES,
  FALLBACK_PRODUCTS,
  SITE_ASSETS,
  formatToman,
} from '@/lib/catalog';
import { V2Header } from './V2Header';
import { V2Footer } from './V2Footer';
import { QuickAddProductCard } from './QuickAddProductCard';
import { SmartSizeFinder } from './SmartSizeFinder';
import { VideoTestimonialsSection } from '@/components/shared/VideoTestimonialsSection';
import {
  LUXURY_EASE,
  Reveal,
  StaggerContainer,
  StaggerItem,
} from '@/components/motion/MotionPrimitives';

const BENTO_MAIN = [
  {
    name: 'چادر مشکی و مجلسی',
    subtitle: 'کرپ مات کره‌ای و کن‌کن ژاپنی',
    slug: 'chador',
    imageUrl: 'https://charghadhejab.com/wp-content/uploads/2026/11/chador-1.webp',
  },
  {
    name: 'مانتو عبایی مزونی',
    subtitle: 'دوخت اختصاصی و ریزش عالی',
    slug: 'abaya-manto',
    imageUrl: 'https://charghadhejab.com/wp-content/uploads/2026/11/abaya-manteau-1.webp',
  },
  {
    name: 'شال و روسری ابریشم',
    subtitle: 'قواره‌های ۷۵ تا ۱۴۰',
    slug: 'scarves-and-shawls',
    imageUrl: 'https://charghadhejab.com/wp-content/uploads/2026/11/scarves-and-shawls.webp',
  },
  {
    name: 'کالکشن عقد و عروسی',
    subtitle: 'حریر مرواریددوزی و نگین‌دار',
    slug: 'wedding-chador',
    imageUrl: 'https://charghadhejab.com/wp-content/uploads/2026/11/wedding.webp',
  },
];

export function V2HomeClient() {
  const [heroIdx, setHeroIdx] = useState(0);
  const [activeTab, setActiveTab] = useState<'all' | 'chador' | 'manto' | 'scarf'>('all');
  const [activeVideo, setActiveVideo] = useState<string | null>(null);

  const heroSlides = [
    {
      kicker: 'کالکشن پاییز و زمستان ۱۴۰۵',
      titleLine1: 'وقارِ مینیمال،',
      titleLine2: 'زیباییِ ماندگار.',
      subtitle: 'چادر، عبا و روسری‌های دوخت مزونی چارقد با تضمین اصالت پارچه.',
      imageUrl: SITE_ASSETS.heroSlides[0].imageUrl,
      tagTitle: 'عبا جده مدل لعیا',
      tagHref: '/product/laya-jeddah-abaya',
    },
    {
      kicker: 'کالکشن چادرهای مجلسی',
      titleLine1: 'اصالتِ مشکی،',
      titleLine2: 'ریزشِ بی‌نقص.',
      subtitle: 'پارچه‌های کرپ مات کره‌ای و کن‌کن ژاپنی با قدبندی دقیق ۱۵۰ تا ۱۷۵.',
      imageUrl: SITE_ASSETS.heroSlides[1].imageUrl,
      tagTitle: 'چادر بحرینی کرپ مات',
      tagHref: '/product/bahraini-matte-crepe-chador',
    },
    {
      kicker: 'استایل روزمره و خاص',
      titleLine1: 'سادگیِ اصیل،',
      titleLine2: 'انتخابِ بانوی خاص.',
      subtitle: 'ترکیب ظرافت دوخت ایرانی با طراحی مدرن و راحت برای هر روز.',
      imageUrl: SITE_ASSETS.heroSlides[2].imageUrl,
      tagTitle: 'مشاهده همه مدل‌ها',
      tagHref: '/shop',
    },
  ];

  useEffect(() => {
    const timer = setInterval(() => {
      setHeroIdx((prev) => (prev + 1) % heroSlides.length);
    }, 6500);
    return () => clearInterval(timer);
  }, [heroSlides.length]);

  const currentHero = heroSlides[heroIdx];

  const filteredProducts = FALLBACK_PRODUCTS.filter((p) =>
    activeTab === 'all' ? true : p.homeTab === activeTab,
  ).slice(0, 4);

  const specialProducts = FALLBACK_PRODUCTS.filter((p) => p.isSpecialOffer).slice(0, 4);
  const featuredPost = SITE_ASSETS.blogPosts[0];
  const sidePosts = SITE_ASSETS.blogPosts.slice(1, 4);

  return (
    <div className="min-h-screen bg-[#FAFAF9]">
      <V2Header />

      <div className="space-y-20 pb-8">
        {/* 1. Ultra-Minimal Editorial Luxury Hero */}
        <section className="relative overflow-hidden bg-[#FAFAF9]">
          <div className="store-container grid min-h-[580px] grid-cols-1 items-center gap-12 py-10 lg:grid-cols-12 lg:py-16">
            {/* Minimalist Editorial Typography */}
            <div className="flex flex-col justify-between space-y-10 lg:col-span-5">
              <AnimatePresence mode="wait">
                <motion.div
                  key={heroIdx}
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.5, ease: LUXURY_EASE }}
                  className="space-y-6"
                >
                  <div className="flex items-center gap-3 text-xs font-semibold tracking-wide text-[#A16207]">
                    <span className="h-px w-8 bg-[#A16207]/60" />
                    <span>{currentHero.kicker}</span>
                  </div>

                  <h1 className="text-4xl font-black leading-[1.3] tracking-tight text-[#1C1917] sm:text-5xl xl:text-[54px]">
                    {currentHero.titleLine1}
                    <br />
                    <span className="font-light text-stone-500">{currentHero.titleLine2}</span>
                  </h1>

                  <p className="max-w-md text-sm leading-8 text-stone-500 sm:text-[15px]">
                    {currentHero.subtitle}
                  </p>

                  <div className="flex flex-wrap items-center gap-6 pt-3">
                    <Link
                      href="/shop"
                      className="group inline-flex items-center gap-2.5 rounded-full bg-[#1C1917] px-7 py-3.5 text-xs font-bold text-white transition duration-300 hover:bg-brand"
                    >
                      <span>مشاهده کالکشن</span>
                      <ArrowLeft className="h-4 w-4 transition-transform duration-300 group-hover:-translate-x-1" />
                    </Link>

                    <a
                      href="#smart-size-finder"
                      className="text-xs font-bold text-stone-700 underline decoration-stone-300 underline-offset-8 transition hover:text-brand hover:decoration-brand"
                    >
                      یافتن قد مناسب من
                    </a>
                  </div>
                </motion.div>
              </AnimatePresence>

              {/* Minimal Editorial Slide Index (۰۱ / ۰۲ / ۰۳) */}
              <div className="flex items-center gap-4 pt-4">
                {heroSlides.map((slide, idx) => {
                  const active = idx === heroIdx;
                  return (
                    <button
                      key={slide.kicker}
                      type="button"
                      onClick={() => setHeroIdx(idx)}
                      className="group flex cursor-pointer items-center gap-2 text-xs font-bold"
                    >
                      <span
                        className={`transition-colors ${
                          active ? 'text-[#1C1917]' : 'text-stone-400 group-hover:text-stone-600'
                        }`}
                      >
                        ۰{(idx + 1).toLocaleString('fa-IR')}
                      </span>
                      <span
                        className={`h-[2px] rounded-full transition-all duration-500 ${
                          active ? 'w-10 bg-brand' : 'w-4 bg-stone-300 group-hover:bg-stone-400'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Clean Full-Height Framed Lookbook Visual */}
            <div className="relative lg:col-span-7">
              <div className="relative h-[440px] w-full overflow-hidden rounded-[2rem] bg-stone-200/70 shadow-[0_30px_70px_-25px_rgba(28,25,23,0.22)] sm:h-[560px]">
                <AnimatePresence mode="wait">
                  <motion.img
                    key={currentHero.imageUrl}
                    src={currentHero.imageUrl}
                    alt={currentHero.titleLine1}
                    initial={{ opacity: 0, scale: 1.04 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.7, ease: LUXURY_EASE }}
                    className="h-full w-full object-cover object-top"
                  />
                </AnimatePresence>

                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent" />

                {/* Whisper-Quiet Frosted Pill Caption */}
                <Link
                  href={currentHero.tagHref}
                  className="group absolute right-5 bottom-5 inline-flex items-center gap-3 rounded-full border border-white/40 bg-white/80 py-2 pr-4 pl-2.5 text-xs font-bold text-[#1C1917] shadow-lg backdrop-blur-md transition hover:bg-white"
                >
                  <span>{currentHero.tagTitle}</span>
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#1C1917] text-white transition group-hover:bg-brand">
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </span>
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* 2. Luxury Bento Category Showcase + All 12 Category Pills */}
        <section className="store-container space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="text-xs font-bold text-[#A16207]">دسته‌بندی‌های منتخب</span>
              <h2 className="mt-1 text-2xl font-black text-[#1C1917]">
                استایل حجاب خود را انتخاب کنید
              </h2>
            </div>
            <Link
              href="/shop"
              className="flex items-center gap-1 text-xs font-bold text-[#1C1917] hover:text-brand"
            >
              <span>مشاهده همه ۱۲ دسته‌بندی</span>
              <ChevronLeft className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {BENTO_MAIN.map((item) => (
              <Link
                key={item.slug}
                href={`/${item.slug}`}
                className="group flex flex-col overflow-hidden rounded-3xl border border-stone-200/90 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl"
              >
                <div className="aspect-square w-full overflow-hidden bg-[#FAF8F6]">
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    loading="lazy"
                    className="h-full w-full object-cover object-center transition duration-700 group-hover:scale-105"
                  />
                </div>
                <div className="flex items-center justify-between gap-2 px-4 py-4">
                  <div>
                    <h3 className="text-sm font-black text-[#1C1917] transition group-hover:text-brand">
                      {item.name}
                    </h3>
                    <p className="mt-0.5 text-[11px] text-stone-500">{item.subtitle}</p>
                  </div>
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-stone-100 text-[#1C1917] transition group-hover:bg-brand group-hover:text-white">
                    <ChevronLeft className="h-4 w-4" />
                  </span>
                </div>
              </Link>
            ))}
          </div>

          {/* Sleek Pill Rail for Remaining Categories */}
          <div className="flex flex-wrap items-center gap-2 pt-2">
            {FALLBACK_CATEGORIES.map((cat) => (
              <Link
                key={cat.slug}
                href={`/${cat.slug}`}
                className="flex items-center gap-2 rounded-full border border-stone-200 bg-white px-4 py-2 text-xs font-bold text-stone-700 transition hover:border-[#1C1917] hover:bg-[#1C1917] hover:text-white"
              >
                <img
                  src={cat.imageUrl}
                  alt={cat.name}
                  className="h-5 w-5 rounded-full object-cover"
                />
                <span>{cat.name}</span>
              </Link>
            ))}
          </div>
        </section>

        {/* 3. Quick-Add Curated Collection */}
        <section className="store-container space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="text-xs font-bold text-brand">خرید سریع بدون نیاز به خروج از صفحه</span>
              <h2 className="mt-1 text-2xl font-black text-[#1C1917]">جدیدترین‌های چارقد</h2>
            </div>

            <div className="flex flex-wrap gap-2">
              {[
                { id: 'all', label: 'همه مدل‌ها' },
                { id: 'chador', label: 'چادر' },
                { id: 'manto', label: 'عبا و مانتو' },
                { id: 'scarf', label: 'شال و روسری' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id as typeof activeTab)}
                  className={`cursor-pointer rounded-full px-4 py-2 text-xs font-bold transition ${
                    activeTab === tab.id
                      ? 'bg-[#1C1917] text-white'
                      : 'border border-stone-200 bg-white text-stone-700 hover:border-stone-400'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: LUXURY_EASE }}
            className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4"
          >
            {filteredProducts.map((product) => (
              <QuickAddProductCard key={product.id} product={product} />
            ))}
          </motion.div>
        </section>

        {/* 4. Interactive Smart Size Finder */}
        <div id="smart-size-finder">
          <SmartSizeFinder />
        </div>

        {/* 5. Obsidian Luxury Special Offers Campaign */}
        <section className="bg-[#1C1917] py-16 text-white">
          <div className="store-container space-y-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-brand/20 px-3 py-1 text-xs font-bold text-pink-300">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>پیشنهادهای محدود فصل</span>
                </span>
                <h2 className="mt-2 text-2xl font-black text-white">
                  پرتخفیف‌های ویژه چارقد
                </h2>
              </div>
              <Link
                href="/shop?specialOffer=true"
                className="rounded-full border border-stone-700 px-5 py-2.5 text-xs font-bold text-stone-200 transition hover:border-brand hover:bg-brand hover:text-white"
              >
                مشاهده همه تخفیف‌ها
              </Link>
            </div>

            <StaggerContainer className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {specialProducts.map((product) => (
                <StaggerItem key={product.id}>
                  <Link
                    href={`/product/${product.slug}`}
                    className="group flex h-full flex-col overflow-hidden rounded-2xl border border-stone-800 bg-stone-900/70 p-3 transition hover:border-brand/60"
                  >
                    <div className="relative aspect-[3/4] overflow-hidden rounded-xl bg-stone-800">
                      <img
                        src={product.imageUrl}
                        alt={product.title}
                        loading="lazy"
                        className="h-full w-full object-cover object-center transition duration-700 group-hover:scale-105"
                      />
                      <span className="absolute top-3 right-3 rounded-full bg-brand px-2.5 py-1 text-[10px] font-bold text-white">
                        تخفیف ویژه
                      </span>
                    </div>

                    <div className="mt-3 flex flex-1 flex-col px-1">
                      <h3 className="line-clamp-1 text-sm font-bold text-white group-hover:text-pink-300">
                        {product.title}
                      </h3>
                      <div className="mt-2 flex items-baseline justify-between">
                        {product.compareAtPrice ? (
                          <span className="text-xs text-stone-500 line-through">
                            {formatToman(product.compareAtPrice)}
                          </span>
                        ) : (
                          <span />
                        )}
                        <span className="text-sm font-black text-amber-400">
                          {formatToman(product.basePrice)}{' '}
                          <span className="text-[10px] font-normal text-stone-400">تومان</span>
                        </span>
                      </div>
                    </div>
                  </Link>
                </StaggerItem>
              ))}
            </StaggerContainer>
          </div>
        </section>

        {/* 6. Shoppable Reels Video Testimonials */}
        <VideoTestimonialsSection variant="luxury" />

        {/* 7. Editorial Magazine Layout (Featured + Side List) */}
        <section className="store-container space-y-6">
          <div className="flex items-end justify-between">
            <div>
              <span className="text-xs font-bold text-[#A16207]">خواندنی‌های استایل و نگهداری</span>
              <h2 className="mt-1 text-2xl font-black text-[#1C1917]">مجله چارقد</h2>
            </div>
            <Link href="/mag" className="flex items-center gap-1 text-xs font-bold text-[#1C1917] hover:text-brand">
              <span>همه مقالات</span>
              <ChevronLeft className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Featured Large Article */}
            <article className="group overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-sm lg:col-span-6">
              <div className="relative h-64 overflow-hidden bg-stone-100">
                <img
                  src={featuredPost.imageUrl}
                  alt={featuredPost.title}
                  loading="lazy"
                  className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                />
                <span className="absolute top-4 right-4 rounded-full bg-[#1C1917] px-3 py-1 text-[10px] font-bold text-white">
                  {featuredPost.category}
                </span>
              </div>
              <div className="p-6">
                <span className="text-[11px] text-stone-400">{featuredPost.date}</span>
                <h3 className="mt-2 text-lg font-black leading-8 text-[#1C1917] group-hover:text-brand">
                  {featuredPost.title}
                </h3>
                <p className="mt-2 text-xs leading-7 text-stone-600">{featuredPost.excerpt}</p>
              </div>
            </article>

            {/* 3 Compact Editorial Articles */}
            <div className="flex flex-col justify-between gap-4 lg:col-span-6">
              {sidePosts.map((post) => (
                <article
                  key={post.slug}
                  className="group flex items-center gap-4 overflow-hidden rounded-2xl border border-stone-200 bg-white p-3 shadow-sm transition hover:border-stone-300"
                >
                  <img
                    src={post.imageUrl}
                    alt={post.title}
                    loading="lazy"
                    className="h-24 w-28 shrink-0 rounded-xl object-cover transition duration-500 group-hover:scale-105"
                  />
                  <div className="flex-1">
                    <div className="flex items-center gap-2 text-[10px] font-bold text-[#A16207]">
                      <span>{post.category}</span>
                      <span className="text-stone-300">•</span>
                      <span className="text-stone-400">{post.date}</span>
                    </div>
                    <h3 className="mt-1 line-clamp-2 text-sm font-bold leading-6 text-[#1C1917] group-hover:text-brand">
                      {post.title}
                    </h3>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      </div>

      <V2Footer />

      {/* Video Modal */}
      <AnimatePresence>
        {activeVideo && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
            onClick={() => setActiveVideo(null)}
          >
            <button
              type="button"
              aria-label="بستن ویدیو"
              onClick={() => setActiveVideo(null)}
              className="absolute top-5 left-5 cursor-pointer rounded-full bg-white/15 p-2 text-white hover:bg-brand"
            >
              <X className="h-6 w-6" />
            </button>
            <motion.video
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              src={activeVideo}
              controls
              autoPlay
              className="max-h-[85vh] max-w-[90vw] rounded-2xl shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

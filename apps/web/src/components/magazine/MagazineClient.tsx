'use client';

import React, { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  Clock,
  Eye,
  Flame,
  Hash,
  Search,
  ShoppingBag,
  Sparkles,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { MAGAZINE_CATEGORIES, type MagazineArticle } from '@/data/magazine';
import { FALLBACK_PRODUCTS, formatToman, type StoreProduct } from '@/lib/catalog';
import { LUXURY_EASE } from '@/components/motion/MotionPrimitives';
import { clientApiUrl as API_BASE } from '@/lib/client-api-url';

function normalizePersian(input: string): string {
  return input
    .toLowerCase()
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/\u200c/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function formatRankFa(num: number): string {
  const padded = String(num).padStart(2, '0');
  return padded.replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);
}

export function MagazineClient({
  articles,
  featuredProducts,
}: {
  articles: MagazineArticle[];
  featuredProducts?: StoreProduct[];
}) {
  const [selectedCategory, setSelectedCategory] = useState<string>('همه مقالات');
  const [searchQuery, setSearchQuery] = useState('');
  const [email, setEmail] = useState('');
  const [subscribing, setSubscribing] = useState(false);
  const feedRef = useRef<HTMLDivElement>(null);

  const sidebarProducts =
    featuredProducts && featuredProducts.length > 0
      ? featuredProducts.slice(0, 3)
      : FALLBACK_PRODUCTS.slice(0, 3);

  const heroMain = articles[0];
  const heroSide = articles.slice(1, 3);
  const trendingArticles = articles.slice(0, 4);
  const categories = [...new Set([...MAGAZINE_CATEGORIES, ...articles.map((article) => article.category)])];

  const filteredArticles = useMemo(() => {
    const q = normalizePersian(searchQuery);
    return articles.filter((article) => {
      const matchCat =
        selectedCategory === 'همه مقالات' || article.category === selectedCategory;
      const matchQuery =
        !q ||
        normalizePersian(article.title).includes(q) ||
        normalizePersian(article.excerpt).includes(q) ||
        article.tags.some((t) => normalizePersian(t).includes(q));
      return matchCat && matchQuery;
    });
  }, [articles, selectedCategory, searchQuery]);

  const popularTags = Array.from(
    new Set(articles.flatMap((a) => a.tags)),
  ).slice(0, 10);

  const handleNewsletter = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      toast.error('لطفاً یک ایمیل معتبر وارد کنید.');
      return;
    }
    if (subscribing) return;
    setSubscribing(true);
    try {
      const res = await fetch(`${API_BASE}/newsletter/subscribe`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ email: cleanEmail, source: 'mag' }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.message || 'ثبت ایمیل در خبرنامه انجام نشد.');
      }
      if (data.alreadySubscribed) {
        toast.info(data.message || 'این ایمیل قبلاً در خبرنامه چارقد ثبت شده است.');
      } else {
        toast.success(data.message || 'عضویت شما در خبرنامه استایل و حجاب چارقد ثبت شد.');
      }
      setEmail('');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'ارتباط با سرور برای ثبت ایمیل برقرار نشد.');
    } finally {
      setSubscribing(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F9F8F6] pb-24 lg:pb-12">
      {/* 1. Iranian Magazine Top Strip (Banimode / Digikala Mag style) */}
      <section className="border-b border-stone-200/80 bg-white">
        <div className="store-container py-4 sm:py-6">
          <div className="flex flex-col justify-between gap-3 sm:gap-4 md:flex-row md:items-center">
            <div>
              <div className="flex items-center gap-2">
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--brand-primary)] text-white shadow-sm">
                  <BookOpen className="h-4 w-4" />
                </span>
                <h1 className="text-lg font-black text-[#1C1917] sm:text-2xl">مجله مد و حجاب چارقد</h1>
              </div>
              <p className="mt-1 text-[11px] leading-5 text-stone-500 sm:text-xs">
                راهنمای تخصصی انتخاب قد چادر، شناخت پارچه، استایل عبا و ترندهای حجاب ایران
              </p>
            </div>

            <div className="relative w-full md:w-80">
              <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="جستجو در مقالات مجله..."
                className="w-full rounded-2xl border border-stone-200 bg-stone-50 py-2.5 pr-10 pl-9 text-xs font-medium text-stone-900 outline-none transition focus:border-[var(--brand-primary)] focus:bg-white focus:ring-4 focus:ring-pink-500/10"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="پاک کردن جستجو"
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 cursor-pointer rounded-full p-1 text-stone-400 transition hover:bg-stone-200/70 hover:text-stone-700"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Category Tabs Bar */}
          <div className="mt-4 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] sm:mt-5 [&::-webkit-scrollbar]:hidden">
            {categories.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`shrink-0 cursor-pointer rounded-xl px-4 py-2 text-xs font-bold transition-all ${
                    active
                      ? 'bg-[#1C1917] text-white shadow-sm'
                      : 'bg-stone-100/80 text-stone-600 hover:bg-pink-50 hover:text-[var(--brand-primary)]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <div className="store-container mt-5 space-y-6 sm:mt-8 sm:space-y-10">
        {/* 2. Iranian Bento Mosaic Hero Grid (Only on All + empty search) */}
        {heroMain && selectedCategory === 'همه مقالات' && !searchQuery.trim() && (
          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: LUXURY_EASE }}
            className="grid grid-cols-1 gap-3 sm:gap-4 lg:grid-cols-12"
          >
            {/* Large Primary Hero Feature (7 cols) */}
            <Link
              href={`/mag/${heroMain.slug}`}
              className="group relative flex min-h-[250px] flex-col justify-end overflow-hidden rounded-3xl bg-stone-900 shadow-lg sm:min-h-[430px] lg:col-span-7"
            >
              <img
                src={heroMain.coverImage}
                alt={heroMain.title}
                className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-transparent" />
              <div className="relative z-10 p-4 sm:p-8">
                <div className="mb-2 flex flex-wrap items-center gap-2 text-[10px] font-bold sm:mb-3 sm:text-[11px]">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--brand-primary)] px-2.5 py-0.5 text-white sm:px-3 sm:py-1">
                    <Sparkles className="h-3 w-3" /> {heroMain.category}
                  </span>
                  <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-white backdrop-blur-md sm:px-3 sm:py-1">
                    {heroMain.readTime}
                  </span>
                  <span className="flex items-center gap-1 text-stone-300">
                    <Eye className="h-3.5 w-3.5" /> {heroMain.views}
                  </span>
                </div>
                <h2 className="text-lg font-black leading-snug text-white transition group-hover:text-pink-200 sm:text-2xl lg:text-[26px]">
                  {heroMain.title}
                </h2>
                <p className="mt-1.5 line-clamp-2 max-w-2xl text-xs leading-5 text-stone-200 sm:mt-2 sm:text-sm sm:leading-6">
                  {heroMain.excerpt}
                </p>
              </div>
            </Link>

            {/* 2 Stacked Editorial Spotlights (5 cols; side-by-side on mobile) */}
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:col-span-5 lg:grid-cols-1">
              {heroSide.map((art) => (
                <Link
                  key={art.slug}
                  href={`/mag/${art.slug}`}
                  className="group relative flex min-h-[150px] flex-col justify-end overflow-hidden rounded-2xl bg-stone-900 shadow-md sm:min-h-[205px] sm:rounded-3xl"
                >
                  <img
                    src={art.coverImage}
                    alt={art.title}
                    className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-transparent" />
                  <div className="relative z-10 p-3 sm:p-5">
                    <div className="mb-1.5 flex flex-wrap items-center gap-1.5 text-[10px] font-bold sm:mb-2 sm:gap-2">
                      <span className="rounded-full bg-white/20 px-2 py-0.5 text-white backdrop-blur-md sm:px-2.5">
                        {art.category}
                      </span>
                      <span className="hidden text-stone-300 sm:inline">{art.readTime}</span>
                    </div>
                    <h3 className="line-clamp-3 text-xs font-black leading-5 text-white transition group-hover:text-pink-200 sm:line-clamp-2 sm:text-base sm:leading-6">
                      {art.title}
                    </h3>
                  </div>
                </Link>
              ))}
            </div>
          </motion.section>
        )}

        {/* 3. Trending Strip (داغ‌ترین مطالب هفته - Swipeable on mobile) */}
        {trendingArticles.length > 0 && <section className="rounded-3xl border border-stone-200/80 bg-white p-4 shadow-2xs sm:p-5">
          <div className="mb-3 flex items-center justify-between gap-2 sm:mb-4">
            <h2 className="flex items-center gap-2 text-xs font-black text-[#1C1917] sm:text-sm">
              <Flame className="h-4 w-4 shrink-0 text-[var(--brand-primary)]" />
              پربازدیدترین و داغ‌ترین مطالب هفته
            </h2>
            <span className="hidden text-[11px] font-bold text-stone-400 sm:inline">منتخب خوانندگان چارقد</span>
          </div>
          <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1 [scrollbar-width:none] sm:grid sm:grid-cols-2 sm:gap-4 sm:overflow-visible sm:pb-0 lg:grid-cols-4 [&::-webkit-scrollbar]:hidden">
            {trendingArticles.map((art, idx) => (
              <Link
                key={art.slug}
                href={`/mag/${art.slug}`}
                className="group flex w-[78%] shrink-0 snap-start items-start gap-3 rounded-2xl border border-stone-100 bg-stone-50/50 p-3 transition hover:bg-stone-50 sm:w-auto sm:shrink sm:border-0 sm:bg-transparent sm:p-2"
              >
                <span className="shrink-0 font-mono text-2xl font-black text-pink-200 transition group-hover:text-[var(--brand-primary)]">
                  {formatRankFa(idx + 1)}
                </span>
                <div className="min-w-0">
                  <div className="line-clamp-2 text-xs font-extrabold leading-5 text-stone-900 group-hover:text-[var(--brand-primary)]">
                    {art.title}
                  </div>
                  <div className="mt-1.5 flex items-center gap-2 text-[10px] text-stone-400">
                    <span>{art.category}</span>
                    <span>•</span>
                    <span className="flex items-center gap-0.5">
                      <Eye className="h-3 w-3" /> {art.views}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>}

        {/* 4. Main 2-Column Editorial Feed + Sticky Sidebar */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Articles Feed (8 cols) */}
          <div ref={feedRef} className="scroll-mt-24 space-y-4 sm:space-y-5 lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-black text-[#1C1917] sm:text-lg">
                {selectedCategory === 'همه مقالات' ? 'جدیدترین مقالات مجله' : `مقالات دسته «${selectedCategory}»`}
              </h2>
              <span className="text-xs font-bold text-stone-400 tabular-nums">
                {filteredArticles.length.toLocaleString('fa-IR')} مقاله
              </span>
            </div>

            {filteredArticles.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-stone-300 bg-white p-14 text-center">
                <p className="text-sm font-bold text-stone-600">مقاله‌ای با این جستجو پیدا نشد.</p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('همه مقالات');
                    setSearchQuery('');
                  }}
                  className="mt-3 rounded-xl bg-[var(--brand-primary)] px-5 py-2 text-xs font-bold text-white"
                >
                  نمایش همه مقالات
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                {filteredArticles.map((article, idx) => (
                  <motion.article
                    key={article.slug}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: idx * 0.04 }}
                    className="group flex flex-col overflow-hidden rounded-3xl border border-stone-200/80 bg-white shadow-2xs transition hover:-translate-y-1 hover:shadow-lg"
                  >
                    <Link
                      href={`/mag/${article.slug}`}
                      className="relative aspect-[16/10] w-full overflow-hidden bg-stone-100"
                    >
                      <img
                        src={article.coverImage}
                        alt={article.title}
                        loading="lazy"
                        className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                      />
                      <span className="absolute top-3 right-3 rounded-full bg-white/95 px-3 py-1 text-[10px] font-extrabold text-[var(--brand-primary)] shadow-xs backdrop-blur-xs">
                        {article.category}
                      </span>
                    </Link>

                    <div className="flex flex-1 flex-col p-3.5 sm:p-5">
                      <div className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-stone-400">
                        <span className="flex items-center gap-1 whitespace-nowrap">
                          <Clock className="h-3 w-3 shrink-0" /> {article.readTime}
                        </span>
                        <span className="flex items-center gap-1 whitespace-nowrap">
                          <Calendar className="h-3 w-3 shrink-0" /> <time>{article.publishedAt}</time>
                        </span>
                      </div>

                      <Link href={`/mag/${article.slug}`}>
                        <h3 className="line-clamp-2 text-sm font-black leading-6 text-stone-900 transition group-hover:text-[var(--brand-primary)] sm:text-[15px] sm:leading-7">
                          {article.title}
                        </h3>
                      </Link>
                      <p className="mt-2 line-clamp-2 flex-1 text-xs leading-6 text-stone-500">
                        {article.excerpt}
                      </p>

                      <div className="mt-4 flex items-center justify-between border-t border-stone-100 pt-3 text-xs">
                        <span className="font-bold text-stone-600">{article.author.name}</span>
                        <Link
                          href={`/mag/${article.slug}`}
                          className="inline-flex items-center gap-1 font-extrabold text-[var(--brand-primary)]"
                        >
                          مطالعه
                          <ArrowLeft className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </div>
                  </motion.article>
                ))}
              </div>
            )}
          </div>

          {/* Sticky Iranian Magazine Sidebar (4 cols) */}
          <aside className="space-y-4 sm:space-y-6 lg:col-span-4">
            <div className="space-y-4 sm:space-y-6 lg:sticky lg:top-24">
              {/* Featured Shop Picks (Live API bestsellers) */}
              <div className="rounded-3xl border border-stone-200/80 bg-white p-4 shadow-2xs sm:p-5">
                <h3 className="mb-3 flex items-center gap-2 text-sm font-black text-[#1C1917] sm:mb-4">
                  <ShoppingBag className="h-4 w-4 text-[var(--brand-primary)]" />
                  پرفروش‌های فروشگاه چارقد
                </h3>
                <div className="space-y-2.5 sm:space-y-3">
                  {sidebarProducts.map((prod) => (
                    <Link
                      key={prod.id}
                      href={`/product/${prod.slug}`}
                      className="group flex items-center gap-3 rounded-2xl border border-stone-100 p-2.5 transition hover:border-pink-200 hover:bg-pink-50/30"
                    >
                      <img
                        src={prod.imageUrl}
                        alt={prod.title}
                        loading="lazy"
                        className="aspect-[3/4] w-12 shrink-0 rounded-xl object-cover object-top"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-extrabold text-stone-900 group-hover:text-[var(--brand-primary)]">
                          {prod.title}
                        </div>
                        <div className="mt-1 text-xs font-black text-[var(--brand-primary)] tabular-nums">
                          {prod.basePrice > 0 ? `${formatToman(prod.basePrice)} تومان` : 'استعلام قیمت'}
                        </div>
                      </div>
                      <ArrowLeft className="h-4 w-4 shrink-0 text-stone-300 group-hover:text-[var(--brand-primary)]" />
                    </Link>
                  ))}
                </div>
              </div>

              {/* Popular Tags */}
              <div className="rounded-3xl border border-stone-200/80 bg-white p-4 shadow-2xs sm:p-5">
                <h3 className="mb-3 flex items-center gap-2 text-sm font-black text-[#1C1917]">
                  <Hash className="h-4 w-4 text-[var(--brand-primary)]" />
                  موضوعات پرطرفدار
                </h3>
                <div className="flex flex-wrap gap-2">
                  {popularTags.map((tag) => {
                    const isActive = normalizePersian(searchQuery) === normalizePersian(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        aria-pressed={isActive}
                        onClick={() => {
                          setSearchQuery(isActive ? '' : tag);
                          feedRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        }}
                        className={`cursor-pointer rounded-xl px-3 py-1.5 text-[11px] font-bold transition ${
                          isActive
                            ? 'bg-[var(--brand-primary)] text-white shadow-xs'
                            : 'bg-stone-100 text-stone-600 hover:bg-pink-50 hover:text-[var(--brand-primary)]'
                        }`}
                      >
                        #{tag}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Newsletter Box */}
              <div className="rounded-3xl bg-gradient-to-br from-[#1C1917] to-[#2e1b24] p-4 text-white shadow-lg sm:p-6">
                <span className="text-[11px] font-bold text-amber-300">خبرنامه هفتگی مجله</span>
                <h3 className="mt-1 text-base font-black">جدیدترین مقالات و کدهای تخفیف</h3>
                <p className="mt-1.5 text-xs leading-6 text-stone-300">
                  ایمیل خود را وارد کنید تا هر هفته راهنمای استایل و تخفیف‌های ویژه چارقد برایتان ارسال شود.
                </p>
                <form noValidate onSubmit={handleNewsletter} className="mt-4 space-y-2.5">
                  <input
                    type="email"
                    dir="ltr"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-white/15 bg-white/10 px-3.5 py-2.5 text-xs text-white placeholder:text-stone-400 outline-none focus:border-[var(--brand-primary)]"
                  />
                  <button
                    type="submit"
                    disabled={subscribing}
                    className="w-full cursor-pointer rounded-xl bg-[var(--brand-primary)] py-2.5 text-xs font-bold text-white transition hover:bg-[var(--brand-primary-hover)] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {subscribing ? 'در حال ثبت...' : 'عضویت رایگان'}
                  </button>
                </form>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

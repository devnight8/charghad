'use client';

import React, { useMemo, useState } from 'react';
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
} from 'lucide-react';
import { toast } from 'sonner';
import { MAGAZINE_CATEGORIES, type MagazineArticle } from '@/data/magazine';
import { FALLBACK_PRODUCTS, formatToman } from '@/lib/catalog';
import { LUXURY_EASE } from '@/components/motion/MotionPrimitives';

export function MagazineClient({ articles }: { articles: MagazineArticle[] }) {
  const [selectedCategory, setSelectedCategory] = useState<string>('همه مقالات');
  const [searchQuery, setSearchQuery] = useState('');
  const [email, setEmail] = useState('');

  const heroMain = articles[0];
  const heroSide = articles.slice(1, 3);
  const trendingArticles = articles.slice(0, 4);
  const categories = [...new Set([...MAGAZINE_CATEGORIES, ...articles.map((article) => article.category)])];

  const filteredArticles = useMemo(() => {
    return articles.filter((article) => {
      const matchCat =
        selectedCategory === 'همه مقالات' || article.category === selectedCategory;
      const q = searchQuery.trim();
      const matchQuery =
        !q ||
        article.title.includes(q) ||
        article.excerpt.includes(q) ||
        article.tags.some((t) => t.includes(q));
      return matchCat && matchQuery;
    });
  }, [articles, selectedCategory, searchQuery]);

  const popularTags = Array.from(
    new Set(articles.flatMap((a) => a.tags)),
  ).slice(0, 10);

  const handleNewsletter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes('@')) {
      toast.error('لطفاً یک ایمیل معتبر وارد کنید.');
      return;
    }
    toast.success('عضویت شما در خبرنامه استایل و حجاب چارقد ثبت شد.');
    setEmail('');
  };

  return (
    <div className="min-h-screen bg-[#F9F8F6] pb-20">
      {/* 1. Iranian Magazine Top Strip (Banimode / Digikala Mag style) */}
      <section className="border-b border-stone-200/80 bg-white">
        <div className="store-container py-6">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div>
              <div className="flex items-center gap-2">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--brand-primary)] text-white shadow-sm">
                  <BookOpen className="h-4 w-4" />
                </span>
                <h1 className="text-2xl font-black text-[#1C1917]">مجله مد و حجاب چارقد</h1>
              </div>
              <p className="mt-1 text-xs text-stone-500">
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
                className="w-full rounded-2xl border border-stone-200 bg-stone-50 py-2.5 pr-10 pl-4 text-xs font-medium text-stone-900 outline-none transition focus:border-[var(--brand-primary)] focus:bg-white focus:ring-4 focus:ring-pink-500/10"
              />
            </div>
          </div>

          {/* Category Tabs Bar */}
          <div className="mt-5 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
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

      <div className="store-container mt-8 space-y-10">
        {/* 2. Iranian Bento Mosaic Hero Grid (Only on All + empty search) */}
        {heroMain && selectedCategory === 'همه مقالات' && !searchQuery.trim() && (
          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: LUXURY_EASE }}
            className="grid grid-cols-1 gap-4 lg:grid-cols-12"
          >
            {/* Large Primary Hero Feature (7 cols) */}
            <Link
              href={`/mag/${heroMain.slug}`}
              className="group relative flex min-h-[340px] flex-col justify-end overflow-hidden rounded-3xl bg-stone-900 shadow-lg sm:min-h-[430px] lg:col-span-7"
            >
              <img
                src={heroMain.coverImage}
                alt={heroMain.title}
                className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-transparent" />
              <div className="relative z-10 p-6 sm:p-8">
                <div className="mb-3 flex flex-wrap items-center gap-2 text-[11px] font-bold">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--brand-primary)] px-3 py-1 text-white">
                    <Sparkles className="h-3 w-3" /> {heroMain.category}
                  </span>
                  <span className="rounded-full bg-white/15 px-3 py-1 text-white backdrop-blur-md">
                    {heroMain.readTime}
                  </span>
                  <span className="flex items-center gap-1 text-stone-300">
                    <Eye className="h-3.5 w-3.5" /> {heroMain.views}
                  </span>
                </div>
                <h2 className="text-xl font-black leading-snug text-white transition group-hover:text-pink-200 sm:text-2xl lg:text-[26px]">
                  {heroMain.title}
                </h2>
                <p className="mt-2 line-clamp-2 max-w-2xl text-xs leading-6 text-stone-200 sm:text-sm">
                  {heroMain.excerpt}
                </p>
              </div>
            </Link>

            {/* 2 Stacked Editorial Spotlights (5 cols) */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-5 lg:grid-cols-1">
              {heroSide.map((art) => (
                <Link
                  key={art.slug}
                  href={`/mag/${art.slug}`}
                  className="group relative flex min-h-[205px] flex-col justify-end overflow-hidden rounded-3xl bg-stone-900 shadow-md"
                >
                  <img
                    src={art.coverImage}
                    alt={art.title}
                    className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-transparent" />
                  <div className="relative z-10 p-5">
                    <div className="mb-2 flex items-center gap-2 text-[10px] font-bold">
                      <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-white backdrop-blur-md">
                        {art.category}
                      </span>
                      <span className="text-stone-300">{art.readTime}</span>
                    </div>
                    <h3 className="text-base font-black leading-6 text-white transition group-hover:text-pink-200">
                      {art.title}
                    </h3>
                  </div>
                </Link>
              ))}
            </div>
          </motion.section>
        )}

        {/* 3. Trending Strip (داغ‌ترین مطالب هفته - Digikala Mag Pattern) */}
        {trendingArticles.length > 0 && <section className="rounded-3xl border border-stone-200/80 bg-white p-5 shadow-2xs">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-black text-[#1C1917]">
              <Flame className="h-4 w-4 text-[var(--brand-primary)]" />
              پربازدیدترین و داغ‌ترین مطالب هفته
            </h2>
            <span className="text-[11px] font-bold text-stone-400">منتخب خوانندگان چارقد</span>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {trendingArticles.map((art, idx) => (
              <Link
                key={art.slug}
                href={`/mag/${art.slug}`}
                className="group flex items-start gap-3 rounded-2xl p-2 transition hover:bg-stone-50"
              >
                <span className="font-mono text-2xl font-black text-pink-200 transition group-hover:text-[var(--brand-primary)]">
                  ۰{(idx + 1).toLocaleString('fa-IR')}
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
          <div className="space-y-5 lg:col-span-8">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-black text-[#1C1917]">
                {selectedCategory === 'همه مقالات' ? 'جدیدترین مقالات مجله' : `مقالات دسته «${selectedCategory}»`}
              </h2>
              <span className="text-xs font-bold text-stone-400">
                {filteredArticles.length} مقاله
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

                    <div className="flex flex-1 flex-col p-5">
                      <div className="mb-2 flex items-center gap-3 text-[11px] text-stone-400">
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" /> {article.readTime}
                        </span>
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" /> {article.publishedAt}
                        </span>
                      </div>

                      <Link href={`/mag/${article.slug}`}>
                        <h3 className="text-[15px] font-black leading-7 text-stone-900 transition group-hover:text-[var(--brand-primary)]">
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
          <aside className="space-y-6 lg:col-span-4">
            <div className="sticky top-24 space-y-6">
              {/* Featured Shop Picks */}
              <div className="rounded-3xl border border-stone-200/80 bg-white p-5 shadow-2xs">
                <h3 className="mb-4 flex items-center gap-2 text-sm font-black text-[#1C1917]">
                  <ShoppingBag className="h-4 w-4 text-[var(--brand-primary)]" />
                  پرفروش‌های فروشگاه چارقد
                </h3>
                <div className="space-y-3">
                  {FALLBACK_PRODUCTS.slice(0, 3).map((prod) => (
                    <Link
                      key={prod.id}
                      href={`/product/${prod.slug}`}
                      className="group flex items-center gap-3 rounded-2xl border border-stone-100 p-2.5 transition hover:border-pink-200 hover:bg-pink-50/30"
                    >
                      <img
                        src={prod.imageUrl}
                        alt={prod.title}
                        className="h-16 w-12 shrink-0 rounded-xl object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-extrabold text-stone-900 group-hover:text-[var(--brand-primary)]">
                          {prod.title}
                        </div>
                        <div className="mt-1 text-xs font-black text-[var(--brand-primary)]">
                          {formatToman(prod.basePrice)} تومان
                        </div>
                      </div>
                      <ArrowLeft className="h-4 w-4 shrink-0 text-stone-300 group-hover:text-[var(--brand-primary)]" />
                    </Link>
                  ))}
                </div>
              </div>

              {/* Popular Tags */}
              <div className="rounded-3xl border border-stone-200/80 bg-white p-5 shadow-2xs">
                <h3 className="mb-3 flex items-center gap-2 text-sm font-black text-[#1C1917]">
                  <Hash className="h-4 w-4 text-[var(--brand-primary)]" />
                  موضوعات پرطرفدار
                </h3>
                <div className="flex flex-wrap gap-2">
                  {popularTags.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => setSearchQuery(tag)}
                      className="cursor-pointer rounded-xl bg-stone-100 px-3 py-1.5 text-[11px] font-bold text-stone-600 transition hover:bg-pink-50 hover:text-[var(--brand-primary)]"
                    >
                      #{tag}
                    </button>
                  ))}
                </div>
              </div>

              {/* Newsletter Box */}
              <div className="rounded-3xl bg-gradient-to-br from-[#1C1917] to-[#2e1b24] p-6 text-white shadow-lg">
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
                    className="w-full cursor-pointer rounded-xl bg-[var(--brand-primary)] py-2.5 text-xs font-bold text-white transition hover:bg-[var(--brand-primary-hover)]"
                  >
                    عضویت رایگان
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
